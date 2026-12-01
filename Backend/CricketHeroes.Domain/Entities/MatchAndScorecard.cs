using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations.Schema;
using CricketHeroes.Domain.Common;

namespace CricketHeroes.Domain.Entities
{
    public class Match : BaseEntity
    {
        public int? TournamentId { get; set; }
        public string MatchType { get; set; } = "T20"; // Test, ODI, T20, T20I, League, Final, SemiFinal
        public string? MatchNumber { get; set; }
        public string? Season { get; set; } = "2026";
        public int Team1Id { get; set; }
        public int Team2Id { get; set; }
        public string Venue { get; set; } = string.Empty;
        public string? City { get; set; }
        public DateTime MatchDate { get; set; }
        public TimeSpan? StartTime { get; set; }
        public string Status { get; set; } = "Upcoming"; // Upcoming, Live, Completed, Abandoned, Postponed
        public int? TossWinnerId { get; set; }
        public string? TossDecision { get; set; } // Bat, Bowl
        public int? WinnerTeamId { get; set; }
        public string? ResultSummary { get; set; }
        public int? PlayerOfMatchId { get; set; }
        public int CurrentInningsNumber { get; set; } = 1;
        public int TotalOvers { get; set; } = 20;
        public int? TargetRuns { get; set; }
        public int? CreatedByUserId { get; set; }
        public string? CreatedByUserName { get; set; }

        public virtual Tournament? Tournament { get; set; }
        public virtual Team Team1 { get; set; } = null!;
        public virtual Team Team2 { get; set; } = null!;
        public virtual Team? TossWinnerTeam { get; set; }
        public virtual Team? WinnerTeam { get; set; }
        public virtual Player? PlayerOfMatch { get; set; }

        public virtual ICollection<MatchInnings> Innings { get; set; } = new List<MatchInnings>();
        public virtual ICollection<BattingPerformance> BattingPerformances { get; set; } = new List<BattingPerformance>();
        public virtual ICollection<BowlingPerformance> BowlingPerformances { get; set; } = new List<BowlingPerformance>();
        public virtual ICollection<FieldingPerformance> FieldingPerformances { get; set; } = new List<FieldingPerformance>();
        public virtual ICollection<BallByBall> BallByBalls { get; set; } = new List<BallByBall>();
        public virtual ICollection<Partnership> Partnerships { get; set; } = new List<Partnership>();
    }

    public class MatchInnings
    {
        public int Id { get; set; }
        public int MatchId { get; set; }
        public int InningsNumber { get; set; }
        public int BattingTeamId { get; set; }
        public int BowlingTeamId { get; set; }
        public int TotalRuns { get; set; }
        public int Wickets { get; set; }
        public decimal Overs { get; set; }
        public int Extras { get; set; }
        public int Byes { get; set; }
        public int LegByes { get; set; }
        public int Wides { get; set; }
        public int NoBalls { get; set; }
        public int PenaltyRuns { get; set; }
        public bool IsDeclared { get; set; }
        public bool IsCompleted { get; set; }
        public int? CurrentBowlerPlayerId { get; set; }

        public virtual Match Match { get; set; } = null!;
        public virtual Team BattingTeam { get; set; } = null!;
        public virtual Team BowlingTeam { get; set; } = null!;

        public virtual ICollection<BattingPerformance> BattingPerformances { get; set; } = new List<BattingPerformance>();
        public virtual ICollection<BowlingPerformance> BowlingPerformances { get; set; } = new List<BowlingPerformance>();
        public virtual ICollection<BallByBall> BallByBalls { get; set; } = new List<BallByBall>();
        public virtual ICollection<Partnership> Partnerships { get; set; } = new List<Partnership>();
    }

    public class BattingPerformance
    {
        public int Id { get; set; }
        public int InningsId { get; set; }
        public int? MatchId { get; set; }
        public int PlayerId { get; set; }
        public int BattingPosition { get; set; } = 1;
        public int Runs { get; set; }
        public int BallsFaced { get; set; }
        [NotMapped]
        public int Balls { get => BallsFaced; set => BallsFaced = value; }
        public int Fours { get; set; }
        public int Sixes { get; set; }
        public decimal StrikeRate { get; set; }
        public string DismissalType { get; set; } = "Not Out";
        [NotMapped]
        public string Dismissal { get => DismissalType; set => DismissalType = value; }
        public string? BowlerName { get; set; }
        public string? FielderName { get; set; }
        public int? BowlerId { get; set; }
        public int? FielderId { get; set; }
        public bool IsNotOut { get; set; } = true;

        public virtual MatchInnings Innings { get; set; } = null!;
        public virtual Match? Match { get; set; }
        public virtual Player Player { get; set; } = null!;
        public virtual Player? Bowler { get; set; }
        public virtual Player? Fielder { get; set; }
    }

    public class BowlingPerformance
    {
        public int Id { get; set; }
        public int InningsId { get; set; }
        public int? MatchId { get; set; }
        public int PlayerId { get; set; }
        public decimal Overs { get; set; }
        public int Maidens { get; set; }
        public int RunsConceded { get; set; }
        public int Wickets { get; set; }
        public decimal EconomyRate { get; set; }
        [NotMapped]
        public decimal Economy { get => EconomyRate; set => EconomyRate = value; }
        public int Wides { get; set; }
        public int NoBalls { get; set; }
        public int DotBalls { get; set; }
        public DateTime? LastBowledAt { get; set; }

        public virtual MatchInnings Innings { get; set; } = null!;
        public virtual Match? Match { get; set; }
        public virtual Player Player { get; set; } = null!;
    }

    public class FieldingPerformance
    {
        public int Id { get; set; }
        public int MatchId { get; set; }
        public int PlayerId { get; set; }
        public int Catches { get; set; }
        public int RunOuts { get; set; }
        public int Stumpings { get; set; }

        public virtual Match Match { get; set; } = null!;
        public virtual Player Player { get; set; } = null!;
    }

    public class BallByBall
    {
        public int Id { get; set; }
        public int? MatchId { get; set; }
        public int InningsId { get; set; }
        public int OverNumber { get; set; }
        public int BallNumber { get; set; }
        public int BatsmanId { get; set; }
        public int BowlerId { get; set; }
        public int? NonStrikerId { get; set; }
        public int RunsScored { get; set; }
        public int Extras { get; set; }
        public string? ExtraType { get; set; } = "None"; // WD, NB, B, LB, None
        public bool IsWicket { get; set; }
        public string? DismissalType { get; set; }
        public int? OutPlayerId { get; set; }
        public string BallDisplay { get; set; } = "0";
        public string? Commentary { get; set; }
        public DateTime Timestamp { get; set; } = DateTime.UtcNow;

        public virtual Match? Match { get; set; }
        public virtual MatchInnings Innings { get; set; } = null!;
        public virtual Player Batsman { get; set; } = null!;
        public virtual Player Bowler { get; set; } = null!;
        public virtual Player? NonStriker { get; set; }
        public virtual Player? OutPlayer { get; set; }
    }

    public class Partnership
    {
        public int Id { get; set; }
        public int? MatchId { get; set; }
        public int InningsId { get; set; }
        public int WicketNumber { get; set; }
        public int? Batsman1Id { get; set; }
        public string Player1Name { get; set; } = string.Empty;
        public int Player1Runs { get; set; }
        public int? Batsman2Id { get; set; }
        public string Player2Name { get; set; } = string.Empty;
        public int Player2Runs { get; set; }
        public int PartnershipRuns { get; set; }
        public int Balls { get; set; }

        public virtual Match? Match { get; set; }
        public virtual MatchInnings Innings { get; set; } = null!;
        public virtual Player? Batsman1 { get; set; }
        public virtual Player? Batsman2 { get; set; }
    }
}
