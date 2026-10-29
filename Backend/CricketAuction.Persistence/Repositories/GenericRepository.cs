using System;
using System.Collections.Generic;
using System.Linq;
using System.Linq.Expressions;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using CricketAuction.Application.Common;
using CricketAuction.Application.Interfaces.Repositories;
using CricketAuction.Domain.Common;
using CricketAuction.Persistence.Context;

namespace CricketAuction.Persistence.Repositories
{
    public class GenericRepository<T> : IGenericRepository<T> where T : BaseEntity
    {
        protected readonly CricketAuctionDbContext _context;
        protected readonly DbSet<T> _dbSet;

        public GenericRepository(CricketAuctionDbContext context)
        {
            _context = context;
            _dbSet = _context.Set<T>();
        }

        public virtual async Task<T?> GetByIdAsync(int id)
        {
            return await _dbSet.FindAsync(id);
        }

        public virtual async Task<IReadOnlyList<T>> GetAllAsync()
        {
            return await _dbSet.AsNoTracking().ToListAsync();
        }

        public virtual async Task<IReadOnlyList<T>> GetAsync(Expression<Func<T, bool>> predicate)
        {
            return await _dbSet.Where(predicate).AsNoTracking().ToListAsync();
        }

        public virtual async Task<IReadOnlyList<T>> GetAsync(
            Expression<Func<T, bool>>? predicate = null,
            Func<IQueryable<T>, IOrderedQueryable<T>>? orderBy = null,
            List<Expression<Func<T, object>>>? includes = null,
            bool disableTracking = true)
        {
            IQueryable<T> query = _dbSet;

            if (disableTracking)
            {
                query = query.AsNoTracking();
            }

            if (includes != null)
            {
                query = includes.Aggregate(query, (current, include) => current.Include(include));
            }

            if (predicate != null)
            {
                query = query.Where(predicate);
            }

            try
            {
                if (orderBy != null)
                {
                    return await orderBy(query).ToListAsync();
                }

                return await query.ToListAsync();
            }
            catch (InvalidOperationException) when (includes != null && includes.Any())
            {
                // MongoDB EF Core does not support Including across non-embedded collections.
                // Fallback: run query without unsupported includes so data fetch succeeds.
                IQueryable<T> fallbackQuery = _dbSet;
                if (disableTracking) fallbackQuery = fallbackQuery.AsNoTracking();
                if (predicate != null) fallbackQuery = fallbackQuery.Where(predicate);
                if (orderBy != null) return await orderBy(fallbackQuery).ToListAsync();
                return await fallbackQuery.ToListAsync();
            }
        }

        public virtual async Task<PagedResponse<T>> GetPagedAsync(
            PaginationParams paginationParams,
            Expression<Func<T, bool>>? predicate = null,
            Func<IQueryable<T>, IOrderedQueryable<T>>? orderBy = null,
            List<Expression<Func<T, object>>>? includes = null)
        {
            IQueryable<T> query = _dbSet.AsNoTracking();

            if (predicate != null)
            {
                query = query.Where(predicate);
            }

            if (orderBy != null)
            {
                query = orderBy(query);
            }

            if (includes != null)
            {
                query = includes.Aggregate(query, (current, include) => current.Include(include));
            }

            try
            {
                // For Page 1: fetch PageSize + 1 items. If count <= PageSize, we don't need a separate CountAsync query to remote MongoDB
                if (paginationParams.PageNumber == 1)
                {
                    var fetched = await query.Take(paginationParams.PageSize + 1).ToListAsync();
                    if (fetched.Count <= paginationParams.PageSize)
                    {
                        return new PagedResponse<T>(fetched, fetched.Count, 1, paginationParams.PageSize);
                    }

                    IQueryable<T> countQuery = _dbSet.AsNoTracking();
                    if (predicate != null) countQuery = countQuery.Where(predicate);
                    var total = await countQuery.CountAsync();

                    return new PagedResponse<T>(fetched.Take(paginationParams.PageSize).ToList(), total, 1, paginationParams.PageSize);
                }

                // For subsequent pages (> 1)
                IQueryable<T> countLater = _dbSet.AsNoTracking();
                if (predicate != null) countLater = countLater.Where(predicate);
                var totalCount = await countLater.CountAsync();

                var items = await query
                    .Skip((paginationParams.PageNumber - 1) * paginationParams.PageSize)
                    .Take(paginationParams.PageSize)
                    .ToListAsync();

                return new PagedResponse<T>(items, totalCount, paginationParams.PageNumber, paginationParams.PageSize);
            }
            catch (InvalidOperationException) when (includes != null && includes.Any())
            {
                IQueryable<T> fallbackQuery = _dbSet.AsNoTracking();
                if (predicate != null) fallbackQuery = fallbackQuery.Where(predicate);
                if (orderBy != null) fallbackQuery = orderBy(fallbackQuery);

                var totalCount = await fallbackQuery.CountAsync();
                var items = await fallbackQuery
                    .Skip((paginationParams.PageNumber - 1) * paginationParams.PageSize)
                    .Take(paginationParams.PageSize)
                    .ToListAsync();

                return new PagedResponse<T>(items, totalCount, paginationParams.PageNumber, paginationParams.PageSize);
            }
        }

        public virtual async Task<bool> AnyAsync(Expression<Func<T, bool>> predicate)
        {
            return await _dbSet.AnyAsync(predicate);
        }

        public virtual async Task<int> CountAsync(Expression<Func<T, bool>>? predicate = null)
        {
            if (predicate != null)
            {
                return await _dbSet.CountAsync(predicate);
            }
            return await _dbSet.CountAsync();
        }

        public virtual async Task<T> AddAsync(T entity)
        {
            await _dbSet.AddAsync(entity);
            return entity;
        }

        public virtual async Task<IEnumerable<T>> AddRangeAsync(IEnumerable<T> entities)
        {
            await _dbSet.AddRangeAsync(entities);
            return entities;
        }

        public virtual Task UpdateAsync(T entity)
        {
            var local = _dbSet.Local.FirstOrDefault(e => e.Id == entity.Id);
            if (local != null && !ReferenceEquals(local, entity))
            {
                _context.Entry(local).State = EntityState.Detached;
            }

            var entry = _context.Entry(entity);
            if (entry.State == EntityState.Detached)
            {
                _dbSet.Attach(entity);
            }
            entry.State = EntityState.Modified;
            return Task.CompletedTask;
        }

        public virtual Task DeleteAsync(T entity)
        {
            _dbSet.Remove(entity);
            return Task.CompletedTask;
        }

        public virtual Task DeleteRangeAsync(IEnumerable<T> entities)
        {
            _dbSet.RemoveRange(entities);
            return Task.CompletedTask;
        }
    }
}
