using Microsoft.EntityFrameworkCore;
using CricketHeroes.Domain.Entities;

namespace CricketHeroes.Infrastructure.Data
{
    public class CricketHeroesDbContext : DbContext
    {
        public CricketHeroesDbContext(DbContextOptions<CricketHeroesDbContext> options) : base(options)
        {
        }

        public DbSet<User> Users => Set<User>();
        public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();
        public DbSet<Country> Countries => Set<Country>();
        public DbSet<Team> Teams => Set<Team>();
        public DbSet<Tournament> Tournaments => Set<Tournament>();
        public DbSet<TournamentTeam> TournamentTeams => Set<TournamentTeam>();
        public DbSet<Player> Players => Set<Player>();
        public DbSet<PlayerTeam> PlayerTeams => Set<PlayerTeam>();
        public DbSet<PlayerCareerStat> PlayerCareerStats => Set<PlayerCareerStat>();
        public DbSet<Match> Matches => Set<Match>();
        public DbSet<MatchInnings> MatchInnings => Set<MatchInnings>();
        public DbSet<BattingPerformance> BattingPerformances => Set<BattingPerformance>();
        public DbSet<BowlingPerformance> BowlingPerformances => Set<BowlingPerformance>();
        public DbSet<FieldingPerformance> FieldingPerformances => Set<FieldingPerformance>();
        public DbSet<BallByBall> BallByBalls => Set<BallByBall>();
        public DbSet<Partnership> Partnerships => Set<Partnership>();
        public DbSet<HeroScore> HeroScores => Set<HeroScore>();
        public DbSet<HeroScoreConfig> HeroScoreConfigs => Set<HeroScoreConfig>();
        public DbSet<PlayerRanking> PlayerRankings => Set<PlayerRanking>();
        public DbSet<PlayerAchievement> PlayerAchievements => Set<PlayerAchievement>();
        public DbSet<CricketRecord> CricketRecords => Set<CricketRecord>();
        public DbSet<News> News => Set<News>();
        public DbSet<FavoritePlayer> FavoritePlayers => Set<FavoritePlayer>();
        public DbSet<FollowedPlayer> FollowedPlayers => Set<FollowedPlayer>();
        public DbSet<Notification> Notifications => Set<Notification>();
        public DbSet<AppSetting> AppSettings => Set<AppSetting>();
        public DbSet<AuditLog> AuditLogs => Set<AuditLog>();

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            // Configure decimal precisions
            foreach (var property in modelBuilder.Model.GetEntityTypes()
                .SelectMany(t => t.GetProperties())
                .Where(p => p.ClrType == typeof(decimal) || p.ClrType == typeof(decimal?)))
            {
                property.SetPrecision(18);
                property.SetScale(2);
            }

            // Users
            modelBuilder.Entity<User>(entity =>
            {
                entity.HasIndex(u => u.Email).IsUnique();
            });

            // RefreshTokens
            modelBuilder.Entity<RefreshToken>(entity =>
            {
                entity.HasOne(r => r.User)
                      .WithMany(u => u.RefreshTokens)
                      .HasForeignKey(r => r.UserId)
                      .OnDelete(DeleteBehavior.Cascade);
            });

            // Players
            modelBuilder.Entity<Player>(entity =>
            {
                entity.HasOne(p => p.Country)
                      .WithMany(c => c.Players)
                      .HasForeignKey(p => p.CountryId)
                      .OnDelete(DeleteBehavior.SetNull);

                entity.HasOne(p => p.CurrentTeam)
                      .WithMany()
                      .HasForeignKey(p => p.CurrentTeamId)
                      .OnDelete(DeleteBehavior.SetNull);
            });

            // PlayerCareerStats
            modelBuilder.Entity<PlayerCareerStat>(entity =>
            {
                entity.HasIndex(s => new { s.PlayerId, s.Format }).IsUnique();
                entity.HasOne(s => s.Player)
                      .WithMany(p => p.CareerStats)
                      .HasForeignKey(s => s.PlayerId)
                      .OnDelete(DeleteBehavior.Cascade);
            });

            // PlayerTeams
            modelBuilder.Entity<PlayerTeam>(entity =>
            {
                entity.HasOne(pt => pt.Player)
                      .WithMany(p => p.PlayerTeams)
                      .HasForeignKey(pt => pt.PlayerId)
                      .OnDelete(DeleteBehavior.Cascade);

                entity.HasOne(pt => pt.Team)
                      .WithMany(t => t.PlayerTeams)
                      .HasForeignKey(pt => pt.TeamId)
                      .OnDelete(DeleteBehavior.Cascade);
            });

            // TournamentTeams
            modelBuilder.Entity<TournamentTeam>(entity =>
            {
                entity.HasOne(tt => tt.Tournament)
                      .WithMany(t => t.TournamentTeams)
                      .HasForeignKey(tt => tt.TournamentId)
                      .OnDelete(DeleteBehavior.Cascade);

                entity.HasOne(tt => tt.Team)
                      .WithMany(t => t.TournamentTeams)
                      .HasForeignKey(tt => tt.TeamId)
                      .OnDelete(DeleteBehavior.Cascade);
            });

            // Matches
            modelBuilder.Entity<Match>(entity =>
            {
                entity.HasOne(m => m.Tournament)
                      .WithMany(t => t.Matches)
                      .HasForeignKey(m => m.TournamentId)
                      .OnDelete(DeleteBehavior.SetNull);

                entity.HasOne(m => m.Team1)
                      .WithMany(t => t.MatchesAsTeam1)
                      .HasForeignKey(m => m.Team1Id)
                      .OnDelete(DeleteBehavior.Restrict);

                entity.HasOne(m => m.Team2)
                      .WithMany(t => t.MatchesAsTeam2)
                      .HasForeignKey(m => m.Team2Id)
                      .OnDelete(DeleteBehavior.Restrict);

                entity.HasOne(m => m.WinnerTeam)
                      .WithMany()
                      .HasForeignKey(m => m.WinnerTeamId)
                      .OnDelete(DeleteBehavior.Restrict);

                entity.HasOne(m => m.PlayerOfMatch)
                      .WithMany()
                      .HasForeignKey(m => m.PlayerOfMatchId)
                      .OnDelete(DeleteBehavior.SetNull);
            });

            // MatchInnings
            modelBuilder.Entity<MatchInnings>(entity =>
            {
                entity.HasOne(i => i.Match)
                      .WithMany(m => m.Innings)
                      .HasForeignKey(i => i.MatchId)
                      .OnDelete(DeleteBehavior.Cascade);

                entity.HasOne(i => i.BattingTeam)
                      .WithMany()
                      .HasForeignKey(i => i.BattingTeamId)
                      .OnDelete(DeleteBehavior.Restrict);

                entity.HasOne(i => i.BowlingTeam)
                      .WithMany()
                      .HasForeignKey(i => i.BowlingTeamId)
                      .OnDelete(DeleteBehavior.Restrict);
            });

            // BattingPerformances
            modelBuilder.Entity<BattingPerformance>(entity =>
            {
                entity.HasOne(b => b.Innings)
                      .WithMany(i => i.BattingPerformances)
                      .HasForeignKey(b => b.InningsId)
                      .OnDelete(DeleteBehavior.Cascade);

                entity.HasOne(b => b.Match)
                      .WithMany()
                      .HasForeignKey(b => b.MatchId)
                      .OnDelete(DeleteBehavior.Restrict);

                entity.HasOne(b => b.Player)
                      .WithMany(p => p.BattingPerformances)
                      .HasForeignKey(b => b.PlayerId)
                      .OnDelete(DeleteBehavior.Restrict);

                entity.HasOne(b => b.Bowler)
                      .WithMany()
                      .HasForeignKey(b => b.BowlerId)
                      .OnDelete(DeleteBehavior.Restrict);

                entity.HasOne(b => b.Fielder)
                      .WithMany()
                      .HasForeignKey(b => b.FielderId)
                      .OnDelete(DeleteBehavior.Restrict);
            });

            // BowlingPerformances
            modelBuilder.Entity<BowlingPerformance>(entity =>
            {
                entity.HasOne(b => b.Innings)
                      .WithMany(i => i.BowlingPerformances)
                      .HasForeignKey(b => b.InningsId)
                      .OnDelete(DeleteBehavior.Cascade);

                entity.HasOne(b => b.Match)
                      .WithMany()
                      .HasForeignKey(b => b.MatchId)
                      .OnDelete(DeleteBehavior.Restrict);

                entity.HasOne(b => b.Player)
                      .WithMany(p => p.BowlingPerformances)
                      .HasForeignKey(b => b.PlayerId)
                      .OnDelete(DeleteBehavior.Restrict);
            });

            // FieldingPerformances
            modelBuilder.Entity<FieldingPerformance>(entity =>
            {
                entity.HasOne(f => f.Match)
                      .WithMany()
                      .HasForeignKey(f => f.MatchId)
                      .OnDelete(DeleteBehavior.Cascade);

                entity.HasOne(f => f.Player)
                      .WithMany(p => p.FieldingPerformances)
                      .HasForeignKey(f => f.PlayerId)
                      .OnDelete(DeleteBehavior.Restrict);
            });

            // BallByBall
            modelBuilder.Entity<BallByBall>(entity =>
            {
                entity.HasOne(b => b.Innings)
                      .WithMany(i => i.BallByBalls)
                      .HasForeignKey(b => b.InningsId)
                      .OnDelete(DeleteBehavior.Cascade);

                entity.HasOne(b => b.Match)
                      .WithMany()
                      .HasForeignKey(b => b.MatchId)
                      .OnDelete(DeleteBehavior.Restrict);

                entity.HasOne(b => b.Batsman)
                      .WithMany()
                      .HasForeignKey(b => b.BatsmanId)
                      .OnDelete(DeleteBehavior.Restrict);

                entity.HasOne(b => b.Bowler)
                      .WithMany()
                      .HasForeignKey(b => b.BowlerId)
                      .OnDelete(DeleteBehavior.Restrict);

                entity.HasOne(b => b.NonStriker)
                      .WithMany()
                      .HasForeignKey(b => b.NonStrikerId)
                      .OnDelete(DeleteBehavior.Restrict);

                entity.HasOne(b => b.OutPlayer)
                      .WithMany()
                      .HasForeignKey(b => b.OutPlayerId)
                      .OnDelete(DeleteBehavior.Restrict);
            });

            // Partnerships
            modelBuilder.Entity<Partnership>(entity =>
            {
                entity.HasOne(p => p.Innings)
                      .WithMany(i => i.Partnerships)
                      .HasForeignKey(p => p.InningsId)
                      .OnDelete(DeleteBehavior.Cascade);

                entity.HasOne(p => p.Match)
                      .WithMany()
                      .HasForeignKey(p => p.MatchId)
                      .OnDelete(DeleteBehavior.Restrict);

                entity.HasOne(p => p.Batsman1)
                      .WithMany()
                      .HasForeignKey(p => p.Batsman1Id)
                      .OnDelete(DeleteBehavior.Restrict);

                entity.HasOne(p => p.Batsman2)
                      .WithMany()
                      .HasForeignKey(p => p.Batsman2Id)
                      .OnDelete(DeleteBehavior.Restrict);
            });

            // HeroScore
            modelBuilder.Entity<HeroScore>(entity =>
            {
                entity.HasOne(h => h.Player)
                      .WithOne(p => p.HeroScore)
                      .HasForeignKey<HeroScore>(h => h.PlayerId)
                      .OnDelete(DeleteBehavior.Cascade);
            });

            // PlayerRankings
            modelBuilder.Entity<PlayerRanking>(entity =>
            {
                entity.HasOne(r => r.Player)
                      .WithMany(p => p.Rankings)
                      .HasForeignKey(r => r.PlayerId)
                      .OnDelete(DeleteBehavior.Cascade);
            });

            // PlayerAchievements
            modelBuilder.Entity<PlayerAchievement>(entity =>
            {
                entity.HasOne(a => a.Player)
                      .WithMany(p => p.Achievements)
                      .HasForeignKey(a => a.PlayerId)
                      .OnDelete(DeleteBehavior.Cascade);
            });

            // CricketRecords
            modelBuilder.Entity<CricketRecord>(entity =>
            {
                entity.HasOne(r => r.Player)
                      .WithMany()
                      .HasForeignKey(r => r.PlayerId)
                      .OnDelete(DeleteBehavior.SetNull);

                entity.HasOne(r => r.Team)
                      .WithMany(t => t.TeamRecords)
                      .HasForeignKey(r => r.TeamId)
                      .OnDelete(DeleteBehavior.SetNull);
            });

            // FavoritePlayer
            modelBuilder.Entity<FavoritePlayer>(entity =>
            {
                entity.HasIndex(f => new { f.UserId, f.PlayerId }).IsUnique();
                entity.HasOne(f => f.User)
                      .WithMany(u => u.FavoritePlayers)
                      .HasForeignKey(f => f.UserId)
                      .OnDelete(DeleteBehavior.Cascade);

                entity.HasOne(f => f.Player)
                      .WithMany()
                      .HasForeignKey(f => f.PlayerId)
                      .OnDelete(DeleteBehavior.Cascade);
            });

            // FollowedPlayer
            modelBuilder.Entity<FollowedPlayer>(entity =>
            {
                entity.HasIndex(f => new { f.UserId, f.PlayerId }).IsUnique();
                entity.HasOne(f => f.User)
                      .WithMany(u => u.FollowedPlayers)
                      .HasForeignKey(f => f.UserId)
                      .OnDelete(DeleteBehavior.Cascade);

                entity.HasOne(f => f.Player)
                      .WithMany(p => p.Followers)
                      .HasForeignKey(f => f.PlayerId)
                      .OnDelete(DeleteBehavior.Cascade);
            });

            // Notifications
            modelBuilder.Entity<Notification>(entity =>
            {
                entity.HasOne(n => n.User)
                      .WithMany(u => u.Notifications)
                      .HasForeignKey(n => n.UserId)
                      .OnDelete(DeleteBehavior.Cascade);
            });

            // AuditLogs
            modelBuilder.Entity<AuditLog>(entity =>
            {
                entity.HasOne(a => a.User)
                      .WithMany(u => u.AuditLogs)
                      .HasForeignKey(a => a.UserId)
                      .OnDelete(DeleteBehavior.SetNull);
            });
        }
    }
}
