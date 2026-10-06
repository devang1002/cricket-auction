using System;
using System.Collections.Generic;
using CricketAuction.Domain.Common;
using CricketAuction.Domain.Enums;

namespace CricketAuction.Domain.Entities
{
    public class Season : BaseEntity
    {
        public string Name { get; set; } = string.Empty;
        public string Code { get; set; } = string.Empty;
        public string? Description { get; set; }
        public DateTime StartDate { get; set; }
        public DateTime EndDate { get; set; }
        public DateTime? RegistrationStartDate { get; set; }
        public DateTime? RegistrationEndDate { get; set; }
        public decimal? FranchiseRegistrationFee { get; set; } = 0;
        public decimal? FranchiseDefaultPurse { get; set; } = 1000000000;
        public SeasonStatus Status { get; set; } = SeasonStatus.Draft;

        public ICollection<Auction> Auctions { get; set; } = new List<Auction>();
        public ICollection<Team> Teams { get; set; } = new List<Team>();
        public ICollection<PlayerRetention> Retentions { get; set; } = new List<PlayerRetention>();
        public ICollection<PlayerRelease> Releases { get; set; } = new List<PlayerRelease>();
        public ICollection<TeamSquad> Squads { get; set; } = new List<TeamSquad>();
        public ICollection<PlayerSeasonStats> SeasonStats { get; set; } = new List<PlayerSeasonStats>();
    }

    public class Auction : BaseEntity
    {
        public int SeasonId { get; set; }
        public Season Season { get; set; } = null!;

        public string Name { get; set; } = string.Empty;
        public AuctionType AuctionType { get; set; } = AuctionType.MegaAuction;
        public DateTime StartDate { get; set; }
        public TimeSpan? StartTime { get; set; }
        public TimeSpan? EndTime { get; set; }
        public AuctionStatus Status { get; set; } = AuctionStatus.Draft;
        public string? Description { get; set; }

        public int? CurrentPlayerId { get; set; }
        public Player? CurrentPlayer { get; set; }

        public decimal CurrentBid { get; set; } = 0;
        public int? CurrentWinningTeamId { get; set; }
        public Team? CurrentWinningTeam { get; set; }

        public int BidTimerSeconds { get; set; } = 20;
        public int RemainingTimerSeconds { get; set; } = 20;
        public bool IsTimerPaused { get; set; } = false;
        public int CurrentRound { get; set; } = 1;

        public AuctionRule? Rule { get; set; }
        public ICollection<PlayerRegistration> Registrations { get; set; } = new List<PlayerRegistration>();
        public ICollection<AuctionQueue> QueueItems { get; set; } = new List<AuctionQueue>();
        public ICollection<AuctionBid> Bids { get; set; } = new List<AuctionBid>();
        public ICollection<AuctionResult> Results { get; set; } = new List<AuctionResult>();
        public ICollection<TeamPurseTransaction> PurseTransactions { get; set; } = new List<TeamPurseTransaction>();
    }

    public class AuctionRule : BaseEntity
    {
        public int AuctionId { get; set; }
        public Auction Auction { get; set; } = null!;

        public decimal DefaultTeamPurse { get; set; } = 1000000000; // 100 Cr default
        public decimal MaxTeamPurse { get; set; } = 1000000000;
        public int MinSquadSize { get; set; } = 18;
        public int MaxSquadSize { get; set; } = 25;
        public int MaxOverseasPlayers { get; set; } = 8;
        public int MinDomesticPlayers { get; set; } = 10;
        public int DefaultBidTimerSeconds { get; set; } = 20;
        public decimal LowPurseThreshold { get; set; } = 50000000; // 5 Cr
        public decimal? MaxBidPerPlayer { get; set; } // Nullable, support for capped bids or unlimited
        public bool AutoSellOnTimerExpiry { get; set; } = false;

        public ICollection<AuctionBidIncrementRule> BidIncrementRules { get; set; } = new List<AuctionBidIncrementRule>();
    }

    public class AuctionBidIncrementRule : BaseEntity
    {
        public int AuctionRuleId { get; set; }
        public AuctionRule AuctionRule { get; set; } = null!;

        public decimal MinPrice { get; set; }
        public decimal MaxPrice { get; set; }
        public decimal IncrementAmount { get; set; }
    }
}
