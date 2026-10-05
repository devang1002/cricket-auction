# 📡 Cricket Auction Management System — REST & SignalR API Reference

## 🔐 1. Authentication Endpoints

### `POST /api/auth/login`
Authenticates user and returns JWT Bearer token with Role and Team claims.
```json
{
  "usernameOrEmail": "manager_mumbai",
  "password": "Admin@123"
}
```

### `GET /api/auth/me`
Returns current user's profile and active franchise assignment.

---

## 🔨 2. Live Auction & Bidding Endpoints

### `GET /api/bids/live-state/{auctionId}`
Returns the complete real-time floor state: spotlight player, career statistics, current leading franchise, next minimum bid, quick bid options, recent bids feed, and franchise purses.

### `POST /api/bids/place`
Places a validated real-time bid from an authorized franchise manager.
```json
{
  "auctionId": 1,
  "playerId": 10,
  "bidAmount": 85000000
}
```

### `POST /api/auctions/{auctionId}/start`
Starts or opens the live auction round.

### `POST /api/auctions/{auctionId}/pause`
Pauses live bidding and freezes countdown timer.

### `POST /api/auctions/{auctionId}/resume`
Resumes bidding and countdown timer.

### `POST /api/auctions/{auctionId}/next-player`
Selects the next player from the queued category sets and broadcasts to all clients.

### `POST /api/auctions/{auctionId}/sold`
Hammer down adjudication. Atomically executes:
1. Purse deduction from winning franchise
2. Squad addition with captaincy flags
3. Status update to `SOLD`
4. Purse transaction logging
5. Audit log record
6. SignalR broadcast `PlayerSold` and `PurseUpdated`

### `POST /api/auctions/{auctionId}/unsold`
Marks the current spotlight player as `UNSOLD` and moves them to the unsold pool.

### `POST /api/auctions/{auctionId}/reauction`
Queues an unsold player back into the auction with an optional discounted base price.

---

## ⚡ 3. SignalR Real-Time Hub (`/hubs/auction`)

### Client-Invoked Methods
* `JoinAuction(int auctionId)`: Joins the group `auction-{auctionId}`
* `LeaveAuction(int auctionId)`: Leaves the group `auction-{auctionId}`
* `JoinTeam(int teamId)`: Joins the private team group `team-{teamId}`

### Server-Broadcasted Events
* `BidUpdated(BidHistory bid, decimal nextMinBid)`: Emitted when a new valid bid is placed.
* `PlayerChanged(LiveAuctionState state)`: Emitted when a new player is brought to the spotlight.
* `TimerTick(int secondsRemaining, bool isPaused)`: Emitted every second of live bidding.
* `PlayerSold(AuctionResult result)`: Emitted when the hammer strikes SOLD.
* `PlayerUnsold(AuctionResult result)`: Emitted when a player goes unsold.
* `AuctionStatusChanged(AuctionStatus status, string message)`: Emitted on start, pause, resume, or completion.
* `PurseUpdated(Team team)`: Emitted to synchronize franchise purse balances in real-time.
* `NotificationReceived(NotificationItem notification)`: Targeted notifications (e.g. outbid alert, purchase confirmation).

---

## 📊 4. Analytics & Reports Endpoints

* `GET /api/analytics/auction/{auctionId}`: Aggregated auction statistics (total spending, average price, most expensive player).
* `GET /api/analytics/leaderboard/{auctionId}`: Leaderboard rankings (top player signings, franchise spending, most players bought).
* `GET /api/reports/{reportType}/{id}/export`: Streams high-resolution CSV reports for summary, squad, unsold players, or audit logs.
