using System;
using System.Collections.Generic;
using CricketAuction.Domain.Common;
using CricketAuction.Domain.Enums;

namespace CricketAuction.Domain.Entities
{
    public class Team : BaseEntity
    {
        public int SeasonId { get; set; }
        public Season Season { get; set; } = null!;

        public string TeamName { get; set; } = string.Empty;
        public string ShortCode { get; set; } = string.Empty;
        public string? Logo { get; set; }
        public string PrimaryColor { get; set; } = "#1E40AF"; // Hex color
        public string SecondaryColor { get; set; } = "#F59E0B";
        public string OwnerName { get; set; } = string.Empty;
        public string ManagerName { get; set; } = string.Empty;
        public string HomeCity { get; set; } = string.Empty;
        
        public decimal InitialPurse { get; set; } = 1000000000; // 100 Cr
        public decimal CurrentPurse { get; set; } = 1000000000;

        public int MaxSquadSize { get; set; } = 25;
        public int MinSquadSize { get; set; } = 18;
        public int MaxForeignPlayers { get; set; } = 8;
        public int MaxDomesticPlayers { get; set; } = 17;
        public bool Status { get; set; } = true;

        public ICollection<TeamUser> TeamUsers { get; set; } = new List<TeamUser>();
        public ICollection<TeamSquad> SquadMembers { get; set; } = new List<TeamSquad>();
        public ICollection<TeamPurseTransaction> PurseTransactions { get; set; } = new List<TeamPurseTransaction>();
        public ICollection<PlayerRetention> Retentions { get; set; } = new List<PlayerRetention>();
        public ICollection<PlayerRelease> Releases { get; set; } = new List<PlayerRelease>();
        public ICollection<AuctionBid> Bids { get; set; } = new List<AuctionBid>();
        public ICollection<AuctionResult> WonAuctions { get; set; } = new List<AuctionResult>();
    }

    public class TeamUser : BaseEntity
    {
        public int TeamId { get; set; }
        public Team Team { get; set; } = null!;

        public int UserId { get; set; }
        public User User { get; set; } = null!;

        public DateTime AssignedAt { get; set; } = DateTime.UtcNow;
    }

    public class TeamSquad : BaseEntity
    {
        public int TeamId { get; set; }
        public Team Team { get; set; } = null!;

        public int SeasonId { get; set; }
        public Season Season { get; set; } = null!;

        public int PlayerId { get; set; }
        public Player Player { get; set; } = null!;

        public int? AuctionId { get; set; }
        public Auction? Auction { get; set; }

        public decimal BoughtPrice { get; set; }
        public bool IsRetained { get; set; } = false;
        public bool IsCaptain { get; set; } = false;
        public bool IsViceCaptain { get; set; } = false;
        public DateTime JoinedAt { get; set; } = DateTime.UtcNow;
    }

    public class TeamPurseTransaction : BaseEntity
    {
        public int TeamId { get; set; }
        public Team Team { get; set; } = null!;

        public int? AuctionId { get; set; }
        public Auction? Auction { get; set; }

        public int? PlayerId { get; set; }
        public Player? Player { get; set; }

        public TransactionType TransactionType { get; set; }
        public decimal Amount { get; set; }
        public decimal BalanceBefore { get; set; }
        public decimal BalanceAfter { get; set; }
        public string Description { get; set; } = string.Empty;
    }
}
