using System;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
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

            // Season & Auction
            modelBuilder.Entity<Season>(entity =>
            {
                entity.HasKey(e => e.Id);
                entity.HasIndex(e => e.Code).IsUnique();
                entity.Property(e => e.Name).HasMaxLength(150).IsRequired();
                entity.Property(e => e.Code).HasMaxLength(20).IsRequired();
            });

            modelBuilder.Entity<Auction>(entity =>
            {
                entity.HasKey(e => e.Id);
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
        }

        public override async Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
        {
            var currentUsername = _currentUserService?.Username ?? "System";

            foreach (var entry in ChangeTracker.Entries<BaseEntity>())
            {
                switch (entry.State)
                {
                    case EntityState.Added:
                        entry.Entity.CreatedAt = DateTime.UtcNow;
                        entry.Entity.CreatedBy = currentUsername;
                        break;

                    case EntityState.Modified:
                        entry.Entity.UpdatedAt = DateTime.UtcNow;
                        entry.Entity.UpdatedBy = currentUsername;
                        break;
                }
            }

            return await base.SaveChangesAsync(cancellationToken);
        }
    }
}
