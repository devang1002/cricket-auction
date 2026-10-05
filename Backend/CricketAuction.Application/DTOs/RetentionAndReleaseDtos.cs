using System;
using CricketAuction.Application.DTOs.Player;
using CricketAuction.Domain.Enums;

namespace CricketAuction.Application.DTOs.RetentionAndRelease
{
    public class RetentionDto
    {
        public int Id { get; set; }
        public int SeasonId { get; set; }
        public string SeasonName { get; set; } = string.Empty;
        public int TeamId { get; set; }
        public string TeamName { get; set; } = string.Empty;
        public int PlayerId { get; set; }
        public string PlayerName { get; set; } = string.Empty;
        public string? PlayerImage { get; set; }
        public PlayerType PlayerType { get; set; }
        public string Country { get; set; } = string.Empty;
        public bool IsOverseas { get; set; }
        public decimal RetentionPrice { get; set; }
        public RetentionStatus Status { get; set; }
        public string? ApprovedBy { get; set; }
        public DateTime? ApprovedAt { get; set; }
        public DateTime CreatedAt { get; set; }
    }

    public class CreateRetentionDto
    {
        public int SeasonId { get; set; }
        public int TeamId { get; set; }
        public int PlayerId { get; set; }
        public decimal RetentionPrice { get; set; }
    }

    public class ApproveRetentionDto
    {
        public int RetentionId { get; set; }
        public bool IsApproved { get; set; }
    }

    public class ReleaseDto
    {
        public int Id { get; set; }
        public int SeasonId { get; set; }
        public string SeasonName { get; set; } = string.Empty;
        public int TeamId { get; set; }
        public string TeamName { get; set; } = string.Empty;
        public int PlayerId { get; set; }
        public string PlayerName { get; set; } = string.Empty;
        public string? PlayerImage { get; set; }
        public PlayerType PlayerType { get; set; }
        public string? ReleaseReason { get; set; }
        public ReleaseStatus Status { get; set; }
        public string? ApprovedBy { get; set; }
        public DateTime? ApprovedAt { get; set; }
        public DateTime CreatedAt { get; set; }
    }

    public class CreateReleaseDto
    {
        public int SeasonId { get; set; }
        public int TeamId { get; set; }
        public int PlayerId { get; set; }
        public string? ReleaseReason { get; set; }
    }

    public class ApproveReleaseDto
    {
        public int ReleaseId { get; set; }
        public bool IsApproved { get; set; }
    }
}
