using System;

namespace CricketHeroes.Application.DTOs
{
    public class HeroScoreDto
    {
        public int Id { get; set; }
        public int PlayerId { get; set; }
        public string PlayerName { get; set; } = string.Empty;
        public string? PlayerImage { get; set; }
        public string? CountryName { get; set; }
        public string PlayingRole { get; set; } = string.Empty;

        public decimal TotalScore { get; set; }
        public decimal PerformanceScore { get; set; }
        public decimal ConsistencyScore { get; set; }
        public decimal RecentFormScore { get; set; }
        public decimal MatchImpactScore { get; set; }
        public decimal AwardsScore { get; set; }
        public decimal BigMatchImpactScore { get; set; }

        public string PerformanceLevel { get; set; } = "Legendary"; // Legendary, Elite, World Class, Emerging, Good
        public string RecentForm { get; set; } = "Exceptional"; // Exceptional, Hot, Steady, Cold
        public string CareerImpact { get; set; } = "All-Time Great";
        public DateTime LastCalculatedAt { get; set; }
    }

    public class HeroScoreConfigDto
    {
        public int Id { get; set; }
        public string ConfigName { get; set; } = "Default Formula";
        public decimal PerformanceWeight { get; set; } = 30.0m;
        public decimal ConsistencyWeight { get; set; } = 20.0m;
        public decimal RecentFormWeight { get; set; } = 20.0m;
        public decimal MatchImpactWeight { get; set; } = 15.0m;
        public decimal AwardsWeight { get; set; } = 10.0m;
        public decimal BigMatchWeight { get; set; } = 5.0m;
        public bool IsActive { get; set; } = true;
    }

    public class PlayerRankingDto
    {
        public int Id { get; set; }
        public int PlayerId { get; set; }
        public string PlayerName { get; set; } = string.Empty;
        public string? PlayerImage { get; set; }
        public string? CountryName { get; set; }
        public string? CountryFlagImage { get; set; }
        public string Category { get; set; } = "Batting"; // Batting, Bowling, AllRounder
        public string Format { get; set; } = "ODI"; // TEST, ODI, T20
        public int Rank { get; set; }
        public int Rating { get; set; }
        public int? PreviousRank { get; set; }
        public int Matches { get; set; }
        public int Runs { get; set; }
        public int Wickets { get; set; }
        public decimal Average { get; set; }
        public decimal StrikeRate { get; set; }
        public DateTime UpdatedAt { get; set; }
    }

    public class UpdateRankingDto
    {
        public int PlayerId { get; set; }
        public string Category { get; set; } = "Batting";
        public string Format { get; set; } = "ODI";
        public int Rank { get; set; }
        public int Rating { get; set; }
        public int? PreviousRank { get; set; }
    }
}
