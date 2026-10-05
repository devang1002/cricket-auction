using System;
using System.Collections.Generic;
using CricketAuction.Application.DTOs.Player;
using CricketAuction.Application.DTOs.SeasonAndAuction;
using CricketAuction.Application.DTOs.Team;
using CricketAuction.Domain.Enums;

namespace CricketAuction.Application.DTOs.Bidding
{
    public class PlaceBidRequestDto
    {
        public int AuctionId { get; set; }
        public int PlayerId { get; set; }
        public decimal BidAmount { get; set; }
        public int? TeamId { get; set; } // If team manager, auto-resolved from claims
    }

    public class BidResponseDto
    {
        public bool Success { get; set; }
        public string Message { get; set; } = string.Empty;
        public int BidId { get; set; }
        public int AuctionId { get; set; }
        public int PlayerId { get; set; }
        public int TeamId { get; set; }
        public string TeamName { get; set; } = string.Empty;
        public string TeamShortCode { get; set; } = string.Empty;
        public string? TeamLogo { get; set; }
        public string TeamPrimaryColor { get; set; } = "#1E40AF";
        public decimal BidAmount { get; set; }
        public decimal NextMinimumBid { get; set; }
        public int RemainingTimerSeconds { get; set; }
        public DateTime BidTime { get; set; }
    }

    public class BidHistoryDto
    {
        public int Id { get; set; }
        public int AuctionId { get; set; }
        public int PlayerId { get; set; }
        public string PlayerName { get; set; } = string.Empty;
        public int TeamId { get; set; }
        public string TeamName { get; set; } = string.Empty;
        public string TeamShortCode { get; set; } = string.Empty;
        public string? TeamLogo { get; set; }
        public string PrimaryColor { get; set; } = "#1E40AF";
        public decimal BidAmount { get; set; }
        public DateTime BidTime { get; set; }
        public int BidSequence { get; set; }
        public bool IsValid { get; set; }
        public string? RejectedReason { get; set; }
    }

    public class LiveAuctionStateDto
    {
        public int AuctionId { get; set; }
        public string AuctionName { get; set; } = string.Empty;
        public AuctionStatus Status { get; set; }
        public int CurrentRound { get; set; }
        
        // Spotlight player
        public PlayerDto? CurrentPlayer { get; set; }
        public PlayerRegistrationDto? CurrentPlayerRegistration { get; set; }
        public decimal CurrentBid { get; set; }
        public decimal BasePrice { get; set; }
        public decimal NextValidBid { get; set; }
        public List<decimal> QuickBidOptions { get; set; } = new List<decimal>();

        public int? CurrentWinningTeamId { get; set; }
        public string? CurrentWinningTeamName { get; set; }
        public string? CurrentWinningTeamLogo { get; set; }
        public string? CurrentWinningTeamColor { get; set; }

        public int TimerSeconds { get; set; }
        public int RemainingTimerSeconds { get; set; }
        public bool IsTimerPaused { get; set; }
        public bool IsTimerDisabled { get; set; }
        public bool IsBiddingOpen { get; set; }

        public List<BidHistoryDto> RecentBids { get; set; } = new List<BidHistoryDto>();
        public List<TeamDto> TeamPurses { get; set; } = new List<TeamDto>();
        public List<AuctionResultDto> RecentlySoldPlayers { get; set; } = new List<AuctionResultDto>();
        public List<AuctionQueueItemDto> UpcomingPlayers { get; set; } = new List<AuctionQueueItemDto>();

        // Statistics Summary
        public int TotalSold { get; set; }
        public int TotalUnsold { get; set; }
        public int TotalRemainingInQueue { get; set; }
        public decimal TotalSpent { get; set; }
    }

    public class AuctionControlRequestDto
    {
        public int AuctionId { get; set; }
        public int? PlayerId { get; set; }
        public string? Reason { get; set; }
        public decimal? CustomBasePrice { get; set; }
    }

    public class AuctionResultDto
    {
        public int Id { get; set; }
        public int AuctionId { get; set; }
        public string AuctionName { get; set; } = string.Empty;
        public int PlayerId { get; set; }
        public string PlayerName { get; set; } = string.Empty;
        public string? PlayerImage { get; set; }
        public PlayerType PlayerType { get; set; }
        public string Country { get; set; } = string.Empty;
        public bool IsOverseas { get; set; }
        public int? WinningTeamId { get; set; }
        public string? WinningTeamName { get; set; }
        public string? WinningTeamLogo { get; set; }
        public decimal FinalPrice { get; set; }
        public decimal BasePrice { get; set; }
        public AuctionResultType ResultType { get; set; }
        public DateTime SoldAt { get; set; }
        public decimal PriceIncreasePercentage => BasePrice > 0 ? ((FinalPrice - BasePrice) / BasePrice) * 100 : 0;
    }
}
