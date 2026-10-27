using System;
using System.Collections.Generic;
using CricketHeroes.Domain.Common;

namespace CricketHeroes.Domain.Entities
{
    public class Player : BaseEntity
    {
        public string? FirstName { get; set; }
        public string? LastName { get; set; }
        public string? CountryName { get; set; }
        public int? PlayerType { get; set; }
        public string? FullName { get; set; }
        public string? ShortName { get; set; }
        public string? DisplayName { get; set; }
        public DateTime? DateOfBirth { get; set; }
        public string? Nationality { get; set; } = "Indian";
        public int? CountryId { get; set; }
        public int? CurrentTeamId { get; set; }
        public string? ProfileImage { get; set; }
        public string? BannerImage { get; set; }
        public string? PlayingRole { get; set; } = "Batsman"; // Batsman, Bowler, AllRounder, WicketKeeper
        public string? BattingStyle { get; set; } = "Right-arm Bat";
        public string? BowlingStyle { get; set; } = "Right-arm Fast";
        public int? JerseyNumber { get; set; }
        public DateTime? DebutDate { get; set; }
        public DateTime? RetirementDate { get; set; }
        public bool IsRetired { get; set; } = false;
        public bool IsActive { get; set; } = true;
        public string? Biography { get; set; }

        public virtual Country? Country { get; set; }
        public virtual Team? CurrentTeam { get; set; }

        public virtual HeroScore? HeroScore { get; set; }
        public virtual ICollection<PlayerCareerStat> CareerStats { get; set; } = new List<PlayerCareerStat>();
        public virtual ICollection<PlayerTeam> PlayerTeams { get; set; } = new List<PlayerTeam>();
        public virtual ICollection<PlayerRanking> Rankings { get; set; } = new List<PlayerRanking>();
        public virtual ICollection<PlayerAchievement> Achievements { get; set; } = new List<PlayerAchievement>();
        public virtual ICollection<BattingPerformance> BattingPerformances { get; set; } = new List<BattingPerformance>();
        public virtual ICollection<BowlingPerformance> BowlingPerformances { get; set; } = new List<BowlingPerformance>();
        public virtual ICollection<FieldingPerformance> FieldingPerformances { get; set; } = new List<FieldingPerformance>();
        public virtual ICollection<FavoritePlayer> FavoritedByUsers { get; set; } = new List<FavoritePlayer>();
        public virtual ICollection<FollowedPlayer> Followers { get; set; } = new List<FollowedPlayer>();
    }

    public class PlayerTeam
    {
        public int Id { get; set; }
        public int PlayerId { get; set; }
        public int TeamId { get; set; }
        public DateTime? StartDate { get; set; }
        public DateTime? EndDate { get; set; }
        public bool IsCurrentTeam { get; set; } = true;
        public bool? IsPlaying11 { get; set; } = false;

        public virtual Player Player { get; set; } = null!;
        public virtual Team Team { get; set; } = null!;
    }

    public class PlayerCareerStat
    {
        public int Id { get; set; }
        public int PlayerId { get; set; }
        public string Format { get; set; } = "ODI"; // TEST, ODI, T20, IPL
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
        public string? BestBowlingMatch { get; set; } = "0/0";
        public decimal BowlingAverage { get; set; }
        public decimal EconomyRate { get; set; }
        public decimal BowlingStrikeRate { get; set; }
        public int FourWickets { get; set; }
        public int FiveWickets { get; set; }
        public int TenWickets { get; set; }

        public int Catches { get; set; }
        public int Stumpings { get; set; }
        public int RunOuts { get; set; }
        public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

        public virtual Player Player { get; set; } = null!;
    }

    public class HeroScore
    {
        public int Id { get; set; }
        public int PlayerId { get; set; }
        public decimal TotalScore { get; set; } = 75.0m;
        public decimal PerformanceScore { get; set; } = 75.0m;
        public decimal ConsistencyScore { get; set; } = 75.0m;
        public decimal RecentFormScore { get; set; } = 75.0m;
        public decimal MatchImpactScore { get; set; } = 75.0m;
        public decimal AwardsScore { get; set; } = 75.0m;
        public decimal BigMatchImpactScore { get; set; } = 75.0m;
        public string PerformanceLevel { get; set; } = "Elite";
        public string RecentForm { get; set; } = "Steady";
        public string CareerImpact { get; set; } = "Key Performer";
        public DateTime LastCalculatedAt { get; set; } = DateTime.UtcNow;

        public virtual Player Player { get; set; } = null!;
    }

    public class HeroScoreConfig : BaseEntity
    {
        public string ConfigName { get; set; } = "Default Global Formula";
        public decimal PerformanceWeight { get; set; } = 30.00m;
        public decimal ConsistencyWeight { get; set; } = 20.00m;
        public decimal RecentFormWeight { get; set; } = 20.00m;
        public decimal MatchImpactWeight { get; set; } = 15.00m;
        public decimal AwardsWeight { get; set; } = 10.00m;
        public decimal BigMatchWeight { get; set; } = 5.00m;
        public bool IsActive { get; set; } = true;
    }

    public class PlayerRanking
    {
        public int Id { get; set; }
        public int PlayerId { get; set; }
        public string Category { get; set; } = "Batting"; // Batting, Bowling, AllRounder
        public string Format { get; set; } = "ODI"; // TEST, ODI, T20
        public int Rank { get; set; }
        public int Rating { get; set; } = 800;
        public int? PreviousRank { get; set; }
        public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

        public virtual Player Player { get; set; } = null!;
    }
}
