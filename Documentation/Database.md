# 🗄️ Cricket Auction System — SQL Server Database Design & ER Architecture

## 📐 Normalized Schema Architecture

The database is built on **Microsoft SQL Server** with full normalization, foreign key integrity, index optimizations, check constraints, and soft-delete/audit timestamps (`CreatedAt`, `UpdatedAt`, `CreatedBy`, `UpdatedBy`).

```mermaid
erDiagram
    Season ||--o{ Auction : contains
    Season ||--o{ Team : participates
    Season ||--o{ TeamSquad : holds
    Season ||--o{ PlayerRetention : records
    Auction ||--o{ AuctionRule : configured_by
    Auction ||--o{ PlayerRegistration : registers
    Auction ||--o{ AuctionQueue : orders
    Auction ||--o{ AuctionBid : accepts
    Auction ||--o{ AuctionResult : adjudicates
    Team ||--o{ TeamSquad : owns
    Team ||--o{ TeamPurseTransaction : logs
    Team ||--o{ AuctionBid : places
    Player ||--o{ PlayerRegistration : enrolls
    Player ||--o{ TeamSquad : member_of
    Player ||--o{ PlayerStatistics : has
    PlayerCategory ||--o{ PlayerRegistration : categorizes
```

---

## 🗃️ Core Database Tables

### 1. `Users`, `Roles`, `Permissions`, `UserRoles`, `RolePermissions`
* Manages 5 core personas: `SuperAdmin`, `Admin`, `Auctioneer`, `TeamManager`, and `Viewer`.
* Supports franchise assignment via `TeamId` foreign key.

### 2. `Seasons` & `Auctions`
* `Seasons`: `Id`, `Name`, `Code`, `StartDate`, `EndDate`, `Status`.
* `Auctions`: `Id`, `SeasonId`, `Name`, `AuctionType`, `StartDate`, `Status`, `CurrentPlayerId`, `CurrentWinningTeamId`, `CurrentBid`, `BidTimerSeconds`, `RemainingTimerSeconds`, `IsTimerPaused`.

### 3. `Teams` & `TeamSquads`
* `Teams`: `Id`, `SeasonId`, `TeamName`, `ShortCode`, `Logo`, `PrimaryColor`, `SecondaryColor`, `InitialPurse`, `CurrentPurse`, `MaxSquadSize`, `MinSquadSize`, `MaxForeignPlayers`, `MinDomesticPlayers`.
* `TeamSquads`: `Id`, `TeamId`, `SeasonId`, `PlayerId`, `AuctionId`, `BoughtPrice`, `IsRetained`, `IsCaptain`, `IsViceCaptain`, `JoinedAt`.

### 4. `Players`, `PlayerCategories`, `PlayerRegistrations`, `PlayerStatistics`
* `Players`: `Id`, `FirstName`, `LastName`, `DisplayName`, `Nationality`, `Country`, `IsOverseas`, `PlayerType`, `BattingStyle`, `BowlingStyle`, `ProfileImage`, `Biography`.
* `PlayerCategories`: `Id`, `Name`, `Description`, `DefaultBasePrice`, `Sequence`, `IsActive`.
* `PlayerRegistrations`: `Id`, `AuctionId`, `PlayerId`, `CategoryId`, `BasePrice`, `JerseyNumber`, `RegistrationStatus`, `AuctionStatus`, `ApprovedBy`, `ApprovedAt`.
* `PlayerStatistics`: `Id`, `PlayerId`, `Matches`, `Runs`, `BattingAverage`, `StrikeRate`, `Hundreds`, `Fifties`, `Wickets`, `BowlingEconomy`, `BowlingAverage`, `Catches`, `Stumpings`.

### 5. `AuctionQueue`, `AuctionBids`, `AuctionResults`
* `AuctionQueue`: `Id`, `AuctionId`, `PlayerId`, `SetNumber`, `OrderIndex`, `RoundNumber`, `Status`.
* `AuctionBids`: `Id`, `AuctionId`, `PlayerId`, `TeamId`, `UserId`, `BidAmount`, `BidTime`, `BidSequence`, `IsValid`, `RejectedReason`.
* `AuctionResults`: `Id`, `AuctionId`, `PlayerId`, `WinningTeamId`, `FinalPrice`, `BasePrice`, `ResultType` (Sold, Unsold, Withdrawn, Skipped), `SoldAt`, `AuctioneerId`.

### 6. `TeamPurseTransactions`, `AuditLogs`, `Notifications`
* `TeamPurseTransactions`: `Id`, `TeamId`, `AuctionId`, `PlayerId`, `TransactionType`, `Amount`, `BalanceBefore`, `BalanceAfter`, `Description`, `CreatedAt`.
* `AuditLogs`: `Id`, `UserId`, `Action`, `Module`, `EntityName`, `EntityId`, `OldValue`, `NewValue`, `IPAddress`, `CreatedAt`.
* `Notifications`: `Id`, `UserId`, `TeamId`, `Title`, `Message`, `Type`, `IsRead`, `ReferenceId`, `CreatedAt`.

---

## ⚡ Indexing Strategy
* Clustered Primary Keys on all `Id` columns.
* Non-Clustered Indexes on Foreign Keys: `AuctionId`, `PlayerId`, `TeamId`, `SeasonId`, `UserId`.
* Filtered / Composite Indexes on `AuctionBids(AuctionId, PlayerId, BidSequence DESC)` for instant real-time bid history retrieval.
* Composite Index on `AuctionQueue(AuctionId, Status, SetNumber, OrderIndex)` for instantaneous next-player queries.
