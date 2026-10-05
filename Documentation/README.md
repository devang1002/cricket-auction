# 🏏 Premier Cricket League (PCL) - Auction Management System

An enterprise-grade, real-time Cricket Auction Management Platform built on **Clean Architecture** with **ASP.NET Core (.NET 10)**, **Entity Framework Core**, **SQL Server**, **SignalR**, and **React 19 + TypeScript + Vite + Tailwind CSS**.

---

## 🚀 Key Highlights & Architectural Strengths

* **⚡ Real-Time Bidding with SignalR**: Ultra-low latency bid synchronization, instant counter-bid broadcasts, live countdown timer reset on every valid bid, and hammer-down audio-visual celebrations.
* **🛡️ Concurrency-Safe Atomic Transactions**: EF Core database transactions guarantee zero double-selling, zero negative franchise purses, and instantaneous squad assignment upon SOLD hammer adjudication.
* **👑 Dynamic Rules & Categorization Engine**: Fully dynamic configuration without hardcoded teams, categories, base prices, or rules. Configurable bid increment brackets (e.g. 0-1 Cr => 10 Lakh, 1-5 Cr => 25 Lakh, etc.).
* **👔 Role-Based Multi-Portal Architecture**:
  * **Super Admin / Admin**: Seasons, Mega/Mini Auctions, 8 Franchises, 100+ Player Master Pool, Registration Approvals, Retention/Release Ledger, and Security Audit Logs.
  * **Auctioneer**: Live Gavel Desk, Open Bidding, Pause/Resume, SOLD, UNSOLD, Skip, and Re-Auction Queue Manager.
  * **Franchise Team Manager**: Dedicated franchise portal, Live Bidding Room, Squad Roster with Captain/Vice-Captain designation, and Purse Transaction Ledger.
  * **Audience / Viewer**: Public live stream floor, Leaderboards (top signings, highest spenders, purse standings), and Player Talent Pool.

---

## 🏗️ Solution & Project Structure

```text
CricketAuction/
│
├── Backend/
│   ├── CricketAuction.API            # Controllers, Exception Middleware, Swagger OpenAPI, DI
│   ├── CricketAuction.Application    # DTOs, Mapping Profiles, FluentValidators, Service Interfaces
│   ├── CricketAuction.Domain         # Core Entities, BaseEntity, Domain Enums
│   ├── CricketAuction.Infrastructure # SignalR Hub, BiddingEngine, Auth, Reporting, Audit Services
│   └── CricketAuction.Persistence    # DbContext, GenericRepository, UnitOfWork, Realistic Seed Data
│
├── Frontend/
│   └── cricket-auction-web/          # React 19, TypeScript, Vite, Tailwind CSS, TanStack Query, SignalR
│
├── Tests/
│   └── CricketAuction.Tests/         # Unit & Integration Tests (BiddingEngine, Purse, Limits, Transactions)
│
└── Documentation/
    ├── README.md
    ├── API.md
    ├── Database.md
    └── UserGuide.md
```

---

## 🛠️ Technology Stack

### Backend
* **Language & Runtime**: C# 14 / .NET 10
* **Framework**: ASP.NET Core Web API
* **ORM & Database**: Entity Framework Core 10 / Microsoft SQL Server
* **Real-Time Communication**: ASP.NET Core SignalR (`/hubs/auction`)
* **Security & Auth**: JWT Bearer Tokens with Role and Team Claims, BCrypt password hashing
* **Validation & Mapping**: FluentValidation & AutoMapper
* **Logging & Telemetry**: Serilog & Structured Audit Logger
* **API Documentation**: OpenAPI / Swagger v10

### Frontend
* **Core Framework**: React 19 + TypeScript (ES2023)
* **Build Tool**: Vite 8
* **Styling**: Tailwind CSS v4, Glassmorphism design tokens, Chakra Petch & Outfit sports typography
* **State Management**: TanStack React Query v5 & React Context
* **Real-Time Client**: `@microsoft/signalr`
* **Icons & Visuals**: Lucide Icons & Canvas Confetti
* **Data Visualization**: Recharts (Purse usage bar charts, role pie charts)

---

## ⚡ Quick Start Guide

### 1. Backend Setup (.NET 10 API)
```bash
cd Backend/CricketAuction.API
dotnet run
```
* **API Base URL**: `http://localhost:5000` / `https://localhost:7123`
* **Swagger UI**: `http://localhost:5000/swagger`
* **SignalR Endpoint**: `http://localhost:5000/hubs/auction`

### 2. Frontend Setup (React + Vite)
```bash
cd Frontend/cricket-auction-web
npm install
npm run dev
```
* **Web App URL**: `http://localhost:3000`

---

## 👥 Demo Personas & Credentials

| Role | Username | Password | Notes |
| :--- | :--- | :--- | :--- |
| **Super Admin** | `superadmin` | `Admin@123` | Full administrative control & audit logs |
| **Auctioneer** | `auctioneer` | `Admin@123` | Official hammer, sold/unsold, re-auction |
| **Team Manager (Mumbai)** | `manager_mumbai` | `Admin@123` | Mumbai Titans (₹100 Cr Purse) |
| **Team Manager (Chennai)** | `manager_chennai` | `Admin@123` | Chennai Kings (₹100 Cr Purse) |
| **Audience Viewer** | `viewer` | `Admin@123` | Read-only public auction viewer |

*(Note: The navbar and login screen include a **One-Click Role Switcher** to easily experience all 5 roles.)*
