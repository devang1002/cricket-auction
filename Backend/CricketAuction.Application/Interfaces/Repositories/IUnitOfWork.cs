using System;
using System.Threading;
using System.Threading.Tasks;
using CricketAuction.Domain.Entities;

namespace CricketAuction.Application.Interfaces.Repositories
{
    public interface IUnitOfWork : IDisposable
    {
        IGenericRepository<User> Users { get; }
        IGenericRepository<Role> Roles { get; }
        IGenericRepository<Permission> Permissions { get; }
        IGenericRepository<RolePermission> RolePermissions { get; }

        IGenericRepository<Season> Seasons { get; }
        IGenericRepository<Auction> Auctions { get; }
        IGenericRepository<AuctionRule> AuctionRules { get; }
        IGenericRepository<AuctionBidIncrementRule> AuctionBidIncrementRules { get; }

        IGenericRepository<Team> Teams { get; }
        IGenericRepository<TeamUser> TeamUsers { get; }
        IGenericRepository<TeamSquad> TeamSquads { get; }
        IGenericRepository<TeamPurseTransaction> TeamPurseTransactions { get; }

        IGenericRepository<Player> Players { get; }
        IGenericRepository<PlayerCategory> PlayerCategories { get; }
        IGenericRepository<PlayerRegistration> PlayerRegistrations { get; }
        IGenericRepository<PlayerCareerStats> PlayerCareerStats { get; }
        IGenericRepository<PlayerSeasonStats> PlayerSeasonStats { get; }
        IGenericRepository<PlayerRetention> PlayerRetentions { get; }
        IGenericRepository<PlayerRelease> PlayerReleases { get; }

        IGenericRepository<AuctionQueue> AuctionQueues { get; }
        IGenericRepository<AuctionBid> AuctionBids { get; }
        IGenericRepository<AuctionResult> AuctionResults { get; }

        IGenericRepository<Notification> Notifications { get; }
        IGenericRepository<AuditLog> AuditLogs { get; }
        IGenericRepository<SystemSetting> SystemSettings { get; }

        Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);
        Task BeginTransactionAsync();
        Task CommitTransactionAsync();
        Task RollbackTransactionAsync();
        Task ExecuteTransactionAsync(Func<Task> action);
        Task<T> ExecuteTransactionAsync<T>(Func<Task<T>> action);
    }
}
