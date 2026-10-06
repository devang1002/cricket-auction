using System;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using CricketAuction.Application.Interfaces.Repositories;
using CricketAuction.Domain.Entities;
using CricketAuction.Persistence.Context;

namespace CricketAuction.Persistence.Repositories
{
    public class UnitOfWork : IUnitOfWork
    {
        private readonly CricketAuctionDbContext _context;
        private IDbContextTransaction? _transaction;

        private IGenericRepository<User>? _users;
        private IGenericRepository<Role>? _roles;
        private IGenericRepository<Permission>? _permissions;
        private IGenericRepository<RolePermission>? _rolePermissions;

        private IGenericRepository<Season>? _seasons;
        private IGenericRepository<Auction>? _auctions;
        private IGenericRepository<AuctionRule>? _auctionRules;
        private IGenericRepository<AuctionBidIncrementRule>? _auctionBidIncrementRules;

        private IGenericRepository<Team>? _teams;
        private IGenericRepository<TeamUser>? _teamUsers;
        private IGenericRepository<TeamSquad>? _teamSquads;
        private IGenericRepository<TeamPurseTransaction>? _teamPurseTransactions;

        private IGenericRepository<Player>? _players;
        private IGenericRepository<PlayerCategory>? _playerCategories;
        private IGenericRepository<PlayerRegistration>? _playerRegistrations;
        private IGenericRepository<PlayerCareerStats>? _playerCareerStats;
        private IGenericRepository<PlayerSeasonStats>? _playerSeasonStats;
        private IGenericRepository<PlayerRetention>? _playerRetentions;
        private IGenericRepository<PlayerRelease>? _playerReleases;

        private IGenericRepository<AuctionQueue>? _auctionQueues;
        private IGenericRepository<AuctionBid>? _auctionBids;
        private IGenericRepository<AuctionResult>? _auctionResults;

        private IGenericRepository<Notification>? _notifications;
        private IGenericRepository<AuditLog>? _auditLogs;
        private IGenericRepository<SystemSetting>? _systemSettings;

        public UnitOfWork(CricketAuctionDbContext context)
        {
            _context = context;
        }

        public IGenericRepository<User> Users => _users ??= new GenericRepository<User>(_context);
        public IGenericRepository<Role> Roles => _roles ??= new GenericRepository<Role>(_context);
        public IGenericRepository<Permission> Permissions => _permissions ??= new GenericRepository<Permission>(_context);
        public IGenericRepository<RolePermission> RolePermissions => _rolePermissions ??= new GenericRepository<RolePermission>(_context);

        public IGenericRepository<Season> Seasons => _seasons ??= new GenericRepository<Season>(_context);
        public IGenericRepository<Auction> Auctions => _auctions ??= new GenericRepository<Auction>(_context);
        public IGenericRepository<AuctionRule> AuctionRules => _auctionRules ??= new GenericRepository<AuctionRule>(_context);
        public IGenericRepository<AuctionBidIncrementRule> AuctionBidIncrementRules => _auctionBidIncrementRules ??= new GenericRepository<AuctionBidIncrementRule>(_context);

        public IGenericRepository<Team> Teams => _teams ??= new GenericRepository<Team>(_context);
        public IGenericRepository<TeamUser> TeamUsers => _teamUsers ??= new GenericRepository<TeamUser>(_context);
        public IGenericRepository<TeamSquad> TeamSquads => _teamSquads ??= new GenericRepository<TeamSquad>(_context);
        public IGenericRepository<TeamPurseTransaction> TeamPurseTransactions => _teamPurseTransactions ??= new GenericRepository<TeamPurseTransaction>(_context);

        public IGenericRepository<Player> Players => _players ??= new GenericRepository<Player>(_context);
        public IGenericRepository<PlayerCategory> PlayerCategories => _playerCategories ??= new GenericRepository<PlayerCategory>(_context);
        public IGenericRepository<PlayerRegistration> PlayerRegistrations => _playerRegistrations ??= new GenericRepository<PlayerRegistration>(_context);
        public IGenericRepository<PlayerCareerStats> PlayerCareerStats => _playerCareerStats ??= new GenericRepository<PlayerCareerStats>(_context);
        public IGenericRepository<PlayerSeasonStats> PlayerSeasonStats => _playerSeasonStats ??= new GenericRepository<PlayerSeasonStats>(_context);
        public IGenericRepository<PlayerRetention> PlayerRetentions => _playerRetentions ??= new GenericRepository<PlayerRetention>(_context);
        public IGenericRepository<PlayerRelease> PlayerReleases => _playerReleases ??= new GenericRepository<PlayerRelease>(_context);

        public IGenericRepository<AuctionQueue> AuctionQueues => _auctionQueues ??= new GenericRepository<AuctionQueue>(_context);
        public IGenericRepository<AuctionBid> AuctionBids => _auctionBids ??= new GenericRepository<AuctionBid>(_context);
        public IGenericRepository<AuctionResult> AuctionResults => _auctionResults ??= new GenericRepository<AuctionResult>(_context);

        public IGenericRepository<Notification> Notifications => _notifications ??= new GenericRepository<Notification>(_context);
        public IGenericRepository<AuditLog> AuditLogs => _auditLogs ??= new GenericRepository<AuditLog>(_context);
        public IGenericRepository<SystemSetting> SystemSettings => _systemSettings ??= new GenericRepository<SystemSetting>(_context);

        public async Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
        {
            return await _context.SaveChangesAsync(cancellationToken);
        }

        public async Task BeginTransactionAsync()
        {
            if (_context.Database.ProviderName != "Microsoft.EntityFrameworkCore.InMemory" && _context.Database.ProviderName?.Contains("MongoDB") != true)
            {
                _transaction = await _context.Database.BeginTransactionAsync();
            }
        }

        public async Task CommitTransactionAsync()
        {
            try
            {
                await _context.SaveChangesAsync();
                if (_transaction != null)
                {
                    await _transaction.CommitAsync();
                }
            }
            finally
            {
                if (_transaction != null)
                {
                    await _transaction.DisposeAsync();
                    _transaction = null;
                }
            }
        }

        public async Task RollbackTransactionAsync()
        {
            if (_transaction != null)
            {
                await _transaction.RollbackAsync();
                await _transaction.DisposeAsync();
                _transaction = null;
            }
        }

        public async Task ExecuteTransactionAsync(Func<Task> action)
        {
            if (_context.Database.ProviderName == "Microsoft.EntityFrameworkCore.InMemory" || _context.Database.ProviderName?.Contains("MongoDB") == true)
            {
                await action();
                await _context.SaveChangesAsync();
                return;
            }

            var strategy = _context.Database.CreateExecutionStrategy();
            await strategy.ExecuteAsync(async () =>
            {
                await using var transaction = await _context.Database.BeginTransactionAsync();
                try
                {
                    await action();
                    await _context.SaveChangesAsync();
                    await transaction.CommitAsync();
                }
                catch
                {
                    await transaction.RollbackAsync();
                    throw;
                }
            });
        }

        public async Task<T> ExecuteTransactionAsync<T>(Func<Task<T>> action)
        {
            if (_context.Database.ProviderName == "Microsoft.EntityFrameworkCore.InMemory" || _context.Database.ProviderName?.Contains("MongoDB") == true)
            {
                var res = await action();
                await _context.SaveChangesAsync();
                return res;
            }

            var strategy = _context.Database.CreateExecutionStrategy();
            return await strategy.ExecuteAsync(async () =>
            {
                await using var transaction = await _context.Database.BeginTransactionAsync();
                try
                {
                    var result = await action();
                    await _context.SaveChangesAsync();
                    await transaction.CommitAsync();
                    return result;
                }
                catch
                {
                    await transaction.RollbackAsync();
                    throw;
                }
            });
        }

        public void Dispose()
        {
            _transaction?.Dispose();
            _context.Dispose();
        }
    }
}
