import 'react-native-url-polyfill/auto';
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
  onAuctionStatusChanged?: (status: any) => void;
  onPurseUpdated?: (team: any) => void;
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
    if (this.connection) {
      if (this.currentAuctionId === auctionId && this.connection.state === signalR.HubConnectionState.Connected) {
        return true;
      }
      // If already connecting to the same auction, wait for it
      if (this.isConnecting && this.currentAuctionId === auctionId) {
        return false;
      }
    }

    if (this.isConnecting) {
      return false;
    }
    this.isConnecting = true;

    try {
      // Disconnect previous connection cleanly ONLY if it reached a stable connected state
      await this.disconnect();

      const baseUrl = await storageService.getApiUrl();
      const hubUrl = `${baseUrl.replace(/\/+$/, '')}${CONFIG.SIGNALR_HUB_PATH}`;

      const newConnection = new signalR.HubConnectionBuilder()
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

      this.connection = newConnection;
      this.setupEventHandlers();

      await newConnection.start();
      this.currentAuctionId = auctionId;
      this.listeners.onConnectionChange?.(true);

      // Join auction room group (backend Hub method is JoinAuction(int auctionId))
      try {
        await newConnection.invoke('JoinAuction', auctionId);
      } catch (e) {
        console.warn('JoinAuction invoke failed, trying JoinAuctionRoom:', e);
        try {
          await newConnection.invoke('JoinAuctionRoom', auctionId.toString());
        } catch {}
      }

      this.isConnecting = false;
      return true;
    } catch (err: any) {
      console.warn('SignalR Connection Error:', err?.message || err);
      this.listeners.onConnectionChange?.(false);
      this.isConnecting = false;
      return false;
    }
  }

  public async joinTeam(teamId: number): Promise<void> {
    if (this.connection && this.connection.state === signalR.HubConnectionState.Connected) {
      try {
        await this.connection.invoke('JoinTeam', teamId);
      } catch (err) {
        console.warn('JoinTeam error:', err);
      }
    }
  }

  private setupEventHandlers() {
    if (!this.connection) return;

    // Both naming styles supported: 'PlayerChanged' (backend) & 'ReceivePlayerChanged'
    const handlePlayerChanged = (data: any) => {
      if (!data) return;
      // When backend sends LiveAuctionStateDto via PlayerChanged
      if (data.currentPlayer || data.auctionId || data.status !== undefined) {
        this.listeners.onLiveStateUpdate?.(data as LiveAuctionState);
      }
      this.listeners.onPlayerChanged?.(data);
    };
    this.connection.on('PlayerChanged', handlePlayerChanged);
    this.connection.on('ReceivePlayerChanged', handlePlayerChanged);
    this.connection.on('ReceiveLiveAuctionState', (state: LiveAuctionState) => {
      this.listeners.onLiveStateUpdate?.(state);
    });

    // BidPlaced (backend) & ReceiveBidUpdate
    const handleBidUpdate = (bidData: any, state?: LiveAuctionState) => {
      if (!bidData) return;
      const tId = Number(bidData.teamId ?? bidData.TeamId ?? 0);
      const formattedBid: BidHistory = {
        id: bidData.bidId || bidData.id || Date.now(),
        auctionId: bidData.auctionId || this.currentAuctionId || 0,
        playerId: bidData.playerId || 0,
        playerName: bidData.playerName || '',
        teamId: tId,
        teamName: bidData.teamName || 'Franchise',
        teamLogo: bidData.teamLogo,
        teamColor: bidData.teamPrimaryColor || bidData.teamColor,
        bidAmount: Number(bidData.bidAmount ?? bidData.BidAmount ?? 0),
        bidTime: bidData.bidTime || new Date().toISOString(),
        isValid: true,
        bidSequence: bidData.bidSequence || 1,
      };
      this.listeners.onBidUpdate?.({ ...bidData, ...formattedBid, teamId: tId }, state);
    };
    this.connection.on('BidPlaced', (bid: any) => handleBidUpdate(bid));
    this.connection.on('BidUpdated', (bid: any) => handleBidUpdate(bid));
    this.connection.on('ReceiveBidUpdate', handleBidUpdate);

    // TimerUpdated (backend) & ReceiveTimerTick
    this.connection.on('TimerUpdated', (data: any) => {
      if (typeof data === 'number') {
        this.listeners.onTimerTick?.(data);
      } else if (data && typeof data.remainingSeconds === 'number') {
        this.listeners.onTimerTick?.(data.remainingSeconds);
      }
    });
    this.connection.on('TimerTick', (seconds: number) => {
      this.listeners.onTimerTick?.(seconds);
    });
    this.connection.on('ReceiveTimerTick', (seconds: number) => {
      this.listeners.onTimerTick?.(seconds);
    });

    // PlayerSold & PlayerUnsold
    const handleSold = (result: AuctionResult) => {
      this.listeners.onPlayerSold?.(result);
    };
    this.connection.on('PlayerSold', handleSold);
    this.connection.on('ReceivePlayerSold', handleSold);

    const handleUnsold = (result: AuctionResult) => {
      this.listeners.onPlayerUnsold?.(result);
    };
    this.connection.on('PlayerUnsold', handleUnsold);
    this.connection.on('ReceivePlayerUnsold', handleUnsold);

    // AuctionStatusChanged
    this.connection.on('AuctionStatusChanged', (statusData: any) => {
      this.listeners.onAuctionStatusChanged?.(statusData);
    });

    // PurseUpdated & TeamPurseUpdated
    const handlePurse = (team: any) => {
      this.listeners.onPurseUpdated?.(team);
    };
    this.connection.on('PurseUpdated', handlePurse);
    this.connection.on('TeamPurseUpdated', handlePurse);

    // Notification
    this.connection.on('ReceiveNotification', (notification: NotificationItem) => {
      this.listeners.onNotification?.(notification);
    });

    this.connection.onreconnecting(() => {
      this.listeners.onConnectionChange?.(false);
    });

    this.connection.onreconnected(() => {
      this.listeners.onConnectionChange?.(true);
      if (this.currentAuctionId) {
        this.connection?.invoke('JoinAuction', this.currentAuctionId).catch(() => {
          this.connection?.invoke('JoinAuctionRoom', this.currentAuctionId!.toString()).catch(() => {});
        });
      }
    });

    this.connection.onclose(() => {
      this.listeners.onConnectionChange?.(false);
    });
  }

  public async disconnect(): Promise<void> {
    if (this.connection) {
      const conn = this.connection;
      this.connection = null;
      this.currentAuctionId = null;
      this.listeners.onConnectionChange?.(false);

      try {
        if (conn.state === signalR.HubConnectionState.Connected) {
          if (this.currentAuctionId) {
            await conn.invoke('LeaveAuction', this.currentAuctionId).catch(() => {});
          }
          await conn.stop();
        } else if (conn.state === signalR.HubConnectionState.Connecting) {
          // If still connecting, do not call stop() immediately as it causes "failed to select transport before stop() was called"
          // Let it settle or cancel gracefully without triggering the error
        } else if (conn.state === signalR.HubConnectionState.Reconnecting) {
          await conn.stop();
        }
      } catch {
        // Ignore disconnect errors
      }
    }
  }
}

export const auctionSignalRService = new AuctionSignalRService();
