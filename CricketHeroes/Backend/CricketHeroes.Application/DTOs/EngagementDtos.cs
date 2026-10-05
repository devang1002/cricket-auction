using System;
using System.Collections.Generic;

namespace CricketHeroes.Application.DTOs
{
    public class PlayerAchievementDto
    {
        public int Id { get; set; }
        public int PlayerId { get; set; }
        public string PlayerName { get; set; } = string.Empty;
        public string Title { get; set; } = string.Empty;
        public string? Description { get; set; }
        public DateTime? AchievementDate { get; set; }
        public string? Tournament { get; set; }
        public string? Image { get; set; }
        public string? Category { get; set; }
    }

    public class CreateAchievementDto
    {
        public int PlayerId { get; set; }
        public string Title { get; set; } = string.Empty;
        public string? Description { get; set; }
        public DateTime? AchievementDate { get; set; }
        public string? Tournament { get; set; }
        public string? Image { get; set; }
        public string? Category { get; set; } = "Milestone";
    }

    public class CricketRecordDto
    {
        public int Id { get; set; }
        public string Category { get; set; } = "Batting";
        public string Title { get; set; } = string.Empty;
        public string Format { get; set; } = "ALL";
        public string RecordHolder { get; set; } = string.Empty;
        public string RecordValue { get; set; } = string.Empty;
        public int? PlayerId { get; set; }
        public string? PlayerName { get; set; }
        public int? TeamId { get; set; }
        public string? TeamName { get; set; }
        public string? Description { get; set; }
        public DateTime? AchievedDate { get; set; }
    }

    public class CreateRecordDto
    {
        public string Category { get; set; } = "Batting";
        public string Title { get; set; } = string.Empty;
        public string Format { get; set; } = "ALL";
        public string RecordHolder { get; set; } = string.Empty;
        public string RecordValue { get; set; } = string.Empty;
        public int? PlayerId { get; set; }
        public int? TeamId { get; set; }
        public string? Description { get; set; }
        public DateTime? AchievedDate { get; set; }
    }

    public class NewsDto
    {
        public int Id { get; set; }
        public string Title { get; set; } = string.Empty;
        public string Slug { get; set; } = string.Empty;
        public string? Summary { get; set; }
        public string Content { get; set; } = string.Empty;
        public string? FeaturedImage { get; set; }
        public string Category { get; set; } = "General";
        public string Author { get; set; } = "Cricket Heroes Editorial";
        public DateTime PublishedDate { get; set; }
        public string Status { get; set; } = "Published";
        public int ViewsCount { get; set; }
        public bool IsActive { get; set; }
    }

    public class CreateNewsDto
    {
        public string Title { get; set; } = string.Empty;
        public string? Slug { get; set; }
        public string? Summary { get; set; }
        public string Content { get; set; } = string.Empty;
        public string? FeaturedImage { get; set; }
        public string Category { get; set; } = "General";
        public string Author { get; set; } = "Cricket Heroes Editorial";
        public string Status { get; set; } = "Published";
        public bool IsActive { get; set; } = true;
    }

    public class UpdateNewsDto : CreateNewsDto
    {
        public int Id { get; set; }
    }

    public class FavoritePlayerDto
    {
        public int Id { get; set; }
        public int PlayerId { get; set; }
        public PlayerDto Player { get; set; } = null!;
        public DateTime AddedAt { get; set; }
    }

    public class NotificationDto
    {
        public int Id { get; set; }
        public int? UserId { get; set; }
        public string Title { get; set; } = string.Empty;
        public string Message { get; set; } = string.Empty;
        public string Type { get; set; } = "General";
        public string? TargetUrl { get; set; }
        public bool IsRead { get; set; }
        public DateTime CreatedAt { get; set; }
    }

    public class AppSettingDto
    {
        public int Id { get; set; }
        public string SettingKey { get; set; } = string.Empty;
        public string SettingValue { get; set; } = string.Empty;
        public string? Description { get; set; }
        public string GroupName { get; set; } = "General";
    }

    public class AuditLogDto
    {
        public int Id { get; set; }
        public int? UserId { get; set; }
        public string? UserName { get; set; }
        public string Action { get; set; } = string.Empty;
        public string Module { get; set; } = string.Empty;
        public string? RecordId { get; set; }
        public string? OldValue { get; set; }
        public string? NewValue { get; set; }
        public string? IPAddress { get; set; }
        public DateTime CreatedAt { get; set; }
    }

    public class ChartDataPointDto
    {
        public string Label { get; set; } = string.Empty;
        public decimal Value1 { get; set; }
        public decimal? Value2 { get; set; }
        public string? Category { get; set; }
    }

    public class DashboardSummaryDto
    {
        public int TotalPlayers { get; set; }
        public int TotalTeams { get; set; }
        public int TotalMatches { get; set; }
        public int TotalTournaments { get; set; }
        public int ActiveUsers { get; set; }

        public List<PlayerDto> TopRunScorers { get; set; } = new List<PlayerDto>();
        public List<PlayerDto> TopWicketTakers { get; set; } = new List<PlayerDto>();
        public List<PlayerDto> PopularHeroes { get; set; } = new List<PlayerDto>();
        public List<PlayerDto> TrendingPlayers { get; set; } = new List<PlayerDto>();
        public List<MatchDto> LiveMatches { get; set; } = new List<MatchDto>();
        public List<MatchDto> RecentMatches { get; set; } = new List<MatchDto>();
        public List<MatchDto> UpcomingMatches { get; set; } = new List<MatchDto>();
        public List<NewsDto> LatestNews { get; set; } = new List<NewsDto>();
        public List<ChartDataPointDto> RunsComparisonChart { get; set; } = new List<ChartDataPointDto>();
        public List<ChartDataPointDto> WicketsComparisonChart { get; set; } = new List<ChartDataPointDto>();
    }

    public class GlobalSearchResultDto
    {
        public List<PlayerDto> Players { get; set; } = new List<PlayerDto>();
        public List<TeamDto> Teams { get; set; } = new List<TeamDto>();
        public List<TournamentDto> Tournaments { get; set; } = new List<TournamentDto>();
        public List<MatchDto> Matches { get; set; } = new List<MatchDto>();
        public List<NewsDto> News { get; set; } = new List<NewsDto>();
    }
}
