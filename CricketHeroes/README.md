# 🏏 CRICKET HEROES – FULL STACK PLATFORM

A modern, production-ready, fully dynamic cricket intelligence, player comparison, tournament tracking, and ball-by-ball scoring platform built with **ASP.NET Core Web API (.NET 10)** and **React 18 + TypeScript + Vite + Tailwind CSS**.

---

## 🌟 Key Highlights & Features

1. **Dynamic Hero Score™ Engine (0–100 Scale)**
   - 6-Factor weighted algorithmic rating:
     - 📊 Base Career Performance (30%)
     - 📈 Consistency Factor (20%)
     - 🔥 Recent Form Index (20%)
     - ⚡ Match Impact (15%)
     - 🏆 Awards & Milestones (10%)
     - 🛡️ Big-Match / Tournament Knockout Multiplier (5%)
   - Real-time weight tuning via the Admin Console with instant full database recalculation.

2. **Ball-by-Ball Live Scorer Console**
   - Interactive scoring console for match operators:
     - Quick buttons for `0, 1, 2, 3, 4, 6`
     - Extras: `Wide (WD)`, `No Ball (NB)`, `Leg Bye (LB)`, `Bye`
     - Dismissals (`Wicket`) with auto commentary generation
   - Live updates synced across scorecards and player averages.

3. **Complete Cricket Intelligence Catalog**
   - **Player Profiles**: Comprehensive career stats (Test, ODI, T20, IPL), career best bowling, milestone counters, and form charts.
   - **Player Comparison Matrix**: Side-by-side comparative analysis with Recharts bar & radar comparisons.
   - **Teams & Squads**: International boards and franchise clubs with historical records.
   - **Tournaments & Points Tables**: Full standings with NRR, fixtures, and playoff brackets.
   - **Official Rankings**: ICC Test, ODI, and T20 leaderboards for Batting, Bowling, and All-Rounders.
   - **World Records Archive**: Benchmark milestones, fastest centuries, and all-time aggregates.
   - **Newsroom**: Editorial articles, tactical debriefs, and match reports.
   - **Personal Watchlist**: Authenticated users can favorite and follow legends.

4. **Role-Based Security & Management**
   - JWT Authentication with automatic Refresh Token rotation.
   - Roles: `SuperAdmin`, `Admin`, `ContentManager` (Scorer), and `User` (Fan).
   - Pre-configured demo accounts for instantaneous testing.

---

## 🏗️ Architecture & Technology Stack

### Backend (`/Backend`)
- **Framework**: ASP.NET Core Web API (.NET 10, C#)
- **Architecture**: Clean Architecture (`Domain`, `Application`, `Infrastructure`, `API`)
- **Database**: Entity Framework Core 10 (SQL Server)
- **Patterns**: Generic Repository & Unit of Work, DTOs, Global Exception Middleware
- **Security**: JWT Bearer Tokens, BCrypt password hashing, CORS policies
- **Auto-Initialization**: `DbInitializer.cs` creates and seeds legends, teams, tournaments, and live matches on startup.

### Frontend (`/Frontend/cricket-heroes-ui`)
- **Framework**: React 18, TypeScript, Vite
- **Styling**: Tailwind CSS, Glassmorphism, Dark UI, Lucide Icons
- **Data & State**: TanStack Query (React Query), Axios Interceptors, Context API
- **Charts & Visualization**: Recharts (Form trends, comparison radar & bars)
- **Routing**: React Router 6/7

---

## 🚀 Port Strategy (Zero Conflict Guarantee)

To guarantee that Cricket Heroes runs seamlessly alongside existing services:
- **Backend API**: `http://localhost:5050` (Swagger UI: `http://localhost:5050/swagger`)
- **Frontend UI**: `http://localhost:5175`

---

## ⚡ Quick Start Guide

### 1. Database Setup
Ensure SQL Server (LocalDB or Express or Developer) is running.
The connection string is pre-configured in `Backend/CricketHeroes.API/appsettings.json`:
```json
"ConnectionStrings": {
  "DefaultConnection": "Server=(localdb)\\mssqllocaldb;Database=CricketHeroesDb;Trusted_Connection=True;MultipleActiveResultSets=true;TrustServerCertificate=True"
}
```
*(Optional)* You can also run the full relational scripts manually from:
- Schema: `Database/CricketHeroes_Schema.sql`
- Seed Data: `Database/SeedData.sql`

### 2. Run Backend API
```powershell
cd d:\Cricket_Auction\CricketHeroes\Backend\CricketHeroes.API
dotnet run --urls "http://localhost:5050"
```
Swagger UI will be live at: **http://localhost:5050/swagger**

### 3. Run Frontend UI
```powershell
cd d:\Cricket_Auction\CricketHeroes\Frontend\cricket-heroes-ui
npm install
npm run dev -- --port 5175
```
Open **http://localhost:5175** in your browser.

---

## 🔑 Demo Login Credentials

| Role | Email | Password | Access Level |
| :--- | :--- | :--- | :--- |
| **SuperAdmin** | `admin@cricketheroes.com` | `Admin@123` | Full control: Hero config, users, database, scorer |
| **ContentManager** | `manager@cricketheroes.com` | `Manager@123` | Live match scorer, teams, fixtures, editorial news |
| **Fan User** | `user@cricketheroes.com` | `User@123` | Personal favorites, comparisons, live match viewer |

*(One-click auto-fill buttons are provided directly on the `/login` screen)*

---

## 📁 Directory Structure

```
CricketHeroes/
├── Database/
│   ├── CricketHeroes_Schema.sql
│   └── SeedData.sql
├── Backend/
│   ├── CricketHeroes.Domain/
│   ├── CricketHeroes.Application/
│   ├── CricketHeroes.Infrastructure/
│   └── CricketHeroes.API/
└── Frontend/
    └── cricket-heroes-ui/
        ├── src/
        │   ├── components/
        │   ├── contexts/
        │   ├── layouts/
        │   ├── pages/
        │   │   ├── admin/
        │   │   └── ...
        │   ├── services/
        │   └── types/
        ├── package.json
        └── vite.config.ts
```
