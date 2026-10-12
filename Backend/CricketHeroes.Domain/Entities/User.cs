using System;
using System.Collections.Generic;
using CricketHeroes.Domain.Common;

namespace CricketHeroes.Domain.Entities
{
    public class User : BaseEntity
    {
        public string Name { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string? Phone { get; set; }
        public string PasswordHash { get; set; } = string.Empty;
        public string Role { get; set; } = "User"; // SuperAdmin, Admin, ContentManager, User
        public string? ProfileImage { get; set; }
        public bool IsActive { get; set; } = true;

        public virtual ICollection<RefreshToken> RefreshTokens { get; set; } = new List<RefreshToken>();
        public virtual ICollection<FavoritePlayer> FavoritePlayers { get; set; } = new List<FavoritePlayer>();
        public virtual ICollection<FollowedPlayer> FollowedPlayers { get; set; } = new List<FollowedPlayer>();
        public virtual ICollection<Notification> Notifications { get; set; } = new List<Notification>();
        public virtual ICollection<AuditLog> AuditLogs { get; set; } = new List<AuditLog>();
    }

    public class RefreshToken
    {
        public int Id { get; set; }
        public int UserId { get; set; }
        public string Token { get; set; } = string.Empty;
        public DateTime ExpiresAt { get; set; }
        public bool IsRevoked { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        public virtual User User { get; set; } = null!;
    }
}
