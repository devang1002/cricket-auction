using System;
using CricketAuction.Domain.Common;
using CricketAuction.Domain.Enums;

namespace CricketAuction.Domain.Entities
{
    public class AuctionQueue : BaseEntity
    {
        public int AuctionId { get; set; }
        public Auction Auction { get; set; } = null!;

        public int PlayerId { get; set; }
        public Player Player { get; set; } = null!;

        public int SetNumber { get; set; } = 1;
        public int OrderIndex { get; set; } = 1;
        public PlayerAuctionStatus Status { get; set; } = PlayerAuctionStatus.Queued;
        public int RoundNumber { get; set; } = 1;
    }

    public class AuctionBid : BaseEntity
    {
        public int AuctionId { get; set; }
        public Auction Auction { get; set; } = null!;

        public int PlayerId { get; set; }
        public Player Player { get; set; } = null!;

        public int TeamId { get; set; }
        public Team Team { get; set; } = null!;

        public int? UserId { get; set; }
        public User? User { get; set; }

        public decimal BidAmount { get; set; }
        public DateTime BidTime { get; set; } = DateTime.UtcNow;
        public int BidSequence { get; set; }
        public bool IsValid { get; set; } = true;
        public string? RejectedReason { get; set; }
    }

    public class AuctionResult : BaseEntity
    {
        public int AuctionId { get; set; }
        public Auction Auction { get; set; } = null!;

        public int PlayerId { get; set; }
        public Player Player { get; set; } = null!;

        public int? WinningTeamId { get; set; }
        public Team? WinningTeam { get; set; }

        public decimal FinalPrice { get; set; }
        public decimal BasePrice { get; set; }
        public AuctionResultType ResultType { get; set; }
        public DateTime SoldAt { get; set; } = DateTime.UtcNow;

        public int? AuctioneerId { get; set; }
        public User? Auctioneer { get; set; }
    }

    public class Notification : BaseEntity
    {
        public int? UserId { get; set; }
        public User? User { get; set; }

        public int? TeamId { get; set; }
        public Team? Team { get; set; }

        public string Title { get; set; } = string.Empty;
        public string Message { get; set; } = string.Empty;
        public NotificationType NotificationType { get; set; }
        public bool IsRead { get; set; } = false;
        public string? ReferenceId { get; set; }
    }

    public class AuditLog : BaseEntity
    {
        public int? UserId { get; set; }
        public User? User { get; set; }

        public string Action { get; set; } = string.Empty;
        public string Module { get; set; } = string.Empty;
        public string EntityName { get; set; } = string.Empty;
        public string? EntityId { get; set; }
        public string? OldValue { get; set; }
        public string? NewValue { get; set; }
        public string? IPAddress { get; set; }
    }

    public class SystemSetting : BaseEntity
    {
        public string SettingKey { get; set; } = string.Empty;
        public string SettingValue { get; set; } = string.Empty;
        public string? Description { get; set; }
        public string Category { get; set; } = "General";
    }
}
