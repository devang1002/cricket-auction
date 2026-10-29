using System;
using System.Collections.Generic;
using CricketAuction.Domain.Common;
using CricketAuction.Domain.Enums;

namespace CricketAuction.Domain.Entities
{
    public class Player : BaseEntity
    {
        public string? FirstName { get; set; } = string.Empty;
        public string? LastName { get; set; } = string.Empty;
        public string? DisplayName { get; set; } = string.Empty;
        public string? FullName { get; set; }
        public string? ShortName { get; set; }
        public DateTime? DateOfBirth { get; set; }
        public string? Nationality { get; set; } = string.Empty;
        public string? Country { get; set; } = string.Empty;
        public bool IsOverseas { get; set; } = false;

        public PlayerType PlayerType { get; set; } = PlayerType.Batsman;
        public string? PlayingRole { get; set; }
        public BattingStyle BattingStyle { get; set; } = BattingStyle.RightHand;
        public BowlingStyle BowlingStyle { get; set; } = BowlingStyle.None;
        public string? BowlingType { get; set; } // e.g., Off-break, Leg-spin, Express Pace
        public bool WicketKeeper { get; set; } = false;
        public string? ProfileImage { get; set; }
        public string? Biography { get; set; }
        public bool? IsRetired { get; set; } = false;
        public bool IsActive { get; set; } = true;

        public PlayerCareerStats? CareerStats { get; set; }
        public ICollection<PlayerSeasonStats> SeasonStats { get; set; } = new List<PlayerSeasonStats>();
        public ICollection<PlayerRegistration> Registrations { get; set; } = new List<PlayerRegistration>();
        public ICollection<TeamSquad> SquadHistories { get; set; } = new List<TeamSquad>();
        public ICollection<AuctionBid> Bids { get; set; } = new List<AuctionBid>();
        public ICollection<AuctionResult> AuctionResults { get; set; } = new List<AuctionResult>();
        public ICollection<PlayerRetention> Retentions { get; set; } = new List<PlayerRetention>();
        public ICollection<PlayerRelease> Releases { get; set; } = new List<PlayerRelease>();
    }

    public class PlayerCategory : BaseEntity
    {
        public string Name { get; set; } = string.Empty; // e.g. Marquee, Platinum, Gold, Silver, Emerging
        public string? Description { get; set; }
        public decimal DefaultBasePrice { get; set; } = 20000000; // e.g. 2 Cr
        public int Sequence { get; set; } = 1;
        public bool IsActive { get; set; } = true;

        public ICollection<PlayerRegistration> Registrations { get; set; } = new List<PlayerRegistration>();
    }

    public class PlayerRegistration : BaseEntity
    {
        public int AuctionId { get; set; }
        public Auction Auction { get; set; } = null!;

        public int PlayerId { get; set; }
        public Player Player { get; set; } = null!;

        public int CategoryId { get; set; }
        public PlayerCategory Category { get; set; } = null!;

        public decimal BasePrice { get; set; }
        public int? JerseyNumber { get; set; }
        public RegistrationStatus RegistrationStatus { get; set; } = RegistrationStatus.Pending;
        public PlayerAuctionStatus AuctionStatus { get; set; } = PlayerAuctionStatus.Pending;

        public int SetNumber { get; set; } = 1;
        public int SequenceInSet { get; set; } = 1;

        public string? ApprovedBy { get; set; }
        public DateTime? ApprovedAt { get; set; }
    }

    public class PlayerCareerStats : BaseEntity
    {
        public int PlayerId { get; set; }
        public Player Player { get; set; } = null!;

        public int Matches { get; set; }
        public int Runs { get; set; }
        public int HighestScore { get; set; }
        public decimal BattingAverage { get; set; }
        public decimal StrikeRate { get; set; }
        public int Hundreds { get; set; }
        public int Fifties { get; set; }

        public int Wickets { get; set; }
        public string? BestBowling { get; set; }
        public decimal BowlingAverage { get; set; }
        public decimal Economy { get; set; }

        public int Catches { get; set; }
        public int Stumpings { get; set; }
    }

    public class PlayerSeasonStats : BaseEntity
    {
        public int PlayerId { get; set; }
        public Player Player { get; set; } = null!;

        public int SeasonId { get; set; }
        public Season Season { get; set; } = null!;

        public int Matches { get; set; }
        public int Runs { get; set; }
        public int HighestScore { get; set; }
        public decimal BattingAverage { get; set; }
        public decimal StrikeRate { get; set; }
        public int Hundreds { get; set; }
        public int Fifties { get; set; }

        public int Wickets { get; set; }
        public string? BestBowling { get; set; }
        public decimal BowlingAverage { get; set; }
        public decimal Economy { get; set; }

        public int Catches { get; set; }
        public int Stumpings { get; set; }
    }

    public class PlayerRetention : BaseEntity
    {
        public int SeasonId { get; set; }
        public Season Season { get; set; } = null!;

        public int TeamId { get; set; }
        public Team Team { get; set; } = null!;

        public int PlayerId { get; set; }
        public Player Player { get; set; } = null!;

        public decimal RetentionPrice { get; set; }
        public RetentionStatus Status { get; set; } = RetentionStatus.Pending;

        public string? ApprovedBy { get; set; }
        public DateTime? ApprovedAt { get; set; }
    }

    public class PlayerRelease : BaseEntity
    {
        public int SeasonId { get; set; }
        public Season Season { get; set; } = null!;

        public int TeamId { get; set; }
        public Team Team { get; set; } = null!;

        public int PlayerId { get; set; }
        public Player Player { get; set; } = null!;

        public string? ReleaseReason { get; set; }
        public ReleaseStatus Status { get; set; } = ReleaseStatus.Approved;

        public string? ApprovedBy { get; set; }
        public DateTime? ApprovedAt { get; set; }
    }
}
