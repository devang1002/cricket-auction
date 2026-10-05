using System;
using CricketHeroes.Domain.Common;

namespace CricketHeroes.Domain.Entities
{
    public class PlayerAchievement : BaseEntity
    {
        public int PlayerId { get; set; }
        public string Title { get; set; } = string.Empty;
        public string? Description { get; set; }
        public DateTime? AchievementDate { get; set; }
        public string? Tournament { get; set; }
        public string? Image { get; set; }
        public string? Category { get; set; } // Milestone, Trophy, Award, Record

        public virtual Player Player { get; set; } = null!;
    }

    public class CricketRecord : BaseEntity
    {
        public string Category { get; set; } = string.Empty; // Batting, Bowling, Team, Match
        public string Title { get; set; } = string.Empty;
        public string Format { get; set; } = "ALL"; // TEST, ODI, T20, ALL
        public string RecordHolder { get; set; } = string.Empty;
        public string RecordValue { get; set; } = string.Empty;
        public int? PlayerId { get; set; }
        public int? TeamId { get; set; }
        public string? Description { get; set; }
        public DateTime? AchievedDate { get; set; }

        public virtual Player? Player { get; set; }
        public virtual Team? Team { get; set; }
    }

    public class News : BaseEntity
    {
        public string Title { get; set; } = string.Empty;
        public string Slug { get; set; } = string.Empty;
        public string? Summary { get; set; }
        public string Content { get; set; } = string.Empty;
        public string? FeaturedImage { get; set; }
        public string Category { get; set; } = "General"; // International, IPL, ODI, Test, T20, Player, Team, Tournament
        public string Author { get; set; } = "Cricket Heroes Editorial";
        public DateTime PublishedDate { get; set; } = DateTime.UtcNow;
        public string Status { get; set; } = "Published"; // Draft, Published, Archived
        public int ViewsCount { get; set; } = 0;
        public bool IsActive { get; set; } = true;
    }

    public class FavoritePlayer
    {
        public int Id { get; set; }
        public int UserId { get; set; }
        public int PlayerId { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        public virtual User User { get; set; } = null!;
        public virtual Player Player { get; set; } = null!;
    }

    public class FollowedPlayer
    {
        public int Id { get; set; }
        public int UserId { get; set; }
        public int PlayerId { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        public virtual User User { get; set; } = null!;
        public virtual Player Player { get; set; } = null!;
    }

    public class Notification
    {
        public int Id { get; set; }
        public int? UserId { get; set; } // Null for broadcast
        public string Title { get; set; } = string.Empty;
        public string Message { get; set; } = string.Empty;
        public string Type { get; set; } = "General"; // Match, Achievement, News, System
        public string? TargetUrl { get; set; }
        public bool IsRead { get; set; } = false;
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        public virtual User? User { get; set; }
    }

    public class AppSetting
    {
        public int Id { get; set; }
        public string SettingKey { get; set; } = string.Empty;
        public string SettingValue { get; set; } = string.Empty;
        public string? Description { get; set; }
        public string GroupName { get; set; } = "General";
        public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
    }

    public class AuditLog
    {
        public int Id { get; set; }
        public int? UserId { get; set; }
        public string Action { get; set; } = string.Empty; // Create, Update, Delete, Login, StatusChange
        public string Module { get; set; } = string.Empty; // Players, Teams, Matches, Auth, etc.
        public string? RecordId { get; set; }
        public string? OldValue { get; set; }
        public string? NewValue { get; set; }
        public string? IPAddress { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        public virtual User? User { get; set; }
    }
}
