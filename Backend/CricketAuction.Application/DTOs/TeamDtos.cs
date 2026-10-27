using System;
using System.Collections.Generic;
using CricketAuction.Domain.Enums;

namespace CricketAuction.Application.DTOs.Team
{
    public class TeamDto
    {
        public int Id { get; set; }
        public int SeasonId { get; set; }
        public string SeasonName { get; set; } = string.Empty;
        public string TeamName { get; set; } = string.Empty;
        public string ShortCode { get; set; } = string.Empty;
        public string? Logo { get; set; }
        public string PrimaryColor { get; set; } = "#1E40AF";
        public string SecondaryColor { get; set; } = "#F59E0B";
        public string OwnerName { get; set; } = string.Empty;
        public string ManagerName { get; set; } = string.Empty;
        public string HomeCity { get; set; } = string.Empty;
        
        public decimal InitialPurse { get; set; }
        public decimal CurrentPurse { get; set; }
        public decimal SpentAmount => InitialPurse - CurrentPurse;

        public int MaxSquadSize { get; set; }
        public int MinSquadSize { get; set; }
        public int MaxForeignPlayers { get; set; }
        public int MaxDomesticPlayers { get; set; }
        public bool Status { get; set; }

        public int TotalSquadCount { get; set; }
        public int PlayersBoughtCount => TotalSquadCount;
        public int OverseasCount { get; set; }
        public int ForeignPlayersCount => OverseasCount;
        public int DomesticCount { get; set; }
        public int DomesticPlayersCount => DomesticCount;
        public int RetainedCount { get; set; }
        public decimal AveragePlayerCost { get; set; }
        public decimal HighestPurchase { get; set; }
        public decimal LowestPurchase { get; set; }
    }

    public class CreateTeamDto
    {
        public int SeasonId { get; set; }
        public string TeamName { get; set; } = string.Empty;
        public string ShortCode { get; set; } = string.Empty;
        public string? Logo { get; set; }
        public string PrimaryColor { get; set; } = "#1E40AF";
        public string SecondaryColor { get; set; } = "#F59E0B";
        public string OwnerName { get; set; } = string.Empty;
        public string ManagerName { get; set; } = string.Empty;
        public string HomeCity { get; set; } = string.Empty;
        public decimal InitialPurse { get; set; } = 1000000000;
        public int MaxSquadSize { get; set; } = 25;
        public int MinSquadSize { get; set; } = 18;
        public int MaxForeignPlayers { get; set; } = 8;
        public int MaxDomesticPlayers { get; set; } = 17;
    }

    public class UpdateTeamDto
    {
        public string TeamName { get; set; } = string.Empty;
        public string ShortCode { get; set; } = string.Empty;
        public string? Logo { get; set; }
        public string PrimaryColor { get; set; } = "#1E40AF";
        public string SecondaryColor { get; set; } = "#F59E0B";
        public string OwnerName { get; set; } = string.Empty;
        public string ManagerName { get; set; } = string.Empty;
        public string HomeCity { get; set; } = string.Empty;
        public decimal InitialPurse { get; set; }
        public int MaxSquadSize { get; set; }
        public int MinSquadSize { get; set; }
        public int MaxForeignPlayers { get; set; }
        public int MaxDomesticPlayers { get; set; }
        public bool Status { get; set; }
    }

    public class TeamSquadMemberDto
    {
        public int Id { get; set; }
        public int TeamId { get; set; }
        public string TeamName { get; set; } = string.Empty;
        public int PlayerId { get; set; }
        public string PlayerName { get; set; } = string.Empty;
        public string? ProfileImage { get; set; }
        public PlayerType PlayerType { get; set; }
        public BattingStyle BattingStyle { get; set; }
        public BowlingStyle BowlingStyle { get; set; }
        public string Country { get; set; } = string.Empty;
        public bool IsOverseas { get; set; }
        public decimal BoughtPrice { get; set; }
        public bool IsRetained { get; set; }
        public bool IsCaptain { get; set; }
        public bool IsViceCaptain { get; set; }
        public DateTime JoinedAt { get; set; }
    }

    public class AssignSquadRolesDto
    {
        public int TeamId { get; set; }
        public int? CaptainPlayerId { get; set; }
        public int? ViceCaptainPlayerId { get; set; }
    }

    public class TeamDashboardDto
    {
        public TeamDto Team { get; set; } = null!;
        public List<TeamSquadMemberDto> Squad { get; set; } = new List<TeamSquadMemberDto>();
        public List<PurseTransactionDto> RecentTransactions { get; set; } = new List<PurseTransactionDto>();
        
        // Squad Breakdown
        public int BatsmenCount { get; set; }
        public int BowlersCount { get; set; }
        public int AllRoundersCount { get; set; }
        public int WicketKeepersCount { get; set; }

        public int RemainingSlots => Team.MaxSquadSize - Team.TotalSquadCount;
        public int RemainingOverseasSlots => Team.MaxForeignPlayers - Team.OverseasCount;
        public decimal MaxAllowedNextBid { get; set; }
        public bool IsPurseLow { get; set; }
    }

    public class PurseTransactionDto
    {
        public int Id { get; set; }
        public int TeamId { get; set; }
        public string TeamName { get; set; } = string.Empty;
        public int? AuctionId { get; set; }
        public string? AuctionName { get; set; }
        public int? PlayerId { get; set; }
        public string? PlayerName { get; set; }
        public TransactionType TransactionType { get; set; }
        public decimal Amount { get; set; }
        public decimal BalanceBefore { get; set; }
        public decimal BalanceAfter { get; set; }
        public string Description { get; set; } = string.Empty;
        public DateTime CreatedAt { get; set; }
    }

    public class AdjustPurseDto
    {
        public int TeamId { get; set; }
        public int? AuctionId { get; set; }
        public decimal Amount { get; set; } // positive or negative
        public TransactionType TransactionType { get; set; } = TransactionType.Adjustment;
        public string Reason { get; set; } = string.Empty;
    }

    public class PublicRegisterFranchiseDto
    {
        public int SeasonId { get; set; }
        public string TeamName { get; set; } = string.Empty;
        
        private string _shortCode = string.Empty;
        public string ShortCode 
        { 
            get => _shortCode; 
            set => _shortCode = value; 
        }
        public string TeamCode 
        { 
            get => _shortCode; 
            set => _shortCode = value; 
        }

        public string? Logo { get; set; }
        public string PrimaryColor { get; set; } = "#1E40AF";
        public string SecondaryColor { get; set; } = "#F59E0B";
        public string OwnerName { get; set; } = string.Empty;
        public string OwnerEmail { get; set; } = string.Empty;
        public string OwnerPhone { get; set; } = string.Empty;
        public string ManagerName { get; set; } = string.Empty;
        public string HomeCity { get; set; } = string.Empty;

        private decimal _requestedPurse = 1000000000;
        public decimal RequestedPurse 
        { 
            get => _requestedPurse; 
            set => _requestedPurse = value; 
        }
        public decimal TotalBudget 
        { 
            get => _requestedPurse; 
            set => _requestedPurse = value; 
        }
        public decimal PurseBudget 
        { 
            get => _requestedPurse; 
            set => _requestedPurse = value; 
        }

        public string? Password { get; set; }
        public string? ApplicationNotes { get; set; }
    }

    public class ApproveFranchiseDto
    {
        public decimal ApprovedPurse { get; set; } = 1000000000;
        public int MaxSquadSize { get; set; } = 25;
        public int MinSquadSize { get; set; } = 18;
        public int MaxForeignPlayers { get; set; } = 8;
        public bool IsApproved { get; set; } = true;
    }

    public class DirectAddSquadPlayerDto
    {
        public int TeamId { get; set; }
        public int PlayerId { get; set; }
        public decimal BoughtPrice { get; set; } = 0;
        public bool DeductFromPurse { get; set; } = true;
        public string? Reason { get; set; }
    }
}
