using System;
using System.Collections.Generic;
using CricketAuction.Domain.Enums;

namespace CricketAuction.Application.DTOs.Player
{
    public class PlayerDto
    {
        public int Id { get; set; }
        public string FirstName { get; set; } = string.Empty;
        public string LastName { get; set; } = string.Empty;
        public string DisplayName { get; set; } = string.Empty;
        public DateTime? DateOfBirth { get; set; }
        public int? Age => DateOfBirth.HasValue ? (int)((DateTime.UtcNow - DateOfBirth.Value).TotalDays / 365.25) : null;
        public string Nationality { get; set; } = string.Empty;
        public string Country { get; set; } = string.Empty;
        public bool IsOverseas { get; set; }

        public PlayerType PlayerType { get; set; }
        public BattingStyle BattingStyle { get; set; }
        public BowlingStyle BowlingStyle { get; set; }
        public string? BowlingType { get; set; }
        public bool WicketKeeper { get; set; }
        public string? ProfileImage { get; set; }
        public string? Biography { get; set; }
        public bool IsActive { get; set; }

        public PlayerCareerStatsDto? CareerStats { get; set; }
        public decimal? LastSoldPrice { get; set; }
        public string? CurrentTeamName { get; set; }
        public DateTime CreatedAt { get; set; }
    }

    public class CreatePlayerDto
    {
        public string FirstName { get; set; } = string.Empty;
        public string LastName { get; set; } = string.Empty;
        public string DisplayName { get; set; } = string.Empty;
        public DateTime? DateOfBirth { get; set; }
        public string Nationality { get; set; } = string.Empty;
        public string Country { get; set; } = string.Empty;
        public bool IsOverseas { get; set; }

        public PlayerType PlayerType { get; set; } = PlayerType.Batsman;
        public BattingStyle BattingStyle { get; set; } = BattingStyle.RightHand;
        public BowlingStyle BowlingStyle { get; set; } = BowlingStyle.None;
        public string? BowlingType { get; set; }
        public bool WicketKeeper { get; set; }
        public string? ProfileImage { get; set; }
        public string? Biography { get; set; }

        public PlayerCareerStatsDto? CareerStats { get; set; }
    }

    public class UpdatePlayerDto
    {
        public string FirstName { get; set; } = string.Empty;
        public string LastName { get; set; } = string.Empty;
        public string DisplayName { get; set; } = string.Empty;
        public DateTime? DateOfBirth { get; set; }
        public string Nationality { get; set; } = string.Empty;
        public string Country { get; set; } = string.Empty;
        public bool IsOverseas { get; set; }

        public PlayerType PlayerType { get; set; }
        public BattingStyle BattingStyle { get; set; }
        public BowlingStyle BowlingStyle { get; set; }
        public string? BowlingType { get; set; }
        public bool WicketKeeper { get; set; }
        public string? ProfileImage { get; set; }
        public string? Biography { get; set; }
        public bool IsActive { get; set; }

        public PlayerCareerStatsDto? CareerStats { get; set; }
    }

    public class PlayerCareerStatsDto
    {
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

    public class PlayerCategoryDto
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string? Description { get; set; }
        public decimal DefaultBasePrice { get; set; }
        public int Sequence { get; set; }
        public bool IsActive { get; set; }
        public int PlayersCount { get; set; }
    }

    public class CreatePlayerCategoryDto
    {
        public string Name { get; set; } = string.Empty;
        public string? Description { get; set; }
        public decimal DefaultBasePrice { get; set; } = 20000000;
        public int Sequence { get; set; } = 1;
    }

    public class UpdatePlayerCategoryDto
    {
        public string Name { get; set; } = string.Empty;
        public string? Description { get; set; }
        public decimal DefaultBasePrice { get; set; }
        public int Sequence { get; set; }
        public bool IsActive { get; set; }
    }

    public class PlayerRegistrationDto
    {
        public int Id { get; set; }
        public int AuctionId { get; set; }
        public string AuctionName { get; set; } = string.Empty;
        public int PlayerId { get; set; }
        public string PlayerName { get; set; } = string.Empty;
        public string? ProfileImage { get; set; }
        public PlayerType PlayerType { get; set; }
        public string Country { get; set; } = string.Empty;
        public bool IsOverseas { get; set; }

        public int CategoryId { get; set; }
        public string CategoryName { get; set; } = string.Empty;
        public decimal BasePrice { get; set; }
        public int? JerseyNumber { get; set; }
        public RegistrationStatus RegistrationStatus { get; set; }
        public PlayerAuctionStatus AuctionStatus { get; set; }

        public int SetNumber { get; set; }
        public int SequenceInSet { get; set; }
        public string? ApprovedBy { get; set; }
        public DateTime? ApprovedAt { get; set; }
        public DateTime CreatedAt { get; set; }

        public PlayerCareerStatsDto? CareerStats { get; set; }
    }

    public class RegisterPlayerDto
    {
        public int AuctionId { get; set; }
        public int PlayerId { get; set; }
        public int CategoryId { get; set; }
        public decimal? CustomBasePrice { get; set; }
        public decimal? BasePrice { get; set; }
        public int? JerseyNumber { get; set; }
        public int SetNumber { get; set; } = 1;
    }

    public class BulkRegisterPlayersDto
    {
        public int AuctionId { get; set; }
        public List<int> PlayerIds { get; set; } = new List<int>();
        public int CategoryId { get; set; }
        public decimal? CustomBasePrice { get; set; }
        public decimal? BasePrice { get; set; }
        public int SetNumber { get; set; } = 1;
    }

    public class ApproveRegistrationDto
    {
        public int RegistrationId { get; set; }
        public bool IsApproved { get; set; } = true;
        public int? CategoryId { get; set; }
        public decimal? FinalBasePrice { get; set; }
        public decimal? BasePrice { get; set; }
        public int? SetNumber { get; set; }
    }

    public class BulkUpdateRegistrationsDto
    {
        public int? AuctionId { get; set; }
        public List<int> RegistrationIds { get; set; } = new List<int>();
        public int? CategoryId { get; set; }
        public decimal? BasePrice { get; set; }
        public decimal? CustomBasePrice { get; set; }
        public int? SetNumber { get; set; }
        public bool? IsApproved { get; set; } = true;
    }

    public class SelfNominatePlayerDto
    {
        public int AuctionId { get; set; }
        public int? SeasonId { get; set; }
        public string FirstName { get; set; } = string.Empty;
        public string LastName { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string PhoneNumber { get; set; } = string.Empty;
        public string Country { get; set; } = "India";
        public string City { get; set; } = string.Empty;
        public DateTime? DateOfBirth { get; set; }
        public PlayerType PlayerType { get; set; } = PlayerType.AllRounder;
        public BattingStyle BattingStyle { get; set; } = BattingStyle.RightHand;
        public BowlingStyle BowlingStyle { get; set; } = BowlingStyle.RightArmMedium;
        public string? BowlingType { get; set; }
        public bool WicketKeeper { get; set; }
        public string? ProfileImage { get; set; }
        public string? Biography { get; set; }
        public int? JerseyNumber { get; set; }
        public decimal? RequestedBasePrice { get; set; }
        public string? PaymentTransactionId { get; set; }
        public decimal RegistrationFeePaid { get; set; }
        public string? Password { get; set; }
        public string? Notes { get; set; }
    }

    public class PlayerDetailDto
    {
        public PlayerDto Player { get; set; } = null!;
        public List<PlayerRegistrationDto> AuctionRegistrations { get; set; } = new List<PlayerRegistrationDto>();
        public List<PlayerAuctionHistoryDto> AuctionHistory { get; set; } = new List<PlayerAuctionHistoryDto>();
    }

    public class PlayerAuctionHistoryDto
    {
        public int AuctionId { get; set; }
        public string AuctionName { get; set; } = string.Empty;
        public string SeasonName { get; set; } = string.Empty;
        public decimal BasePrice { get; set; }
        public decimal FinalPrice { get; set; }
        public AuctionResultType ResultType { get; set; }
        public string? WinningTeamName { get; set; }
        public string? WinningTeamLogo { get; set; }
        public DateTime Date { get; set; }
        public decimal PriceIncreasePercentage => BasePrice > 0 ? ((FinalPrice - BasePrice) / BasePrice) * 100 : 0;
    }
}
