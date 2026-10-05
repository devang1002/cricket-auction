using System;
using System.Collections.Generic;
using CricketAuction.Application.DTOs.Bidding;
using CricketAuction.Application.DTOs.Player;
using CricketAuction.Application.DTOs.Team;
using CricketAuction.Domain.Enums;

namespace CricketAuction.Application.DTOs.Reports
{
    public class AuctionSummaryReportDto
    {
        public int AuctionId { get; set; }
        public string AuctionName { get; set; } = string.Empty;
        public string SeasonName { get; set; } = string.Empty;
        public DateTime StartDate { get; set; }
        public AuctionStatus Status { get; set; }

        public int TotalRegisteredPlayers { get; set; }
        public int TotalSoldPlayers { get; set; }
        public int TotalUnsoldPlayers { get; set; }
        public decimal TotalSpent { get; set; }
        public decimal AveragePlayerPrice { get; set; }
        public decimal HighestPrice { get; set; }
        public decimal LowestPrice { get; set; }
        
        public AuctionResultDto? MostExpensivePlayer { get; set; }
        public string? MostActiveTeam { get; set; }
        public int TotalBidsPlaced { get; set; }
        public decimal TotalBidVolume { get; set; }

        public List<TeamSpendingSummaryDto> TeamSpendings { get; set; } = new List<TeamSpendingSummaryDto>();
        public List<CategorySummaryDto> CategoryBreakdown { get; set; } = new List<CategorySummaryDto>();
        public List<RoleSummaryDto> RoleBreakdown { get; set; } = new List<RoleSummaryDto>();
    }

    public class TeamSpendingSummaryDto
    {
        public int TeamId { get; set; }
        public string TeamName { get; set; } = string.Empty;
        public string? Logo { get; set; }
        public string PrimaryColor { get; set; } = "#1E40AF";
        public decimal InitialPurse { get; set; }
        public decimal SpentAmount { get; set; }
        public decimal RemainingPurse { get; set; }
        public int TotalPlayersBought { get; set; }
        public int OverseasBought { get; set; }
        public int DomesticBought { get; set; }
        public decimal HighestPurchase { get; set; }
        public decimal AveragePurchase { get; set; }
    }

    public class CategorySummaryDto
    {
        public string CategoryName { get; set; } = string.Empty;
        public int TotalPlayers { get; set; }
        public int SoldCount { get; set; }
        public int UnsoldCount { get; set; }
        public decimal TotalSpent { get; set; }
        public decimal AveragePrice { get; set; }
    }

    public class RoleSummaryDto
    {
        public PlayerType PlayerType { get; set; }
        public string RoleName => PlayerType.ToString();
        public int TotalPlayers { get; set; }
        public int SoldCount { get; set; }
        public decimal TotalSpent { get; set; }
        public decimal AveragePrice { get; set; }
    }

    public class AuctionLeaderboardDto
    {
        public List<AuctionResultDto> TopPurchases { get; set; } = new List<AuctionResultDto>();
        public List<TeamSpendingSummaryDto> MostSpentTeams { get; set; } = new List<TeamSpendingSummaryDto>();
        public List<TeamSpendingSummaryDto> MostPlayersBoughtTeams { get; set; } = new List<TeamSpendingSummaryDto>();
        public List<TeamSpendingSummaryDto> TopRemainingPurseTeams { get; set; } = new List<TeamSpendingSummaryDto>();
    }

    public class DashboardAnalyticsDto
    {
        public int TotalSeasons { get; set; }
        public int ActiveAuctions { get; set; }
        public int TotalTeams { get; set; }
        public int TotalPlayers { get; set; }
        public int SoldPlayers { get; set; }
        public int UnsoldPlayers { get; set; }
        public decimal TotalSpending { get; set; }
        public int TotalBids { get; set; }

        public List<CategorySummaryDto> CategoryStats { get; set; } = new List<CategorySummaryDto>();
        public List<RoleSummaryDto> RoleStats { get; set; } = new List<RoleSummaryDto>();
        public List<TeamSpendingSummaryDto> TeamPurseStats { get; set; } = new List<TeamSpendingSummaryDto>();
        public List<AuctionResultDto> RecentTopBuys { get; set; } = new List<AuctionResultDto>();
    }
}
