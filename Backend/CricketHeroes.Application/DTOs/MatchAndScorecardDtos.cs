using System;
using System.Collections.Generic;

namespace CricketHeroes.Application.DTOs
{
    public class MatchDto
    {
        public int Id { get; set; }
        public int? TournamentId { get; set; }
        public string? TournamentName { get; set; }
        public string MatchType { get; set; } = "T20";
        public string? MatchNumber { get; set; }
        public string? Season { get; set; }
        public int Team1Id { get; set; }
        public string Team1Name { get; set; } = string.Empty;
        public string Team1ShortName { get; set; } = string.Empty;
        public string? Team1Logo { get; set; }
        public int Team2Id { get; set; }
        public string Team2Name { get; set; } = string.Empty;
        public string Team2ShortName { get; set; } = string.Empty;
        public string? Team2Logo { get; set; }
        public string Venue { get; set; } = string.Empty;
        public string? City { get; set; }
        public DateTime MatchDate { get; set; }
        public TimeSpan? StartTime { get; set; }
        public string Status { get; set; } = "Upcoming"; // Upcoming, Live, Completed, Abandoned, Postponed
        public int? TossWinnerId { get; set; }
        public string? TossWinnerName { get; set; }
        public string? TossDecision { get; set; }
        public int? WinnerTeamId { get; set; }
        public string? WinnerTeamName { get; set; }
        public string? ResultSummary { get; set; }
        public int? PlayerOfMatchId { get; set; }
        public string? PlayerOfMatchName { get; set; }

        // Live Scores Summary
        public string? Team1ScoreSummary { get; set; } // "182/4 (20.0 ov)"
        public string? Team2ScoreSummary { get; set; } // "145/6 (17.2 ov)"
        public int? CurrentBattingTeamId { get; set; } // ID of team currently batting
        public string? LiveMatchStatusText { get; set; } // "India won by 37 runs" or "India need 38 runs in 16 balls"
        public int? CreatedByUserId { get; set; }
        public string? CreatedByUserName { get; set; }
    }

    public class CreateMatchDto
    {
        public int? TournamentId { get; set; }
        public string MatchType { get; set; } = "T20";
        public string? MatchNumber { get; set; }
        public string? Season { get; set; }
        public int Team1Id { get; set; }
        public int Team2Id { get; set; }
        public string Venue { get; set; } = string.Empty;
        public string? City { get; set; }
        public DateTime MatchDate { get; set; }
        public TimeSpan? StartTime { get; set; }
        public string Status { get; set; } = "Upcoming";
        public int? TossWinnerId { get; set; }
        public string? TossDecision { get; set; }
        public int? CreatedByUserId { get; set; }
        public string? CreatedByUserName { get; set; }
    }

    public class UpdateMatchDto : CreateMatchDto
    {
        public int Id { get; set; }
        public int? WinnerTeamId { get; set; }
        public string? ResultSummary { get; set; }
        public int? PlayerOfMatchId { get; set; }
    }

    public class BattingPerformanceDto
    {
        public int Id { get; set; }
        public int InningsId { get; set; }
        public int PlayerId { get; set; }
        public string PlayerName { get; set; } = string.Empty;
        public string? PlayerImage { get; set; }
        public int BattingPosition { get; set; }
        public int Runs { get; set; }
        public int Balls { get; set; }
        public int Fours { get; set; }
        public int Sixes { get; set; }
        public decimal StrikeRate => Balls > 0 ? System.Math.Round((decimal)Runs / Balls * 100m, 2) : 0;
        public string Dismissal { get; set; } = "not out";
        public string? BowlerName { get; set; }
        public string? FielderName { get; set; }
        public bool IsNotOut { get; set; }
    }

    public class BowlingPerformanceDto
    {
        public int Id { get; set; }
        public int InningsId { get; set; }
        public int PlayerId { get; set; }
        public string PlayerName { get; set; } = string.Empty;
        public string? PlayerImage { get; set; }
        public decimal Overs { get; set; }
        public int Maidens { get; set; }
        public int RunsConceded { get; set; }
        public int Wickets { get; set; }
        public int Wides { get; set; }
        public int NoBalls { get; set; }
        public decimal EconomyRate => Overs > 0 ? System.Math.Round(RunsConceded / Overs, 2) : 0;
    }

    public class BallByBallDto
    {
        public int Id { get; set; }
        public int InningsId { get; set; }
        public int OverNumber { get; set; }
        public int BallNumber { get; set; }
        public int BatsmanId { get; set; }
        public string BatsmanName { get; set; } = string.Empty;
        public int BowlerId { get; set; }
        public string BowlerName { get; set; } = string.Empty;
        public int RunsScored { get; set; }
        public int Extras { get; set; }
        public string? ExtraType { get; set; } // WIDE, NOBALL, BYE, LEGBYE
        public bool IsWicket { get; set; }
        public string? DismissalType { get; set; }
        public string BallDisplay { get; set; } = "0"; // "0", "1", "4", "6", "W", "Wd", "Nb"
        public string? Commentary { get; set; }
        public DateTime Timestamp { get; set; }
    }

    public class PartnershipDto
    {
        public int InningsId { get; set; }
        public int WicketNumber { get; set; }
        public string Player1Name { get; set; } = string.Empty;
        public int Player1Runs { get; set; }
        public string Player2Name { get; set; } = string.Empty;
        public int Player2Runs { get; set; }
        public int PartnershipRuns { get; set; }
        public int Balls { get; set; }
    }

    public class MatchInningsDto
    {
        public int Id { get; set; }
        public int MatchId { get; set; }
        public int InningsNumber { get; set; }
        public int BattingTeamId { get; set; }
        public string BattingTeamName { get; set; } = string.Empty;
        public string? BattingTeamLogo { get; set; }
        public int BowlingTeamId { get; set; }
        public string BowlingTeamName { get; set; } = string.Empty;
        public string? BowlingTeamLogo { get; set; }
        public int TotalRuns { get; set; }
        public int Wickets { get; set; }
        public decimal Overs { get; set; }
        public int Extras { get; set; }
        public int Byes { get; set; }
        public int LegByes { get; set; }
        public int Wides { get; set; }
        public int NoBalls { get; set; }
        public int PenaltyRuns { get; set; }
        public decimal RunRate => Overs > 0 ? System.Math.Round(TotalRuns / Overs, 2) : 0;
        public bool IsDeclared { get; set; }
        public bool IsCompleted { get; set; }

        public List<BattingPerformanceDto> BattingPerformances { get; set; } = new List<BattingPerformanceDto>();
        public List<BowlingPerformanceDto> BowlingPerformances { get; set; } = new List<BowlingPerformanceDto>();
        public List<BallByBallDto> RecentBalls { get; set; } = new List<BallByBallDto>();
        public List<PartnershipDto> Partnerships { get; set; } = new List<PartnershipDto>();
    }

    public class ScorecardDetailDto
    {
        public MatchDto Match { get; set; } = null!;
        public List<MatchInningsDto> Innings { get; set; } = new List<MatchInningsDto>();
        public LiveMatchStateDto? LiveState { get; set; }
    }

    public class LiveMatchStateDto
    {
        public int MatchId { get; set; }
        public int CurrentInningsNumber { get; set; }
        public int BattingTeamId { get; set; }
        public string BattingTeamName { get; set; } = string.Empty;
        public int BowlingTeamId { get; set; }
        public string BowlingTeamName { get; set; } = string.Empty;
        public int TotalRuns { get; set; }
        public int Wickets { get; set; }
        public decimal Overs { get; set; }
        public decimal CurrentRunRate { get; set; }
        public decimal? RequiredRunRate { get; set; }
        public int? Target { get; set; }
        public int? RunsNeeded { get; set; }
        public int? BallsRemaining { get; set; }

        public BattingPerformanceDto? Striker { get; set; }
        public BattingPerformanceDto? NonStriker { get; set; }
        public BowlingPerformanceDto? CurrentBowler { get; set; }
        public string CurrentPartnershipText { get; set; } = string.Empty;
        public List<BallByBallDto> RecentOverBalls { get; set; } = new List<BallByBallDto>();
        public List<BattingPerformanceDto> InningsBatsmen { get; set; } = new List<BattingPerformanceDto>();
        public List<BowlingPerformanceDto> InningsBowlers { get; set; } = new List<BowlingPerformanceDto>();
        public string StatusSummary { get; set; } = string.Empty;
        public bool IsCompleted { get; set; }
        public bool IsAllOut { get; set; }
        public int MaxWickets { get; set; } = 10;
        public int TotalBattersCount { get; set; } = 11;
        public int? CreatedByUserId { get; set; }
        public string? CreatedByUserName { get; set; }
    }

    public class UpdateLiveScoreDto
    {
        public int MatchId { get; set; }
        public int InningsNumber { get; set; }
        public int RunsScored { get; set; }
        public int Extras { get; set; }
        public string? ExtraType { get; set; } // WIDE, NOBALL, BYE, LEGBYE, PENALTY
        public bool IsWicket { get; set; }
        public string? DismissalType { get; set; } // Bowled, Caught, LBW, Run Out, Stumped, Hit Wicket, Retired
        public int BatsmanId { get; set; }
        public int BowlerId { get; set; }
        public int? DismissedBatsmanId { get; set; }
        public int? FielderId { get; set; }
        public int? NewBatsmanId { get; set; }
        public string? Commentary { get; set; }
        public int? ScorerUserId { get; set; }
    }

    public class StartMatchRequestDto
    {
        public int? MatchId { get; set; }
        public int? TournamentId { get; set; }
        public string MatchType { get; set; } = "T20";
        public int TotalOvers { get; set; } = 20;
        public int? Team1Id { get; set; }
        public int? Team2Id { get; set; }
        public string Venue { get; set; } = "Local Ground";
        public string? City { get; set; } = "Mumbai";
        public DateTime MatchDate { get; set; } = DateTime.UtcNow;
        public int? TossWinnerTeamId { get; set; }
        public string TossDecision { get; set; } = "Batting"; // Batting or Bowling
        public List<int> Team1PlayerIds { get; set; } = new List<int>();
        public List<int> Team2PlayerIds { get; set; } = new List<int>();
        public int? StrikerPlayerId { get; set; }
        public int? NonStrikerPlayerId { get; set; }
        public int? OpeningBowlerPlayerId { get; set; }
        public int? CreatedByUserId { get; set; }
        public string? CreatedByUserName { get; set; }
    }

    public class ChangeBowlerDto
    {
        public int MatchId { get; set; }
        public int InningsNumber { get; set; }
        public int BowlerId { get; set; }
        public int? ScorerUserId { get; set; }
    }

    public class ChangeBatsmanDto
    {
        public int MatchId { get; set; }
        public int InningsNumber { get; set; }
        public int IncomingPlayerId { get; set; }
        public string ReplacingPosition { get; set; } = "Striker"; // "Striker" or "NonStriker"
        public int? ScorerUserId { get; set; }
    }

    public class EndInningsDto
    {
        public int MatchId { get; set; }
        public int InningsNumber { get; set; }
        public int? NextStrikerId { get; set; }
        public int? NextNonStrikerId { get; set; }
        public int? NextOpeningBowlerId { get; set; }
        public int? ScorerUserId { get; set; }
    }

    public class CompleteMatchDto
    {
        public int MatchId { get; set; }
        public int? WinnerTeamId { get; set; }
        public string? ResultSummary { get; set; }
        public int? PlayerOfMatchId { get; set; }
        public int? ScorerUserId { get; set; }
    }

    public class MatchAwardWinnerDto
    {
        public int PlayerId { get; set; }
        public string PlayerName { get; set; } = string.Empty;
        public string? PlayerImage { get; set; }
        public int TeamId { get; set; }
        public string TeamName { get; set; } = string.Empty;
        public string TeamShortName { get; set; } = string.Empty;
        public string AwardName { get; set; } = string.Empty;
        public string AwardDescription { get; set; } = string.Empty;
        public string PrimaryStat { get; set; } = string.Empty;
        public string SecondaryStat { get; set; } = string.Empty;
        public decimal Points { get; set; }
        public Dictionary<string, string> MetricBreakdown { get; set; } = new Dictionary<string, string>();
    }

    public class PlayerImpactRankingDto
    {
        public int Rank { get; set; }
        public int PlayerId { get; set; }
        public string PlayerName { get; set; } = string.Empty;
        public string? PlayerImage { get; set; }
        public int TeamId { get; set; }
        public string TeamName { get; set; } = string.Empty;
        public string TeamShortName { get; set; } = string.Empty;
        public string BattingSummary { get; set; } = "-";
        public string BowlingSummary { get; set; } = "-";
        public string FieldingSummary { get; set; } = "-";
        public decimal BattingPoints { get; set; }
        public decimal BowlingPoints { get; set; }
        public decimal FieldingPoints { get; set; }
        public decimal TotalPoints { get; set; }
    }

    public class PartnershipReportDto
    {
        public int InningsNumber { get; set; }
        public string BattingTeamName { get; set; } = string.Empty;
        public int WicketNumber { get; set; }
        public string Player1Name { get; set; } = string.Empty;
        public int Player1Runs { get; set; }
        public string Player2Name { get; set; } = string.Empty;
        public int Player2Runs { get; set; }
        public int PartnershipRuns { get; set; }
        public int Balls { get; set; }
        public decimal RunRate => Balls > 0 ? System.Math.Round((decimal)PartnershipRuns / Balls * 6m, 2) : 0;
    }

    public class InningsSummaryReportDto
    {
        public int InningsNumber { get; set; }
        public int BattingTeamId { get; set; }
        public string BattingTeamName { get; set; } = string.Empty;
        public string BattingTeamShortName { get; set; } = string.Empty;
        public string? BattingTeamLogo { get; set; }
        public int BowlingTeamId { get; set; }
        public string BowlingTeamName { get; set; } = string.Empty;
        public string BowlingTeamShortName { get; set; } = string.Empty;
        public string? BowlingTeamLogo { get; set; }
        public int TotalRuns { get; set; }
        public int Wickets { get; set; }
        public decimal Overs { get; set; }
        public string FormattedOvers { get; set; } = "0.0";
        public decimal RunRate { get; set; }
        public int Fours { get; set; }
        public int Sixes { get; set; }
        public int Extras { get; set; }
        public int Byes { get; set; }
        public int LegByes { get; set; }
        public int Wides { get; set; }
        public int NoBalls { get; set; }
        public int PenaltyRuns { get; set; }
        public string TopBatsmanName { get; set; } = string.Empty;
        public string TopBatsmanScore { get; set; } = string.Empty;
        public string TopBowlerName { get; set; } = string.Empty;
        public string TopBowlerFigures { get; set; } = string.Empty;
        public List<BattingPerformanceDto> BattingPerformances { get; set; } = new List<BattingPerformanceDto>();
        public List<BowlingPerformanceDto> BowlingPerformances { get; set; } = new List<BowlingPerformanceDto>();
    }

    public class MatchReportDto
    {
        public int MatchId { get; set; }
        public string MatchTitle { get; set; } = string.Empty;
        public string MatchType { get; set; } = "T20";
        public string? MatchNumber { get; set; }
        public string? TournamentName { get; set; }
        public string Venue { get; set; } = string.Empty;
        public string? City { get; set; }
        public DateTime MatchDate { get; set; }
        public string Status { get; set; } = "Completed";
        public bool IsLocked { get; set; }

        // Team 1 Info & Score
        public int Team1Id { get; set; }
        public string Team1Name { get; set; } = string.Empty;
        public string Team1ShortName { get; set; } = string.Empty;
        public string? Team1Logo { get; set; }
        public string Team1ScoreSummary { get; set; } = string.Empty;
        public int Team1Runs { get; set; }
        public int Team1Wickets { get; set; }
        public string Team1Overs { get; set; } = "0.0";

        // Team 2 Info & Score
        public int Team2Id { get; set; }
        public string Team2Name { get; set; } = string.Empty;
        public string Team2ShortName { get; set; } = string.Empty;
        public string? Team2Logo { get; set; }
        public string Team2ScoreSummary { get; set; } = string.Empty;
        public int Team2Runs { get; set; }
        public int Team2Wickets { get; set; }
        public string Team2Overs { get; set; } = "0.0";

        // Toss & Winner Details
        public int? TossWinnerId { get; set; }
        public string? TossWinnerName { get; set; }
        public string? TossDecision { get; set; }
        public string? TossSummary { get; set; }
        public int? WinnerTeamId { get; set; }
        public string? WinnerTeamName { get; set; }
        public string? WinnerTeamShortName { get; set; }
        public string? ResultSummary { get; set; }

        // Core Awards
        public MatchAwardWinnerDto? PlayerOfTheMatch { get; set; }
        public MatchAwardWinnerDto? BestBatsman { get; set; }
        public MatchAwardWinnerDto? BestBowler { get; set; }
        public MatchAwardWinnerDto? BestFielder { get; set; }
        public MatchAwardWinnerDto? SuperStriker { get; set; }
        public MatchAwardWinnerDto? MaximumSixes { get; set; }

        // Innings & Partnerships
        public List<InningsSummaryReportDto> InningsSummaries { get; set; } = new List<InningsSummaryReportDto>();
        public List<PartnershipReportDto> TopPartnerships { get; set; } = new List<PartnershipReportDto>();

        // Comprehensive Player Impact Table
        public List<PlayerImpactRankingDto> PlayerImpactRankings { get; set; } = new List<PlayerImpactRankingDto>();
    }
}
