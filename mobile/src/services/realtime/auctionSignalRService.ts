import * as signalR from '@microsoft/signalr';
import { storageService } from '../storage/storageService';
import { CONFIG } from '../../constants/config';
import { LiveAuctionState, BidHistory, AuctionResult, NotificationItem } from '../../types';

export type SignalREventListeners = {
  onLiveStateUpdate?: (state: LiveAuctionState) => void;
  onBidUpdate?: (bid: BidHistory, state?: LiveAuctionState) => void;
  onTimerTick?: (remainingSeconds: number) => void;
  onPlayerChanged?: (player: any) => void;
  onPlayerSold?: (result: AuctionResult) => void;
  onPlayerUnsold?: (result: AuctionResult) => void;
  onNotification?: (notification: NotificationItem) => void;
  onConnectionChange?: (isConnected: boolean) => void;
};

class AuctionSignalRService {
  private connection: signalR.HubConnection | null = null;
  private currentAuctionId: number | null = null;
  private listeners: SignalREventListeners = {};
  private isConnecting: boolean = false;

  public setListeners(listeners: SignalREventListeners) {
    this.listeners = { ...this.listeners, ...listeners };
  }

  public async connect(auctionId: number): Promise<boolean> {
    if (this.connection && this.currentAuctionId === auctionId && this.connection.state === signalR.HubConnectionState.Connected) {
      return true;
    }

    if (this.isConnecting) return false;
    this.isConnecting = true;

    try {
      await this.disconnect();

      const baseUrl = await storageService.getApiUrl();
      const hubUrl = `${baseUrl.replace(/\/+$/, '')}${CONFIG.SIGNALR_HUB_PATH}`;

      this.connection = new signalR.HubConnectionBuilder()
        .withUrl(hubUrl, {
          accessTokenFactory: async () => {
            const token = await storageService.getToken();
            return token || '';
          },
          transport: signalR.HttpTransportType.WebSockets | signalR.HttpTransportType.LongPolling,
        })
        .withAutomaticReconnect([0, 2000, 5000, 10000, 20000])
        .configureLogging(signalR.LogLevel.Warning)
        .build();

      this.setupEventHandlers();

      await this.connection.start();
      this.currentAuctionId = auctionId;
      this.listeners.onConnectionChange?.(true);

      // Join auction room group
      await this.connection.invoke('JoinAuctionRoom', auctionId.toString());

      this.isConnecting = false;
      return true;
    } catch (err) {
      console.warn('SignalR Connection Error:', err);
      this.listeners.onConnectionChange?.(false);
      this.isConnecting = false;
      return false;
    }
  }

  private setupEventHandlers() {
    if (!this.connection) return;

    this.connection.on('ReceiveLiveAuctionState', (state: LiveAuctionState) => {
      this.listeners.onLiveStateUpdate?.(state);
    });

    this.connection.on('ReceiveBidUpdate', (bid: BidHistory, state?: LiveAuctionState) => {
      this.listeners.onBidUpdate?.(bid, state);
    });

    this.connection.on('ReceiveTimerTick', (remainingSeconds: number) => {
      this.listeners.onTimerTick?.(remainingSeconds);
    });

    this.connection.on('ReceivePlayerChanged', (player: any) => {
      this.listeners.onPlayerChanged?.(player);
    });

    this.connection.on('ReceivePlayerSold', (result: AuctionResult) => {
      this.listeners.onPlayerSold?.(result);
    });

    this.connection.on('ReceivePlayerUnsold', (result: AuctionResult) => {
      this.listeners.onPlayerUnsold?.(result);
    });

    this.connection.on('ReceiveNotification', (notification: NotificationItem) => {
      this.listeners.onNotification?.(notification);
    });

    this.connection.onreconnecting(() => {
      this.listeners.onConnectionChange?.(false);
    });

    this.connection.onreconnected(() => {
      this.listeners.onConnectionChange?.(true);
      if (this.currentAuctionId) {
        this.connection?.invoke('JoinAuctionRoom', this.currentAuctionId.toString());
      }
    });

    this.connection.onclose(() => {
      this.listeners.onConnectionChange?.(false);
    });
  }

  public async disconnect(): Promise<void> {
    if (this.connection) {
      try {
        if (this.currentAuctionId) {
          await this.connection.invoke('LeaveAuctionRoom', this.currentAuctionId.toString());
        }
        await this.connection.stop();
      } catch {
        // Ignore disconnect errors
      } finally {
        this.connection = null;
        this.currentAuctionId = null;
        this.listeners.onConnectionChange?.(false);
      }
    }
  }
}

export const auctionSignalRService = new AuctionSignalRService();
