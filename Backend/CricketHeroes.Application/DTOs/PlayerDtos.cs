using System;
using System.Collections.Generic;

namespace CricketHeroes.Application.DTOs
{
    public class CountryDto
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string Code { get; set; } = string.Empty;
        public string? FlagImage { get; set; }
    }

    public class PlayerCareerStatDto
    {
        public int Id { get; set; }
        public int PlayerId { get; set; }
        public string Format { get; set; } = string.Empty; // TEST, ODI, T20, IPL
        public int Matches { get; set; }
        public int Innings { get; set; }
        public int NotOuts { get; set; }
        public int Runs { get; set; }
        public int HighestScore { get; set; }
        public bool IsHighestScoreNotOut { get; set; }
        public decimal BattingAverage { get; set; }
        public int BallsFaced { get; set; }
        public decimal BattingStrikeRate { get; set; }
        public int Hundreds { get; set; }
        public int Fifties { get; set; }
        public int Fours { get; set; }
        public int Sixes { get; set; }

        public int BowlingInnings { get; set; }
        public decimal OversBowled { get; set; }
        public int Maidens { get; set; }
        public int RunsConceded { get; set; }
        public int Wickets { get; set; }
        public string? BestBowlingMatch { get; set; }
        public decimal BowlingAverage { get; set; }
        public decimal EconomyRate { get; set; }
        public decimal BowlingStrikeRate { get; set; }
        public int FourWickets { get; set; }
        public int FiveWickets { get; set; }
        public int TenWickets { get; set; }

        public int Catches { get; set; }
        public int Stumpings { get; set; }
        public int RunOuts { get; set; }
    }

    public class PlayerDto
    {
        public int Id { get; set; }
        public string FullName { get; set; } = string.Empty;
        public string? ShortName { get; set; }
        public string DisplayName { get; set; } = string.Empty;
        public DateTime? DateOfBirth { get; set; }
        public int? Age => DateOfBirth.HasValue ? (int)((DateTime.UtcNow - DateOfBirth.Value).TotalDays / 365.25) : null;
        public string Nationality { get; set; } = string.Empty;
        public int? CountryId { get; set; }
        public string? CountryName { get; set; }
        public string? CountryCode { get; set; }
        public string? CountryFlagImage { get; set; }
        public int? CurrentTeamId { get; set; }
        public string? CurrentTeamName { get; set; }
        public string? ProfileImage { get; set; }
        public string? BannerImage { get; set; }
        public string PlayingRole { get; set; } = string.Empty;
        public string BattingStyle { get; set; } = string.Empty;
        public string BowlingStyle { get; set; } = string.Empty;
        public int? JerseyNumber { get; set; }
        public DateTime? DebutDate { get; set; }
        public DateTime? RetirementDate { get; set; }
        public bool IsRetired { get; set; }
        public bool IsActive { get; set; }
        public string? Biography { get; set; }
        
        // Summary aggregated numbers
        public int TotalRuns { get; set; }
        public int TotalWickets { get; set; }
        public int TotalMatches { get; set; }
        public int TotalHundreds { get; set; }
        public int TotalFifties { get; set; }
        public decimal BattingStrikeRate { get; set; }
        public decimal BowlingEconomy { get; set; }
        public decimal HeroScore { get; set; } = 50.0m;
        public string? PerformanceLevel { get; set; }
        public string? RecentForm { get; set; }
        public int FollowersCount { get; set; }
        public bool IsFavorited { get; set; }
        public bool IsFollowed { get; set; }
        public List<string> TeamNames { get; set; } = new List<string>();
        public List<int> TeamIds { get; set; } = new List<int>();
        public bool IsPlaying11 { get; set; }
    }

    public class PlayerDetailDto : PlayerDto
    {
        public List<PlayerCareerStatDto> CareerStats { get; set; } = new List<PlayerCareerStatDto>();
        public List<PlayerAchievementDto> Achievements { get; set; } = new List<PlayerAchievementDto>();
        public List<TeamDto> Teams { get; set; } = new List<TeamDto>();
        public HeroScoreDto? HeroScoreDetail { get; set; }
        public List<PlayerRankingDto> Rankings { get; set; } = new List<PlayerRankingDto>();
        public List<BattingPerformanceDto> RecentBatting { get; set; } = new List<BattingPerformanceDto>();
        public List<BowlingPerformanceDto> RecentBowling { get; set; } = new List<BowlingPerformanceDto>();
    }

    public class CreatePlayerDto
    {
        public string FullName { get; set; } = string.Empty;
        public string? ShortName { get; set; }
        public string DisplayName { get; set; } = string.Empty;
        public DateTime? DateOfBirth { get; set; }
        public string Nationality { get; set; } = string.Empty;
        public int? CountryId { get; set; }
        public string? ProfileImage { get; set; }
        public string? BannerImage { get; set; }
        public string PlayingRole { get; set; } = "Batsman";
        public string BattingStyle { get; set; } = "Right Handed Bat";
        public string BowlingStyle { get; set; } = "Right-arm Off Break";
        public int? JerseyNumber { get; set; }
        public DateTime? DebutDate { get; set; }
        public DateTime? RetirementDate { get; set; }
        public bool IsRetired { get; set; } = false;
        public bool IsActive { get; set; } = true;
        public string? Biography { get; set; }
        public List<int>? TeamIds { get; set; }
        public int? CareerRuns { get; set; }
        public int? CareerWickets { get; set; }
        public int? CareerHundreds { get; set; }
        public int? CareerFifties { get; set; }
        public int? CareerMatches { get; set; }
    }

    public class UpdatePlayerDto : CreatePlayerDto
    {
        public int Id { get; set; }
    }

    public class PlayerComparisonItemDto
    {
        public PlayerDto Player { get; set; } = null!;
        public Dictionary<string, PlayerCareerStatDto> StatsByFormat { get; set; } = new Dictionary<string, PlayerCareerStatDto>();
        public HeroScoreDto? HeroScore { get; set; }
        public Dictionary<string, decimal> RadarMetrics { get; set; } = new Dictionary<string, decimal>();
    }

    public class PlayerComparisonDto
    {
        public List<PlayerComparisonItemDto> Players { get; set; } = new List<PlayerComparisonItemDto>();
        public List<string> FormatsAvailable { get; set; } = new List<string> { "TEST", "ODI", "T20", "IPL" };
        public string Summary { get; set; } = string.Empty;
    }

    public class BulkCreatePlayersDto
    {
        public List<CreatePlayerDto> Players { get; set; } = new List<CreatePlayerDto>();
        public int? TargetTeamId { get; set; }
    }

    public class BulkImportResultDto
    {
        public int TotalSubmitted { get; set; }
        public int Successful { get; set; }
        public int Failed { get; set; }
        public List<string> Errors { get; set; } = new List<string>();
        public List<PlayerDto> CreatedPlayers { get; set; } = new List<PlayerDto>();
    }
}
