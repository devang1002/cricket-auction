# 📖 Cricket Auction Management System — Comprehensive User Guide

## 🏏 1. Overview & Core Roles

The Cricket Auction Management System provides a unified, dynamic platform for conducting professional league auctions.

### Available User Roles:
1. **👑 Super Admin**: Full system control, role permissions, rule configurations, and security audit logs.
2. **🔨 Auctioneer**: Adjudicates the live floor, selects spotlight players, accepts bids, pauses/resumes timer, and strikes the gavel for **SOLD** / **UNSOLD**.
3. **🏏 Franchise Team Manager**: Represents a specific team, monitors remaining purse, places real-time bids, and assigns squad captaincy.
4. **👀 Audience / Viewer**: Live public stream of the auction floor with real-time standings and talent pool exploration.

---

## 🚀 2. Live Auction Workflow Step-by-Step

### Phase 1: Pre-Auction Setup (Admin)
1. **Create Season**: Navigate to `Administration -> Seasons` and define the tournament edition.
2. **Franchises & Initial Purse**: Navigate to `Administration -> Teams & Purses` to configure the 8 franchises and allocate budgets (e.g. ₹100 Cr each).
3. **Player Master Pool**: Add cricketers with verified career statistics (Runs, Strike Rate, Wickets, Economy).
4. **Registration Approvals**: Assign player categories (Marquee, Platinum, Gold) and approve base prices.
5. **Generate Queue Sets**: Go to `Administration -> Auctions & Queues` and click **Auto-Generate Sets** to create structured bidding sets.

### Phase 2: Live Auction Floor (Auctioneer & Team Managers)
1. **Start Auction**: The Auctioneer visits the **Live Auction Floor** and clicks `START AUCTION`.
2. **Spotlight Selection**: The Auctioneer clicks `NEXT IN QUEUE` to bring the next player to the stage.
3. **Franchise Bidding**:
   * Franchise managers click the Quick Increment buttons (e.g. `+ ₹25 Lakh`, `+ ₹50 Lakh`, `+ ₹1 Crore`).
   * The server validates the bid against the team's purse, squad limits, and overseas player cap.
   * Every valid bid resets the 20-second countdown timer and broadcasts instantly across all clients.
4. **Hammer Down (SOLD)**:
   * When bidding subsides, the Auctioneer clicks `HAMMER DOWN (SOLD)`.
   * A confirmation dialog displays the winning franchise and final price.
   * On confirmation:
     * Golden confetti bursts across all connected screens.
     * The player is added to the franchise squad.
     * The purse balance is deducted atomically.
     * A financial ledger record and audit log are created.
5. **UNSOLD / Re-Auction**:
   * If no bids are placed, the Auctioneer marks the player `UNSOLD`.
   * In subsequent rounds, the Auctioneer can click `Queue Re-Auction Round` to bring back unsold players with optional discounted base prices.

### Phase 3: Post-Auction & Squad Management (Team Manager)
1. **Squad Roster**: Visit `Franchise Console -> Squad & Captaincy` to view acquired players segmented by role (Batsmen, Bowlers, All-Rounders, Keepers).
2. **Assign Captaincy**: Click `Assign Captain / Vice Captain` to designate on-field leadership.
3. **Purse Ledger**: Visit `Purse Ledger` to review every credit and debit transaction with balance before and after.

### Phase 4: Reports & Analytics
* Visit `Analytics & Reports` to inspect dynamic purse usage charts, role distribution diagrams, and export CSV reports.
