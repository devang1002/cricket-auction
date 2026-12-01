using System;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using MongoDB.EntityFrameworkCore.Extensions;
using CricketHeroes.Domain.Entities;
using CricketHeroes.Domain.Common;

namespace CricketHeroes.Infrastructure.Data
{
    public class CricketHeroesDbContext : DbContext
    {
        public CricketHeroesDbContext(DbContextOptions<CricketHeroesDbContext> options) : base(options)
        {
            Database.AutoTransactionBehavior = AutoTransactionBehavior.Never;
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

            // Map MongoDB Collections in CricketEcosystemDb
            modelBuilder.Entity<User>().ToCollection("Heroes_Users");
            modelBuilder.Entity<RefreshToken>().ToCollection("Heroes_RefreshTokens");
            modelBuilder.Entity<Country>().ToCollection("Heroes_Countries");
            modelBuilder.Entity<Team>().ToCollection("Heroes_Teams");
            modelBuilder.Entity<Tournament>().ToCollection("Heroes_Tournaments");
            modelBuilder.Entity<TournamentTeam>().ToCollection("Heroes_TournamentTeams");
            
            var battingConverter = new Microsoft.EntityFrameworkCore.Storage.ValueConversion.ValueConverter<string?, int>(
                v => StringToBattingStyle(v),
                v => BattingStyleToString(v)
            );

            var bowlingConverter = new Microsoft.EntityFrameworkCore.Storage.ValueConversion.ValueConverter<string?, int>(
                v => StringToBowlingStyle(v),
                v => BowlingStyleToString(v)
            );

            modelBuilder.Entity<Player>(entity =>
            {
                entity.ToCollection("Auction_Players");
                entity.Property(e => e.BattingStyle).HasConversion(battingConverter);
                entity.Property(e => e.BowlingStyle).HasConversion(bowlingConverter);
            });

            modelBuilder.Entity<PlayerTeam>().ToCollection("Heroes_PlayerTeams");
            modelBuilder.Entity<PlayerCareerStat>().ToCollection("Heroes_PlayerCareerStats");
            modelBuilder.Entity<Match>().ToCollection("Heroes_Matches");
            modelBuilder.Entity<MatchInnings>().ToCollection("Heroes_MatchInnings");
            modelBuilder.Entity<BattingPerformance>().ToCollection("Heroes_BattingPerformances");
            modelBuilder.Entity<BowlingPerformance>().ToCollection("Heroes_BowlingPerformances");
            modelBuilder.Entity<FieldingPerformance>().ToCollection("Heroes_FieldingPerformances");
            modelBuilder.Entity<BallByBall>().ToCollection("Heroes_BallByBalls");
            modelBuilder.Entity<Partnership>().ToCollection("Heroes_Partnerships");
            modelBuilder.Entity<HeroScore>().ToCollection("Heroes_HeroScores");
            modelBuilder.Entity<HeroScoreConfig>().ToCollection("Heroes_HeroScoreConfigs");
            modelBuilder.Entity<PlayerRanking>().ToCollection("Heroes_PlayerRankings");
            modelBuilder.Entity<PlayerAchievement>().ToCollection("Heroes_PlayerAchievements");
            modelBuilder.Entity<CricketRecord>().ToCollection("Heroes_CricketRecords");
            modelBuilder.Entity<News>().ToCollection("Heroes_News");
            modelBuilder.Entity<FavoritePlayer>().ToCollection("Heroes_FavoritePlayers");
            modelBuilder.Entity<FollowedPlayer>().ToCollection("Heroes_FollowedPlayers");
            modelBuilder.Entity<Notification>().ToCollection("Heroes_Notifications");
            modelBuilder.Entity<AppSetting>().ToCollection("Heroes_AppSettings");
            modelBuilder.Entity<AuditLog>().ToCollection("Heroes_AuditLogs");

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
                entity.HasIndex(m => m.Status);
                entity.HasIndex(m => m.TournamentId);
                entity.HasIndex(m => m.MatchDate);
                entity.HasIndex(m => new { m.Status, m.TournamentId });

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
                entity.HasIndex(i => i.MatchId);
                entity.HasIndex(i => new { i.MatchId, i.InningsNumber });

                entity.Property(i => i.TotalRuns).HasDefaultValue(0);
                entity.Property(i => i.Wickets).HasDefaultValue(0);
                entity.Property(i => i.Overs).HasDefaultValue(0m);
                entity.Property(i => i.Extras).HasDefaultValue(0);
                entity.Property(i => i.Byes).HasDefaultValue(0);
                entity.Property(i => i.LegByes).HasDefaultValue(0);
                entity.Property(i => i.Wides).HasDefaultValue(0);
                entity.Property(i => i.NoBalls).HasDefaultValue(0);
                entity.Property(i => i.PenaltyRuns).HasDefaultValue(0);
                entity.Property(i => i.IsDeclared).HasDefaultValue(false);
                entity.Property(i => i.IsCompleted).HasDefaultValue(false);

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
                entity.Ignore(b => b.Balls);
                entity.Ignore(b => b.Dismissal);
                entity.HasIndex(b => b.InningsId);
                entity.HasIndex(b => b.MatchId);
                entity.HasIndex(b => b.PlayerId);

                entity.HasOne(b => b.Innings)
                      .WithMany(i => i.BattingPerformances)
                      .HasForeignKey(b => b.InningsId)
                      .OnDelete(DeleteBehavior.Cascade);

                entity.HasOne(b => b.Match)
                      .WithMany(m => m.BattingPerformances)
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
                entity.Ignore(b => b.Economy);
                entity.HasIndex(b => b.InningsId);
                entity.HasIndex(b => b.MatchId);
                entity.HasIndex(b => b.PlayerId);

                entity.HasOne(b => b.Innings)
                      .WithMany(i => i.BowlingPerformances)
                      .HasForeignKey(b => b.InningsId)
                      .OnDelete(DeleteBehavior.Cascade);

                entity.HasOne(b => b.Match)
                      .WithMany(m => m.BowlingPerformances)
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
                entity.HasIndex(f => f.MatchId);
                entity.HasIndex(f => f.PlayerId);

                entity.HasOne(f => f.Match)
                      .WithMany(m => m.FieldingPerformances)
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
                entity.HasIndex(b => b.InningsId);
                entity.HasIndex(b => b.MatchId);

                entity.HasOne(b => b.Innings)
                      .WithMany(i => i.BallByBalls)
                      .HasForeignKey(b => b.InningsId)
                      .OnDelete(DeleteBehavior.Cascade);

                entity.HasOne(b => b.Match)
                      .WithMany(m => m.BallByBalls)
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
                entity.HasIndex(p => p.InningsId);
                entity.HasIndex(p => p.MatchId);

                entity.HasOne(p => p.Innings)
                      .WithMany(i => i.Partnerships)
                      .HasForeignKey(p => p.InningsId)
                      .OnDelete(DeleteBehavior.Cascade);

                entity.HasOne(p => p.Match)
                      .WithMany(m => m.Partnerships)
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

            // Auto-generate temporary IDs in memory for MongoDB ChangeTracker
            foreach (var entityType in modelBuilder.Model.GetEntityTypes())
            {
                var idProp = entityType.FindProperty("Id");
                if (idProp != null && idProp.ClrType == typeof(int))
                {
                    idProp.SetValueGeneratorFactory((_, _) => new IntIdValueGenerator());
                }
            }
        }

        public class IntIdValueGenerator : Microsoft.EntityFrameworkCore.ValueGeneration.ValueGenerator<int>
        {
            public override bool GeneratesTemporaryValues => false;

            public override int Next(Microsoft.EntityFrameworkCore.ChangeTracking.EntityEntry entry)
            {
                if (entry.Context is CricketHeroesDbContext db)
                {
                    return db.GetNextIdForEntity(entry.Entity.GetType());
                }
                return 1;
            }
        }

        private static readonly System.Collections.Concurrent.ConcurrentDictionary<Type, int> _maxIdCounters = new();

        public int GetNextIdForEntity(Type entityType)
        {
            return _maxIdCounters.AddOrUpdate(entityType,
                t =>
                {
                    try
                    {
                        var dbSetProp = this.GetType().GetProperties()
                            .FirstOrDefault(p => p.PropertyType.IsGenericType && 
                                                 p.PropertyType.GetGenericTypeDefinition() == typeof(DbSet<>) && 
                                                 p.PropertyType.GetGenericArguments()[0] == t);
                        if (dbSetProp != null && dbSetProp.GetValue(this) is IQueryable<object> dbSet)
                        {
                            var list = dbSet.Select(e => EF.Property<int>(e, "Id")).ToList();
                            return list.Count > 0 ? list.Max() + 1 : 1;
                        }
                    }
                    catch
                    {
                    }
                    return 1;
                },
                (t, current) => current + 1);
        }

        public override async Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
        {
            foreach (var entry in ChangeTracker.Entries())
            {
                if (entry.State == EntityState.Added)
                {
                    try
                    {
                        var idProp = entry.Property("Id");
                        if (idProp != null && idProp.Metadata.ClrType == typeof(int))
                        {
                            var currentVal = (int)(idProp.CurrentValue ?? 0);
                            if (currentVal <= 0)
                            {
                                var entityType = entry.Entity.GetType();
                                var nextId = GetNextIdForEntity(entityType);
                                idProp.CurrentValue = nextId;
                            }
                        }
                    }
                    catch
                    {
                        // Entity does not have an Id property
                    }

                    if (entry.Entity is BaseEntity baseEntity)
                    {
                        baseEntity.CreatedAt = DateTime.UtcNow;
                    }
                }
                else if (entry.State == EntityState.Modified)
                {
                    if (entry.Entity is BaseEntity baseEntity)
                    {
                        baseEntity.UpdatedAt = DateTime.UtcNow;
                    }
                }
            }

            return await base.SaveChangesAsync(cancellationToken);
        }

        public static int StringToBattingStyle(string? v)
        {
            if (string.IsNullOrWhiteSpace(v)) return 1;
            var lower = v.ToLower();
            if (lower.Contains("left")) return 2;
            return 1;
        }

        public static string BattingStyleToString(int v)
        {
            return v == 2 ? "Left-hand bat" : "Right-hand bat";
        }

        public static int StringToBowlingStyle(string? v)
        {
            if (string.IsNullOrWhiteSpace(v)) return 0;
            var lower = v.ToLower();
            if (lower.Contains("left") && lower.Contains("spin")) return 6;
            if (lower.Contains("right") && lower.Contains("spin")) return 5;
            if (lower.Contains("left") && lower.Contains("medium")) return 4;
            if (lower.Contains("left") && lower.Contains("fast")) return 3;
            if (lower.Contains("right") && lower.Contains("medium")) return 2;
            if (lower.Contains("right") && lower.Contains("fast")) return 1;
            return 1;
        }

        public static string BowlingStyleToString(int v)
        {
            return v switch
            {
                1 => "Right-arm fast",
                2 => "Right-arm medium",
                3 => "Left-arm fast",
                4 => "Left-arm medium",
                5 => "Right-arm spin",
                6 => "Left-arm spin",
                _ => "None"
            };
        }
    }
}
