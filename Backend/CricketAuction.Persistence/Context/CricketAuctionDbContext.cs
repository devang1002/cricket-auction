using System;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using MongoDB.EntityFrameworkCore.Extensions;
using CricketAuction.Application.Interfaces.Services;
using CricketAuction.Domain.Common;
using CricketAuction.Domain.Entities;

namespace CricketAuction.Persistence.Context
{
    public class CricketAuctionDbContext : DbContext
    {
        private readonly ICurrentUserService? _currentUserService;

        public CricketAuctionDbContext(DbContextOptions<CricketAuctionDbContext> options, ICurrentUserService? currentUserService = null)
            : base(options)
        {
            _currentUserService = currentUserService;
            Database.AutoTransactionBehavior = AutoTransactionBehavior.Never;
        }

        public DbSet<User> Users => Set<User>();
        public DbSet<Role> Roles => Set<Role>();
        public DbSet<Permission> Permissions => Set<Permission>();
        public DbSet<RolePermission> RolePermissions => Set<RolePermission>();

        public DbSet<Season> Seasons => Set<Season>();
        public DbSet<Auction> Auctions => Set<Auction>();
        public DbSet<AuctionRule> AuctionRules => Set<AuctionRule>();
        public DbSet<AuctionBidIncrementRule> AuctionBidIncrementRules => Set<AuctionBidIncrementRule>();

        public DbSet<Team> Teams => Set<Team>();
        public DbSet<TeamUser> TeamUsers => Set<TeamUser>();
        public DbSet<TeamSquad> TeamSquads => Set<TeamSquad>();
        public DbSet<TeamPurseTransaction> TeamPurseTransactions => Set<TeamPurseTransaction>();

        public DbSet<Player> Players => Set<Player>();
        public DbSet<PlayerCategory> PlayerCategories => Set<PlayerCategory>();
        public DbSet<PlayerRegistration> PlayerRegistrations => Set<PlayerRegistration>();
        public DbSet<PlayerCareerStats> PlayerCareerStats => Set<PlayerCareerStats>();
        public DbSet<PlayerSeasonStats> PlayerSeasonStats => Set<PlayerSeasonStats>();
        public DbSet<PlayerRetention> PlayerRetentions => Set<PlayerRetention>();
        public DbSet<PlayerRelease> PlayerReleases => Set<PlayerRelease>();

        public DbSet<AuctionQueue> AuctionQueues => Set<AuctionQueue>();
        public DbSet<AuctionBid> AuctionBids => Set<AuctionBid>();
        public DbSet<AuctionResult> AuctionResults => Set<AuctionResult>();

        public DbSet<Notification> Notifications => Set<Notification>();
        public DbSet<AuditLog> AuditLogs => Set<AuditLog>();
        public DbSet<SystemSetting> SystemSettings => Set<SystemSetting>();

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            // Map MongoDB Collections in CricketEcosystemDb
            modelBuilder.Entity<User>().ToCollection("Auction_Users");
            modelBuilder.Entity<Role>().ToCollection("Auction_Roles");
            modelBuilder.Entity<Permission>().ToCollection("Auction_Permissions");
            modelBuilder.Entity<RolePermission>().ToCollection("Auction_RolePermissions");

            modelBuilder.Entity<Season>().ToCollection("Auction_Seasons");
            modelBuilder.Entity<Auction>().ToCollection("Auction_Auctions");
            modelBuilder.Entity<AuctionRule>().ToCollection("Auction_Rules");
            modelBuilder.Entity<AuctionBidIncrementRule>().ToCollection("Auction_BidIncrementRules");

            modelBuilder.Entity<Team>().ToCollection("Auction_Teams");
            modelBuilder.Entity<TeamUser>().ToCollection("Auction_TeamUsers");
            modelBuilder.Entity<TeamSquad>().ToCollection("Auction_TeamSquads");
            modelBuilder.Entity<TeamPurseTransaction>().ToCollection("Auction_TeamPurseTransactions");

            modelBuilder.Entity<Player>().ToCollection("Auction_Players");
            modelBuilder.Entity<PlayerCategory>().ToCollection("Auction_PlayerCategories");
            modelBuilder.Entity<PlayerRegistration>().ToCollection("Auction_PlayerRegistrations");
            modelBuilder.Entity<PlayerCareerStats>().ToCollection("Auction_PlayerCareerStats");
            modelBuilder.Entity<PlayerSeasonStats>().ToCollection("Auction_PlayerSeasonStats");
            modelBuilder.Entity<PlayerRetention>().ToCollection("Auction_PlayerRetentions");
            modelBuilder.Entity<PlayerRelease>().ToCollection("Auction_PlayerReleases");

            modelBuilder.Entity<AuctionQueue>().ToCollection("Auction_Queues");
            modelBuilder.Entity<AuctionBid>().ToCollection("Auction_Bids");
            modelBuilder.Entity<AuctionResult>().ToCollection("Auction_Results");

            modelBuilder.Entity<Notification>().ToCollection("Auction_Notifications");
            modelBuilder.Entity<AuditLog>().ToCollection("Auction_AuditLogs");
            modelBuilder.Entity<SystemSetting>().ToCollection("Auction_SystemSettings");

            // User & Auth Configuration
            modelBuilder.Entity<User>(entity =>
            {
                entity.HasKey(e => e.Id);
                entity.HasIndex(e => e.Username).IsUnique();
                entity.HasIndex(e => e.Email).IsUnique();
                entity.Property(e => e.Username).HasMaxLength(100).IsRequired();
                entity.Property(e => e.Email).HasMaxLength(150).IsRequired();
                entity.Property(e => e.FullName).HasMaxLength(150).IsRequired();

                entity.HasOne(e => e.Role)
                      .WithMany(r => r.Users)
                      .HasForeignKey(e => e.RoleId)
                      .OnDelete(DeleteBehavior.SetNull);

                entity.HasOne(e => e.Team)
                      .WithMany()
                      .HasForeignKey(e => e.TeamId)
                      .OnDelete(DeleteBehavior.SetNull);
            });

            modelBuilder.Entity<RolePermission>(entity =>
            {
                entity.HasKey(e => e.Id);
                entity.HasIndex(e => new { e.RoleId, e.PermissionId }).IsUnique();

                entity.HasOne(e => e.Role)
                      .WithMany(r => r.RolePermissions)
                      .HasForeignKey(e => e.RoleId)
                      .OnDelete(DeleteBehavior.Cascade);

                entity.HasOne(e => e.Permission)
                      .WithMany(p => p.RolePermissions)
                      .HasForeignKey(e => e.PermissionId)
                      .OnDelete(DeleteBehavior.Cascade);
            });

            modelBuilder.Entity<Season>(entity =>
            {
                entity.HasKey(e => e.Id);
                entity.HasIndex(e => e.Code).IsUnique();
                entity.Property(e => e.Name).HasMaxLength(150).IsRequired();
                entity.Property(e => e.Code).HasMaxLength(20).IsRequired();
                entity.Property(e => e.FranchiseRegistrationFee).HasPrecision(18, 2);
                entity.Property(e => e.FranchiseDefaultPurse).HasPrecision(18, 2);
            });

            modelBuilder.Entity<Auction>(entity =>
            {
                entity.HasKey(e => e.Id);
                entity.HasIndex(e => e.SeasonId);
                entity.Property(e => e.Name).HasMaxLength(150).IsRequired();
                entity.Property(e => e.CurrentBid).HasPrecision(18, 2);

                entity.HasOne(e => e.Season)
                      .WithMany(s => s.Auctions)
                      .HasForeignKey(e => e.SeasonId)
                      .OnDelete(DeleteBehavior.Restrict);

                entity.HasOne(e => e.CurrentPlayer)
                      .WithMany()
                      .HasForeignKey(e => e.CurrentPlayerId)
                      .OnDelete(DeleteBehavior.SetNull);

                entity.HasOne(e => e.CurrentWinningTeam)
                      .WithMany()
                      .HasForeignKey(e => e.CurrentWinningTeamId)
                      .OnDelete(DeleteBehavior.SetNull);
            });

            modelBuilder.Entity<AuctionRule>(entity =>
            {
                entity.HasKey(e => e.Id);
                entity.Property(e => e.DefaultTeamPurse).HasPrecision(18, 2);
                entity.Property(e => e.MaxTeamPurse).HasPrecision(18, 2);
                entity.Property(e => e.LowPurseThreshold).HasPrecision(18, 2);
                entity.Property(e => e.MaxBidPerPlayer).HasPrecision(18, 2);

                entity.HasOne(e => e.Auction)
                      .WithOne(a => a.Rule)
                      .HasForeignKey<AuctionRule>(e => e.AuctionId)
                      .OnDelete(DeleteBehavior.Cascade);
            });

            modelBuilder.Entity<AuctionBidIncrementRule>(entity =>
            {
                entity.HasKey(e => e.Id);
                entity.Property(e => e.MinPrice).HasPrecision(18, 2);
                entity.Property(e => e.MaxPrice).HasPrecision(18, 2);
                entity.Property(e => e.IncrementAmount).HasPrecision(18, 2);

                entity.HasOne(e => e.AuctionRule)
                      .WithMany(r => r.BidIncrementRules)
                      .HasForeignKey(e => e.AuctionRuleId)
                      .OnDelete(DeleteBehavior.Cascade);
            });

            // Team Configuration
            modelBuilder.Entity<Team>(entity =>
            {
                entity.HasKey(e => e.Id);
                entity.HasIndex(e => e.SeasonId);
                entity.HasIndex(e => new { e.SeasonId, e.ShortCode }).IsUnique();
                entity.Property(e => e.TeamName).HasMaxLength(100).IsRequired();
                entity.Property(e => e.ShortCode).HasMaxLength(10).IsRequired();
                entity.Property(e => e.InitialPurse).HasPrecision(18, 2);
                entity.Property(e => e.CurrentPurse).HasPrecision(18, 2);

                entity.HasOne(e => e.Season)
                      .WithMany(s => s.Teams)
                      .HasForeignKey(e => e.SeasonId)
                      .OnDelete(DeleteBehavior.Restrict);
            });

            modelBuilder.Entity<TeamUser>(entity =>
            {
                entity.HasKey(e => e.Id);
                entity.HasIndex(e => e.TeamId);
                entity.HasOne(e => e.Team)
                      .WithMany(t => t.TeamUsers)
                      .HasForeignKey(e => e.TeamId)
                      .OnDelete(DeleteBehavior.Cascade);

                entity.HasOne(e => e.User)
                      .WithMany(u => u.TeamAssignments)
                      .HasForeignKey(e => e.UserId)
                      .OnDelete(DeleteBehavior.Cascade);
            });

            modelBuilder.Entity<TeamSquad>(entity =>
            {
                entity.HasKey(e => e.Id);
                entity.Property(e => e.BoughtPrice).HasPrecision(18, 2);
                entity.HasIndex(e => e.TeamId);
                entity.HasIndex(e => e.SeasonId);
                entity.HasIndex(e => new { e.SeasonId, e.PlayerId }).IsUnique();

                entity.HasOne(e => e.Team)
                      .WithMany(t => t.SquadMembers)
                      .HasForeignKey(e => e.TeamId)
                      .OnDelete(DeleteBehavior.Cascade);

                entity.HasOne(e => e.Player)
                      .WithMany(p => p.SquadHistories)
                      .HasForeignKey(e => e.PlayerId)
                      .OnDelete(DeleteBehavior.Restrict);

                entity.HasOne(e => e.Season)
                      .WithMany(s => s.Squads)
                      .HasForeignKey(e => e.SeasonId)
                      .OnDelete(DeleteBehavior.Restrict);
            });

            modelBuilder.Entity<TeamPurseTransaction>(entity =>
            {
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Amount).HasPrecision(18, 2);
                entity.Property(e => e.BalanceBefore).HasPrecision(18, 2);
                entity.Property(e => e.BalanceAfter).HasPrecision(18, 2);

                entity.HasOne(e => e.Team)
                      .WithMany(t => t.PurseTransactions)
                      .HasForeignKey(e => e.TeamId)
                      .OnDelete(DeleteBehavior.Cascade);
            });

            // Player Configuration
            modelBuilder.Entity<Player>(entity =>
            {
                entity.HasKey(e => e.Id);
                entity.Property(e => e.FirstName).HasMaxLength(50).IsRequired();
                entity.Property(e => e.LastName).HasMaxLength(50).IsRequired();
                entity.Property(e => e.DisplayName).HasMaxLength(100).IsRequired();
                entity.Property(e => e.Nationality).HasMaxLength(50).IsRequired();
                entity.Property(e => e.Country).HasMaxLength(50).IsRequired();
            });

            modelBuilder.Entity<PlayerCategory>(entity =>
            {
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Name).HasMaxLength(100).IsRequired();
                entity.Property(e => e.DefaultBasePrice).HasPrecision(18, 2);
            });

            modelBuilder.Entity<PlayerRegistration>(entity =>
            {
                entity.HasKey(e => e.Id);
                entity.Property(e => e.BasePrice).HasPrecision(18, 2);
                entity.HasIndex(e => new { e.AuctionId, e.PlayerId }).IsUnique();

                entity.HasOne(e => e.Auction)
                      .WithMany(a => a.Registrations)
                      .HasForeignKey(e => e.AuctionId)
                      .OnDelete(DeleteBehavior.Cascade);

                entity.HasOne(e => e.Player)
                      .WithMany(p => p.Registrations)
                      .HasForeignKey(e => e.PlayerId)
                      .OnDelete(DeleteBehavior.Restrict);

                entity.HasOne(e => e.Category)
                      .WithMany(c => c.Registrations)
                      .HasForeignKey(e => e.CategoryId)
                      .OnDelete(DeleteBehavior.Restrict);
            });

            modelBuilder.Entity<PlayerCareerStats>(entity =>
            {
                entity.HasKey(e => e.Id);
                entity.Property(e => e.BattingAverage).HasPrecision(18, 2);
                entity.Property(e => e.StrikeRate).HasPrecision(18, 2);
                entity.Property(e => e.BowlingAverage).HasPrecision(18, 2);
                entity.Property(e => e.Economy).HasPrecision(18, 2);

                entity.HasOne(e => e.Player)
                      .WithOne(p => p.CareerStats)
                      .HasForeignKey<PlayerCareerStats>(e => e.PlayerId)
                      .OnDelete(DeleteBehavior.Cascade);
            });

            modelBuilder.Entity<PlayerSeasonStats>(entity =>
            {
                entity.HasKey(e => e.Id);
                entity.Property(e => e.BattingAverage).HasPrecision(18, 2);
                entity.Property(e => e.StrikeRate).HasPrecision(18, 2);
                entity.Property(e => e.BowlingAverage).HasPrecision(18, 2);
                entity.Property(e => e.Economy).HasPrecision(18, 2);
                entity.HasIndex(e => new { e.PlayerId, e.SeasonId }).IsUnique();
            });

            modelBuilder.Entity<PlayerRetention>(entity =>
            {
                entity.HasKey(e => e.Id);
                entity.Property(e => e.RetentionPrice).HasPrecision(18, 2);
                entity.HasIndex(e => new { e.SeasonId, e.PlayerId }).IsUnique();

                entity.HasOne(e => e.Team)
                      .WithMany(t => t.Retentions)
                      .HasForeignKey(e => e.TeamId)
                      .OnDelete(DeleteBehavior.Cascade);

                entity.HasOne(e => e.Player)
                      .WithMany(p => p.Retentions)
                      .HasForeignKey(e => e.PlayerId)
                      .OnDelete(DeleteBehavior.Restrict);
            });

            modelBuilder.Entity<PlayerRelease>(entity =>
            {
                entity.HasKey(e => e.Id);
                entity.HasOne(e => e.Team)
                      .WithMany(t => t.Releases)
                      .HasForeignKey(e => e.TeamId)
                      .OnDelete(DeleteBehavior.Cascade);

                entity.HasOne(e => e.Player)
                      .WithMany(p => p.Releases)
                      .HasForeignKey(e => e.PlayerId)
                      .OnDelete(DeleteBehavior.Restrict);
            });

            // Auction Execution Configuration
            modelBuilder.Entity<AuctionQueue>(entity =>
            {
                entity.HasKey(e => e.Id);
                entity.HasIndex(e => new { e.AuctionId, e.SetNumber, e.OrderIndex });

                entity.HasOne(e => e.Auction)
                      .WithMany(a => a.QueueItems)
                      .HasForeignKey(e => e.AuctionId)
                      .OnDelete(DeleteBehavior.Cascade);

                entity.HasOne(e => e.Player)
                      .WithMany()
                      .HasForeignKey(e => e.PlayerId)
                      .OnDelete(DeleteBehavior.Restrict);
            });

            modelBuilder.Entity<AuctionBid>(entity =>
            {
                entity.HasKey(e => e.Id);
                entity.Property(e => e.BidAmount).HasPrecision(18, 2);
                entity.HasIndex(e => new { e.AuctionId, e.PlayerId, e.BidSequence });

                entity.HasOne(e => e.Auction)
                      .WithMany(a => a.Bids)
                      .HasForeignKey(e => e.AuctionId)
                      .OnDelete(DeleteBehavior.Cascade);

                entity.HasOne(e => e.Team)
                      .WithMany(t => t.Bids)
                      .HasForeignKey(e => e.TeamId)
                      .OnDelete(DeleteBehavior.Restrict);

                entity.HasOne(e => e.Player)
                      .WithMany(p => p.Bids)
                      .HasForeignKey(e => e.PlayerId)
                      .OnDelete(DeleteBehavior.Restrict);
            });

            modelBuilder.Entity<AuctionResult>(entity =>
            {
                entity.HasKey(e => e.Id);
                entity.Property(e => e.FinalPrice).HasPrecision(18, 2);
                entity.Property(e => e.BasePrice).HasPrecision(18, 2);
                entity.HasIndex(e => new { e.AuctionId, e.PlayerId });

                entity.HasOne(e => e.Auction)
                      .WithMany(a => a.Results)
                      .HasForeignKey(e => e.AuctionId)
                      .OnDelete(DeleteBehavior.Cascade);

                entity.HasOne(e => e.Player)
                      .WithMany(p => p.AuctionResults)
                      .HasForeignKey(e => e.PlayerId)
                      .OnDelete(DeleteBehavior.Restrict);

                entity.HasOne(e => e.WinningTeam)
                      .WithMany(t => t.WonAuctions)
                      .HasForeignKey(e => e.WinningTeamId)
                      .OnDelete(DeleteBehavior.SetNull);
            });

            // Notification, Audit & Setting
            modelBuilder.Entity<Notification>(entity =>
            {
                entity.HasKey(e => e.Id);
                entity.HasIndex(e => e.UserId);
                entity.HasIndex(e => e.TeamId);
            });

            modelBuilder.Entity<AuditLog>(entity =>
            {
                entity.HasKey(e => e.Id);
                entity.HasIndex(e => e.CreatedAt);
                entity.HasIndex(e => e.Module);
            });

            modelBuilder.Entity<SystemSetting>(entity =>
            {
                entity.HasKey(e => e.Id);
                entity.HasIndex(e => e.SettingKey).IsUnique();
                entity.Property(e => e.SettingKey).HasMaxLength(100).IsRequired();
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
                if (entry.Context is CricketAuctionDbContext db)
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
                        if (t == typeof(User)) return (Users.AsNoTracking().Select(u => u.Id).ToList() is { Count: > 0 } uIds ? uIds.Max() : 0) + 1;
                        if (t == typeof(Role)) return (Roles.AsNoTracking().Select(r => r.Id).ToList() is { Count: > 0 } rIds ? rIds.Max() : 0) + 1;
                        if (t == typeof(Permission)) return (Permissions.AsNoTracking().Select(p => p.Id).ToList() is { Count: > 0 } pIds ? pIds.Max() : 0) + 1;
                        if (t == typeof(RolePermission)) return (RolePermissions.AsNoTracking().Select(rp => rp.Id).ToList() is { Count: > 0 } rpIds ? rpIds.Max() : 0) + 1;
                        if (t == typeof(Season)) return (Seasons.AsNoTracking().Select(s => s.Id).ToList() is { Count: > 0 } sIds ? sIds.Max() : 0) + 1;
                        if (t == typeof(Auction)) return (Auctions.AsNoTracking().Select(a => a.Id).ToList() is { Count: > 0 } aIds ? aIds.Max() : 0) + 1;
                        if (t == typeof(AuctionRule)) return (AuctionRules.AsNoTracking().Select(r => r.Id).ToList() is { Count: > 0 } arIds ? arIds.Max() : 0) + 1;
                        if (t == typeof(AuctionBidIncrementRule)) return (AuctionBidIncrementRules.AsNoTracking().Select(r => r.Id).ToList() is { Count: > 0 } brIds ? brIds.Max() : 0) + 1;
                        if (t == typeof(Team)) return (Teams.AsNoTracking().Select(tm => tm.Id).ToList() is { Count: > 0 } tmIds ? tmIds.Max() : 0) + 1;
                        if (t == typeof(TeamUser)) return (TeamUsers.AsNoTracking().Select(tu => tu.Id).ToList() is { Count: > 0 } tuIds ? tuIds.Max() : 0) + 1;
                        if (t == typeof(TeamSquad)) return (TeamSquads.AsNoTracking().Select(ts => ts.Id).ToList() is { Count: > 0 } tsIds ? tsIds.Max() : 0) + 1;
                        if (t == typeof(TeamPurseTransaction)) return (TeamPurseTransactions.AsNoTracking().Select(tp => tp.Id).ToList() is { Count: > 0 } tpIds ? tpIds.Max() : 0) + 1;
                        if (t == typeof(Player)) return (Players.AsNoTracking().Select(p => p.Id).ToList() is { Count: > 0 } pIds ? pIds.Max() : 0) + 1;
                        if (t == typeof(PlayerCategory)) return (PlayerCategories.AsNoTracking().Select(c => c.Id).ToList() is { Count: > 0 } cIds ? cIds.Max() : 0) + 1;
                        if (t == typeof(PlayerRegistration)) return (PlayerRegistrations.AsNoTracking().Select(pr => pr.Id).ToList() is { Count: > 0 } prIds ? prIds.Max() : 0) + 1;
                        if (t == typeof(PlayerCareerStats)) return (PlayerCareerStats.AsNoTracking().Select(ps => ps.Id).ToList() is { Count: > 0 } pcsIds ? pcsIds.Max() : 0) + 1;
                        if (t == typeof(PlayerSeasonStats)) return (PlayerSeasonStats.AsNoTracking().Select(ps => ps.Id).ToList() is { Count: > 0 } pssIds ? pssIds.Max() : 0) + 1;
                        if (t == typeof(PlayerRetention)) return (PlayerRetentions.AsNoTracking().Select(pr => pr.Id).ToList() is { Count: > 0 } prtIds ? prtIds.Max() : 0) + 1;
                        if (t == typeof(PlayerRelease)) return (PlayerReleases.AsNoTracking().Select(pr => pr.Id).ToList() is { Count: > 0 } prlIds ? prlIds.Max() : 0) + 1;
                        if (t == typeof(AuctionQueue)) return (AuctionQueues.AsNoTracking().Select(q => q.Id).ToList() is { Count: > 0 } qIds ? qIds.Max() : 0) + 1;
                        if (t == typeof(AuctionBid)) return (AuctionBids.AsNoTracking().Select(b => b.Id).ToList() is { Count: > 0 } bIds ? bIds.Max() : 0) + 1;
                        if (t == typeof(AuctionResult)) return (AuctionResults.AsNoTracking().Select(r => r.Id).ToList() is { Count: > 0 } resIds ? resIds.Max() : 0) + 1;
                        if (t == typeof(Notification)) return (Notifications.AsNoTracking().Select(n => n.Id).ToList() is { Count: > 0 } nIds ? nIds.Max() : 0) + 1;
                        if (t == typeof(AuditLog)) return (AuditLogs.AsNoTracking().Select(al => al.Id).ToList() is { Count: > 0 } alIds ? alIds.Max() : 0) + 1;
                        if (t == typeof(SystemSetting)) return (SystemSettings.AsNoTracking().Select(ss => ss.Id).ToList() is { Count: > 0 } ssIds ? ssIds.Max() : 0) + 1;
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
            var currentUsername = _currentUserService?.Username ?? "System";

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
                        baseEntity.CreatedBy = currentUsername;
                    }
                }
                else if (entry.State == EntityState.Modified)
                {
                    if (entry.Entity is BaseEntity baseEntity)
                    {
                        baseEntity.UpdatedAt = DateTime.UtcNow;
                        baseEntity.UpdatedBy = currentUsername;
                    }
                }
            }

            return await base.SaveChangesAsync(cancellationToken);
        }
    }
}
