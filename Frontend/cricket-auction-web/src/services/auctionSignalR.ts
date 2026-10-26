import * as signalR from '@microsoft/signalr';
import { LiveAuctionState, AuctionResult } from '../types';

class AuctionSignalRService {
  private connection: signalR.HubConnection | null = null;
  private currentAuctionId: number | null = null;
  private currentTeamId: number | null = null;
  private isConnecting: boolean = false;
  private currentStatus: 'connected' | 'reconnecting' | 'disconnected' = 'disconnected';
  private listeners: Map<string, Set<Function>> = new Map();
  private statusListeners: Set<(status: 'connected' | 'reconnecting' | 'disconnected') => void> = new Set();

  private registerHubHandler(eventName: string) {
    if (!this.connection) return;
    this.connection.off(eventName);
    this.connection.on(eventName, (...args: any[]) => {
      const callbacks = this.listeners.get(eventName);
      if (callbacks) {
        callbacks.forEach((cb) => {
          try {
            cb(...args);
          } catch (e) {
            console.error(`Error in SignalR listener for ${eventName}:`, e);
          }
        });
      }
    });
  }

  private setupAllHubHandlers() {
    if (!this.connection) return;
    for (const eventName of this.listeners.keys()) {
      this.registerHubHandler(eventName);
    }
  }

  public addListener(eventName: string, callback: Function): () => void {
    if (!this.listeners.has(eventName)) {
      this.listeners.set(eventName, new Set());
    }
    this.listeners.get(eventName)!.add(callback);

    if (this.connection) {
      this.registerHubHandler(eventName);
    }

    return () => {
      const set = this.listeners.get(eventName);
      if (set) {
        set.delete(callback);
        if (set.size === 0) {
          this.listeners.delete(eventName);
          this.connection?.off(eventName);
        }
      }
    };
  }

  public async connect(): Promise<signalR.HubConnection> {
    if (this.connection && this.connection.state === signalR.HubConnectionState.Connected) {
      this.emitStatus('connected');
      return this.connection;
    }

    if (this.isConnecting) {
      while (this.isConnecting) {
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
      if (this.connection && this.connection.state === signalR.HubConnectionState.Connected) {
        this.emitStatus('connected');
        return this.connection;
      }
    }

    this.isConnecting = true;

    const hubUrl =
      import.meta.env.VITE_SIGNALR_URL ||
      (import.meta.env.VITE_BACKEND_URL ? `${import.meta.env.VITE_BACKEND_URL}/hubs/auction` : 'http://localhost:5000/hubs/auction');

    const conn = new signalR.HubConnectionBuilder()
      .withUrl(hubUrl, {
        accessTokenFactory: () => localStorage.getItem('token') || localStorage.getItem('cricket_heroes_token') || '',
        skipNegotiation: false,
        transport: signalR.HttpTransportType.WebSockets | signalR.HttpTransportType.LongPolling
      })
      .withAutomaticReconnect([0, 2000, 5000, 10000, 30000])
      .configureLogging(signalR.LogLevel.Warning)
      .build();

    this.connection = conn;
    this.setupAllHubHandlers();

    conn.onreconnecting(() => {
      console.warn('⚠️ SignalR Reconnecting...');
      this.emitStatus('reconnecting');
    });

    conn.onreconnected(async () => {
      console.log('⚡ SignalR Reconnected! Rejoining rooms and resetting handlers...');
      if (this.reconnectTimer) {
        clearTimeout(this.reconnectTimer);
        this.reconnectTimer = null;
      }
      this.setupAllHubHandlers();
      this.emitStatus('connected');
      if (this.currentAuctionId) {
        await this.joinAuction(this.currentAuctionId);
      }
      if (this.currentTeamId) {
        await this.joinTeam(this.currentTeamId);
      }
    });

    conn.onclose((error) => {
      // Only process disconnect if this conn is still the active connection
      if (this.connection === conn) {
        console.warn('⚠️ SignalR connection closed, scheduling auto-reconnect...', error);
        this.emitStatus('disconnected');
        this.scheduleAutoReconnect();
      }
    });

    try {
      await conn.start();
      console.log('✅ Connected to Cricket Auction SignalR Hub!');
      if (this.reconnectTimer) {
        clearTimeout(this.reconnectTimer);
        this.reconnectTimer = null;
      }
      this.isConnecting = false;
      this.emitStatus('connected');
      this.setupAllHubHandlers();
      return conn;
    } catch (err) {
      console.error('❌ Failed to connect to SignalR:', err);
      this.isConnecting = false;
      this.emitStatus('disconnected');
      this.scheduleAutoReconnect();
      throw err;
    }
  }

  private reconnectTimer: any = null;

  private scheduleAutoReconnect() {
    if (this.reconnectTimer) return;
    this.reconnectTimer = setTimeout(async () => {
      this.reconnectTimer = null;
      if (this.connection && this.connection.state === signalR.HubConnectionState.Connected) {
        this.emitStatus('connected');
        return;
      }
      console.log('🔄 Attempting automatic reconnection to SignalR...');
      this.emitStatus('reconnecting');
      try {
        await this.reconnect();
      } catch (err) {
        console.warn('⚠️ Auto-reconnect failed, will retry in 5s...', err);
        this.emitStatus('disconnected');
        this.scheduleAutoReconnect();
      }
    }, 4000);
  }

  public async reconnect(): Promise<signalR.HubConnection> {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.emitStatus('reconnecting');
    if (this.connection) {
      const oldConn = this.connection;
      this.connection = null;
      try {
        // Remove onclose to prevent triggering duplicate disconnected state
        oldConn.onclose(() => {});
        await oldConn.stop();
      } catch (_) {}
    }
    this.isConnecting = false;
    const conn = await this.connect();
    if (this.currentAuctionId) {
      await this.joinAuction(this.currentAuctionId);
    }
    if (this.currentTeamId) {
      await this.joinTeam(this.currentTeamId);
    }
    return conn;
  }

  public async joinAuction(auctionId: number): Promise<void> {
    if (this.currentAuctionId && this.currentAuctionId !== auctionId && this.connection && this.connection.state === signalR.HubConnectionState.Connected) {
      try {
        await this.connection.invoke('LeaveAuction', this.currentAuctionId);
      } catch (e) {
        console.warn('Failed to leave previous auction group:', e);
      }
    }
    this.currentAuctionId = auctionId;
    if (this.connection && this.connection.state === signalR.HubConnectionState.Connected) {
      await this.connection.invoke('JoinAuction', auctionId);
    }
  }

  public async leaveAuction(auctionId: number): Promise<void> {
    if (this.connection && this.connection.state === signalR.HubConnectionState.Connected) {
      await this.connection.invoke('LeaveAuction', auctionId);
    }
    this.currentAuctionId = null;
  }

  public async joinTeam(teamId: number): Promise<void> {
    this.currentTeamId = teamId;
    if (this.connection && this.connection.state === signalR.HubConnectionState.Connected) {
      await this.connection.invoke('JoinTeam', teamId);
    }
  }

  public onBidUpdated(callback: (bidData: any) => void): () => void {
    const unsub1 = this.addListener('BidPlaced', callback);
    const unsub2 = this.addListener('BidUpdated', callback);
    return () => {
      unsub1();
      unsub2();
    };
  }

  public onPlayerChanged(callback: (state: LiveAuctionState) => void): () => void {
    return this.addListener('PlayerChanged', callback);
  }

  public onTimerTick(callback: (data: any) => void): () => void {
    const unsub1 = this.addListener('TimerUpdated', callback);
    const unsub2 = this.addListener('TimerTick', callback);
    return () => {
      unsub1();
      unsub2();
    };
  }

  public onPlayerSold(callback: (result: AuctionResult) => void): () => void {
    return this.addListener('PlayerSold', callback);
  }

  public onPlayerUnsold(callback: (result: AuctionResult) => void): () => void {
    return this.addListener('PlayerUnsold', callback);
  }

  public onAuctionStatusChanged(callback: (status: any, message?: string) => void): () => void {
    return this.addListener('AuctionStatusChanged', callback);
  }

  public onPurseUpdated(callback: (team: any) => void): () => void {
    const unsub1 = this.addListener('PurseUpdated', callback);
    const unsub2 = this.addListener('TeamPurseUpdated', callback);
    return () => {
      unsub1();
      unsub2();
    };
  }

  public onNotificationReceived(callback: (notification: any) => void): () => void {
    const unsub1 = this.addListener('ReceiveNotification', callback);
    const unsub2 = this.addListener('NotificationReceived', callback);
    return () => {
      unsub1();
      unsub2();
    };
  }

  public onStatusChange(callback: (status: 'connected' | 'reconnecting' | 'disconnected') => void): () => void {
    this.statusListeners.add(callback);
    // Immediately emit current status to new subscriber
    try {
      const active = this.isConnected() ? 'connected' : this.currentStatus;
      callback(active);
    } catch (e) {
      console.error(e);
    }
    return () => this.statusListeners.delete(callback);
  }

  private emitStatus(status: 'connected' | 'reconnecting' | 'disconnected') {
    this.currentStatus = status;
    this.statusListeners.forEach((cb) => {
      try { cb(status); } catch (e) { console.error(e); }
    });
  }

  public getStatus(): 'connected' | 'reconnecting' | 'disconnected' {
    if (this.isConnected()) return 'connected';
    return this.currentStatus;
  }

  public isConnected(): boolean {
    return this.connection?.state === signalR.HubConnectionState.Connected;
  }

  public getConnectionState(): string {
    return this.connection?.state ?? 'Disconnected';
  }

  public async disconnect(): Promise<void> {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.connection) {
      await this.connection.stop();
      this.connection = null;
      this.currentAuctionId = null;
      this.currentTeamId = null;
    }
  }
}

export const auctionSignalR = new AuctionSignalRService();
export default auctionSignalR;
