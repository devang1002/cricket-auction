using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using CricketHeroes.Application.Common;
using CricketHeroes.Application.DTOs;
using CricketHeroes.Application.Interfaces;
using CricketHeroes.Domain.Entities;
using Microsoft.Extensions.Caching.Memory;

namespace CricketHeroes.Infrastructure.Services
{
    public class RankingService : IRankingService
    {
        private readonly IUnitOfWork _uow;
        private readonly IAuditLogService _auditLog;

        public RankingService(IUnitOfWork uow, IAuditLogService auditLog)
        {
            _uow = uow;
            _auditLog = auditLog;
        }

        public async Task<ApiResponse<List<PlayerRankingDto>>> GetRankingsAsync(string category, string format, CancellationToken ct = default)
        {
            var rankings = await _uow.Repository<PlayerRanking>().Query(asNoTracking: true)
                .Include(r => r.Player).ThenInclude(p => p.Country)
                .Include(r => r.Player).ThenInclude(p => p.CareerStats)
                .Where(r => r.Category == category && r.Format == format)
                .OrderBy(r => r.Rank)
                .ToListAsync(ct);

            var dtos = rankings.Select(r =>
            {
                var stat = r.Player.CareerStats.FirstOrDefault(s => s.Format == format);
                return new PlayerRankingDto
                {
                    Id = r.Id,
                    PlayerId = r.PlayerId,
                    PlayerName = r.Player.FullName,
                    PlayerImage = r.Player.ProfileImage,
                    CountryName = r.Player.Country?.Name,
                    CountryFlagImage = r.Player.Country?.FlagImage,
                    Category = r.Category,
                    Format = r.Format,
                    Rank = r.Rank,
                    Rating = r.Rating,
                    PreviousRank = r.PreviousRank,
                    Matches = stat?.Matches ?? 0,
                    Runs = stat?.Runs ?? 0,
                    Wickets = stat?.Wickets ?? 0,
                    Average = stat?.BattingAverage ?? 0,
                    StrikeRate = stat?.BattingStrikeRate ?? 0,
                    UpdatedAt = r.UpdatedAt
                };
            }).ToList();

            return ApiResponse<List<PlayerRankingDto>>.Ok(dtos);
        }

        public async Task<ApiResponse<bool>> UpdateRankingsAsync(List<UpdateRankingDto> rankings, int? userId = null, CancellationToken ct = default)
        {
            var repo = _uow.Repository<PlayerRanking>();
            foreach (var req in rankings)
            {
                var existing = await repo.Query(asNoTracking: false)
                    .FirstOrDefaultAsync(r => r.PlayerId == req.PlayerId && r.Category == req.Category && r.Format == req.Format, ct);

                if (existing != null)
                {
                    existing.PreviousRank = existing.Rank;
                    existing.Rank = req.Rank;
                    existing.Rating = req.Rating;
                    existing.UpdatedAt = DateTime.UtcNow;
                }
                else
                {
                    await repo.AddAsync(new PlayerRanking
                    {
                        PlayerId = req.PlayerId,
                        Category = req.Category,
                        Format = req.Format,
                        Rank = req.Rank,
                        Rating = req.Rating,
                        PreviousRank = req.PreviousRank,
                        UpdatedAt = DateTime.UtcNow
                    }, ct);
                }
            }

            await _uow.SaveChangesAsync(ct);
            await _auditLog.LogActionAsync(userId, "Update", "Rankings", null, null, $"Updated {rankings.Count} player ranking entries", null, ct);

            return ApiResponse<bool>.Ok(true, "Rankings updated successfully.");
        }
    }

    public class AchievementService : IAchievementService
    {
        private readonly IUnitOfWork _uow;
        private readonly IAuditLogService _auditLog;

        public AchievementService(IUnitOfWork uow, IAuditLogService auditLog)
        {
            _uow = uow;
            _auditLog = auditLog;
        }

        public async Task<ApiResponse<List<PlayerAchievementDto>>> GetPlayerAchievementsAsync(int playerId, CancellationToken ct = default)
        {
            var achievements = await _uow.Repository<PlayerAchievement>().Query(asNoTracking: true)
                .Include(a => a.Player)
                .Where(a => a.PlayerId == playerId)
                .OrderByDescending(a => a.AchievementDate)
                .ToListAsync(ct);

            var dtos = achievements.Select(a => new PlayerAchievementDto
            {
                Id = a.Id,
                PlayerId = a.PlayerId,
                PlayerName = a.Player.FullName,
                Title = a.Title,
                Description = a.Description,
                AchievementDate = a.AchievementDate,
                Tournament = a.Tournament,
                Image = a.Image,
                Category = a.Category
            }).ToList();

            return ApiResponse<List<PlayerAchievementDto>>.Ok(dtos);
        }

        public async Task<ApiResponse<PlayerAchievementDto>> CreateAchievementAsync(CreateAchievementDto request, int? userId = null, CancellationToken ct = default)
        {
            var item = new PlayerAchievement
            {
                PlayerId = request.PlayerId,
                Title = request.Title.Trim(),
                Description = request.Description,
                AchievementDate = request.AchievementDate,
                Tournament = request.Tournament,
                Image = request.Image,
                Category = request.Category,
                CreatedAt = DateTime.UtcNow
            };

            await _uow.Repository<PlayerAchievement>().AddAsync(item, ct);
            await _uow.SaveChangesAsync(ct);

            await _auditLog.LogActionAsync(userId, "Create", "Achievement", item.Id.ToString(), null, $"Added achievement {item.Title}", null, ct);

            return ApiResponse<PlayerAchievementDto>.Ok(new PlayerAchievementDto { Id = item.Id, Title = item.Title }, "Achievement created successfully");
        }

        public async Task<ApiResponse<bool>> DeleteAchievementAsync(int id, int? userId = null, CancellationToken ct = default)
        {
            var item = await _uow.Repository<PlayerAchievement>().Query(asNoTracking: false).FirstOrDefaultAsync(a => a.Id == id, ct);
            if (item == null) return ApiResponse<bool>.Fail("Achievement not found.");

            _uow.Repository<PlayerAchievement>().Remove(item);
            await _uow.SaveChangesAsync(ct);

            await _auditLog.LogActionAsync(userId, "Delete", "Achievement", id.ToString(), null, $"Deleted achievement {item.Title}", null, ct);

            return ApiResponse<bool>.Ok(true, "Achievement deleted successfully.");
        }
    }

    public class RecordService : IRecordService
    {
        private readonly IUnitOfWork _uow;
        private readonly IAuditLogService _auditLog;

        public RecordService(IUnitOfWork uow, IAuditLogService auditLog)
        {
            _uow = uow;
            _auditLog = auditLog;
        }

        public async Task<ApiResponse<List<CricketRecordDto>>> GetRecordsAsync(string? category, string? format, CancellationToken ct = default)
        {
            var query = _uow.Repository<CricketRecord>().Query(asNoTracking: true)
                .Include(r => r.Player)
                .Include(r => r.Team)
                .AsQueryable();

            if (!string.IsNullOrWhiteSpace(category) && category != "ALL")
            {
                query = query.Where(r => r.Category == category);
            }

            if (!string.IsNullOrWhiteSpace(format) && format != "ALL")
            {
                query = query.Where(r => r.Format == format);
            }

            var records = await query.OrderBy(r => r.Category).ThenBy(r => r.Title).ToListAsync(ct);

            var dtos = records.Select(r => new CricketRecordDto
            {
                Id = r.Id,
                Category = r.Category,
                Title = r.Title,
                Format = r.Format,
                RecordHolder = r.RecordHolder,
                RecordValue = r.RecordValue,
                PlayerId = r.PlayerId,
                PlayerName = r.Player?.DisplayName,
                TeamId = r.TeamId,
                TeamName = r.Team?.TeamName,
                Description = r.Description,
                AchievedDate = r.AchievedDate
            }).ToList();

            return ApiResponse<List<CricketRecordDto>>.Ok(dtos);
        }

        public async Task<ApiResponse<CricketRecordDto>> CreateRecordAsync(CreateRecordDto request, int? userId = null, CancellationToken ct = default)
        {
            var rec = new CricketRecord
            {
                Category = request.Category,
                Title = request.Title.Trim(),
                Format = request.Format,
                RecordHolder = request.RecordHolder.Trim(),
                RecordValue = request.RecordValue.Trim(),
                PlayerId = request.PlayerId,
                TeamId = request.TeamId,
                Description = request.Description,
                AchievedDate = request.AchievedDate,
                CreatedAt = DateTime.UtcNow
            };

            await _uow.Repository<CricketRecord>().AddAsync(rec, ct);
            await _uow.SaveChangesAsync(ct);

            await _auditLog.LogActionAsync(userId, "Create", "Record", rec.Id.ToString(), null, $"Created cricket record {rec.Title}", null, ct);

            return ApiResponse<CricketRecordDto>.Ok(new CricketRecordDto { Id = rec.Id, Title = rec.Title }, "Record created successfully");
        }

        public async Task<ApiResponse<bool>> DeleteRecordAsync(int id, int? userId = null, CancellationToken ct = default)
        {
            var rec = await _uow.Repository<CricketRecord>().Query(asNoTracking: false).FirstOrDefaultAsync(r => r.Id == id, ct);
            if (rec == null) return ApiResponse<bool>.Fail("Record not found.");

            _uow.Repository<CricketRecord>().Remove(rec);
            await _uow.SaveChangesAsync(ct);

            await _auditLog.LogActionAsync(userId, "Delete", "Record", id.ToString(), null, $"Deleted record {rec.Title}", null, ct);

            return ApiResponse<bool>.Ok(true, "Record deleted successfully.");
        }
    }

    public class NewsService : INewsService
    {
        private readonly IUnitOfWork _uow;
        private readonly IAuditLogService _auditLog;

        public NewsService(IUnitOfWork uow, IAuditLogService auditLog)
        {
            _uow = uow;
            _auditLog = auditLog;
        }

        public async Task<ApiResponse<PagedResponse<NewsDto>>> GetNewsAsync(PaginationParams pagination, string? category, CancellationToken ct = default)
        {
            var query = _uow.Repository<News>().Query(asNoTracking: true).Where(n => n.IsActive);

            if (!string.IsNullOrWhiteSpace(pagination.Search))
            {
                var s = pagination.Search.Trim().ToLower();
                query = query.Where(n => n.Title.ToLower().Contains(s) || (n.Summary != null && n.Summary.ToLower().Contains(s)));
            }

            if (!string.IsNullOrWhiteSpace(category) && category != "ALL")
            {
                query = query.Where(n => n.Category == category);
            }

            var totalCount = await query.CountAsync(ct);
            var newsList = await query
                .OrderByDescending(n => n.PublishedDate)
                .Skip((pagination.PageNumber - 1) * pagination.PageSize)
                .Take(pagination.PageSize)
                .ToListAsync(ct);

            var dtos = newsList.Select(n => new NewsDto
            {
                Id = n.Id,
                Title = n.Title,
                Slug = n.Slug,
                Summary = n.Summary,
                Content = n.Content,
                FeaturedImage = n.FeaturedImage,
                Category = n.Category,
                Author = n.Author,
                PublishedDate = n.PublishedDate,
                Status = n.Status,
                ViewsCount = n.ViewsCount,
                IsActive = n.IsActive
            }).ToList();

            return ApiResponse<PagedResponse<NewsDto>>.Ok(
                new PagedResponse<NewsDto>(dtos, totalCount, pagination.PageNumber, pagination.PageSize)
            );
        }

        public async Task<ApiResponse<NewsDto>> GetNewsBySlugAsync(string slug, CancellationToken ct = default)
        {
            var news = await _uow.Repository<News>().Query(asNoTracking: false).FirstOrDefaultAsync(n => n.Slug == slug, ct);
            if (news == null) return ApiResponse<NewsDto>.Fail("Article not found.");

            news.ViewsCount += 1;
            await _uow.SaveChangesAsync(ct);

            return ApiResponse<NewsDto>.Ok(new NewsDto
            {
                Id = news.Id,
                Title = news.Title,
                Slug = news.Slug,
                Summary = news.Summary,
                Content = news.Content,
                FeaturedImage = news.FeaturedImage,
                Category = news.Category,
                Author = news.Author,
                PublishedDate = news.PublishedDate,
                Status = news.Status,
                ViewsCount = news.ViewsCount,
                IsActive = news.IsActive
            });
        }

        public async Task<ApiResponse<NewsDto>> CreateNewsAsync(CreateNewsDto request, int? userId = null, CancellationToken ct = default)
        {
            string slug = string.IsNullOrWhiteSpace(request.Slug) 
                ? request.Title.Trim().ToLower().Replace(" ", "-").Replace("?", "").Replace("!", "") 
                : request.Slug.Trim();

            var news = new News
            {
                Title = request.Title.Trim(),
                Slug = slug,
                Summary = request.Summary,
                Content = request.Content,
                FeaturedImage = request.FeaturedImage,
                Category = request.Category,
                Author = string.IsNullOrWhiteSpace(request.Author) ? "Cricket Heroes Editorial" : request.Author,
                PublishedDate = DateTime.UtcNow,
                Status = request.Status,
                IsActive = request.IsActive,
                CreatedAt = DateTime.UtcNow
            };

            await _uow.Repository<News>().AddAsync(news, ct);
            await _uow.SaveChangesAsync(ct);

            await _auditLog.LogActionAsync(userId, "Create", "News", news.Id.ToString(), null, $"Published news article {news.Title}", null, ct);

            return ApiResponse<NewsDto>.Ok(new NewsDto { Id = news.Id, Title = news.Title, Slug = news.Slug }, "News created successfully");
        }

        public async Task<ApiResponse<NewsDto>> UpdateNewsAsync(int id, UpdateNewsDto request, int? userId = null, CancellationToken ct = default)
        {
            var news = await _uow.Repository<News>().Query(asNoTracking: false).FirstOrDefaultAsync(n => n.Id == id, ct);
            if (news == null) return ApiResponse<NewsDto>.Fail("News not found.");

            news.Title = request.Title.Trim();
            if (!string.IsNullOrWhiteSpace(request.Slug)) news.Slug = request.Slug.Trim();
            news.Summary = request.Summary;
            news.Content = request.Content;
            news.FeaturedImage = request.FeaturedImage;
            news.Category = request.Category;
            news.Author = request.Author;
            news.Status = request.Status;
            news.IsActive = request.IsActive;
            news.UpdatedAt = DateTime.UtcNow;

            await _uow.SaveChangesAsync(ct);

            await _auditLog.LogActionAsync(userId, "Update", "News", news.Id.ToString(), null, $"Updated news article {news.Title}", null, ct);

            return ApiResponse<NewsDto>.Ok(new NewsDto { Id = news.Id, Title = news.Title, Slug = news.Slug }, "News updated successfully");
        }

        public async Task<ApiResponse<bool>> DeleteNewsAsync(int id, int? userId = null, CancellationToken ct = default)
        {
            var news = await _uow.Repository<News>().Query(asNoTracking: false).FirstOrDefaultAsync(n => n.Id == id, ct);
            if (news == null) return ApiResponse<bool>.Fail("News not found.");

            _uow.Repository<News>().Remove(news);
            await _uow.SaveChangesAsync(ct);

            await _auditLog.LogActionAsync(userId, "Delete", "News", id.ToString(), null, $"Deleted news article {news.Title}", null, ct);

            return ApiResponse<bool>.Ok(true, "News deleted successfully.");
        }
    }

    public class FavoriteService : IFavoriteService
    {
        private readonly IUnitOfWork _uow;

        public FavoriteService(IUnitOfWork uow)
        {
            _uow = uow;
        }

        public async Task<ApiResponse<List<PlayerDto>>> GetFavoritesAsync(int userId, CancellationToken ct = default)
        {
            var favs = await _uow.Repository<FavoritePlayer>().Query(asNoTracking: true)
                .Include(f => f.Player).ThenInclude(p => p.Country)
                .Include(f => f.Player).ThenInclude(p => p.HeroScore)
                .Include(f => f.Player).ThenInclude(p => p.CareerStats)
                .Where(f => f.UserId == userId)
                .Select(f => f.Player)
                .ToListAsync(ct);

            var dtos = favs.Select(p => new PlayerDto
            {
                Id = p.Id,
                FullName = p.FullName,
                DisplayName = p.DisplayName,
                CountryName = p.Country?.Name,
                CountryFlagImage = p.Country?.FlagImage,
                ProfileImage = p.ProfileImage,
                PlayingRole = p.PlayingRole,
                TotalRuns = p.CareerStats.Sum(s => s.Runs),
                TotalWickets = p.CareerStats.Sum(s => s.Wickets),
                HeroScore = p.HeroScore?.TotalScore ?? 50.0m,
                PerformanceLevel = p.HeroScore?.PerformanceLevel ?? "Standard",
                RecentForm = p.HeroScore?.RecentForm ?? "Steady",
                IsFavorited = true
            }).ToList();

            return ApiResponse<List<PlayerDto>>.Ok(dtos);
        }

        public async Task<ApiResponse<bool>> AddFavoriteAsync(int userId, int playerId, CancellationToken ct = default)
        {
            var repo = _uow.Repository<FavoritePlayer>();
            var exists = await repo.AnyAsync(f => f.UserId == userId && f.PlayerId == playerId, ct);
            if (!exists)
            {
                await repo.AddAsync(new FavoritePlayer { UserId = userId, PlayerId = playerId }, ct);
                await _uow.SaveChangesAsync(ct);
            }
            return ApiResponse<bool>.Ok(true, "Player added to favorites.");
        }

        public async Task<ApiResponse<bool>> RemoveFavoriteAsync(int userId, int playerId, CancellationToken ct = default)
        {
            var repo = _uow.Repository<FavoritePlayer>();
            var item = await repo.Query(asNoTracking: false).FirstOrDefaultAsync(f => f.UserId == userId && f.PlayerId == playerId, ct);
            if (item != null)
            {
                repo.Remove(item);
                await _uow.SaveChangesAsync(ct);
            }
            return ApiResponse<bool>.Ok(true, "Player removed from favorites.");
        }

        public async Task<ApiResponse<bool>> FollowPlayerAsync(int userId, int playerId, CancellationToken ct = default)
        {
            var repo = _uow.Repository<FollowedPlayer>();
            var exists = await repo.AnyAsync(f => f.UserId == userId && f.PlayerId == playerId, ct);
            if (!exists)
            {
                await repo.AddAsync(new FollowedPlayer { UserId = userId, PlayerId = playerId }, ct);
                await _uow.SaveChangesAsync(ct);
            }
            return ApiResponse<bool>.Ok(true, "Now following player.");
        }

        public async Task<ApiResponse<bool>> UnfollowPlayerAsync(int userId, int playerId, CancellationToken ct = default)
        {
            var repo = _uow.Repository<FollowedPlayer>();
            var item = await repo.Query(asNoTracking: false).FirstOrDefaultAsync(f => f.UserId == userId && f.PlayerId == playerId, ct);
            if (item != null)
            {
                repo.Remove(item);
                await _uow.SaveChangesAsync(ct);
            }
            return ApiResponse<bool>.Ok(true, "Unfollowed player.");
        }
    }

    public class NotificationService : INotificationService
    {
        private readonly IUnitOfWork _uow;

        public NotificationService(IUnitOfWork uow)
        {
            _uow = uow;
        }

        public async Task<ApiResponse<List<NotificationDto>>> GetUserNotificationsAsync(int userId, CancellationToken ct = default)
        {
            var notifs = await _uow.Repository<Notification>().Query(asNoTracking: true)
                .Where(n => n.UserId == userId || n.UserId == null)
                .OrderByDescending(n => n.CreatedAt)
                .Take(30)
                .ToListAsync(ct);

            var dtos = notifs.Select(n => new NotificationDto
            {
                Id = n.Id,
                UserId = n.UserId,
                Title = n.Title,
                Message = n.Message,
                Type = n.Type,
                TargetUrl = n.TargetUrl,
                IsRead = n.IsRead,
                CreatedAt = n.CreatedAt
            }).ToList();

            return ApiResponse<List<NotificationDto>>.Ok(dtos);
        }

        public async Task<ApiResponse<bool>> MarkAsReadAsync(int id, int userId, CancellationToken ct = default)
        {
            var item = await _uow.Repository<Notification>().Query(asNoTracking: false)
                .FirstOrDefaultAsync(n => n.Id == id && (n.UserId == userId || n.UserId == null), ct);
            if (item != null)
            {
                item.IsRead = true;
                await _uow.SaveChangesAsync(ct);
            }
            return ApiResponse<bool>.Ok(true, "Notification marked as read.");
        }

        public async Task<ApiResponse<bool>> MarkAllAsReadAsync(int userId, CancellationToken ct = default)
        {
            var items = await _uow.Repository<Notification>().Query(asNoTracking: false)
                .Where(n => (n.UserId == userId || n.UserId == null) && !n.IsRead)
                .ToListAsync(ct);

            foreach (var n in items)
            {
                n.IsRead = true;
            }
            await _uow.SaveChangesAsync(ct);

            return ApiResponse<bool>.Ok(true, "All notifications marked as read.");
        }

        public async Task CreateNotificationAsync(int? userId, string title, string message, string type, string? targetUrl = null, CancellationToken ct = default)
        {
            var notif = new Notification
            {
                UserId = userId,
                Title = title,
                Message = message,
                Type = type,
                TargetUrl = targetUrl,
                IsRead = false,
                CreatedAt = DateTime.UtcNow
            };
            await _uow.Repository<Notification>().AddAsync(notif, ct);
            await _uow.SaveChangesAsync(ct);
        }
    }

    public class DashboardService : IDashboardService
    {
        private readonly IUnitOfWork _uow;
        private readonly IMemoryCache _cache;

        public DashboardService(IUnitOfWork uow, IMemoryCache cache)
        {
            _uow = uow;
            _cache = cache;
        }

        public async Task<ApiResponse<DashboardSummaryDto>> GetDashboardSummaryAsync(CancellationToken ct = default)
        {
            const string cacheKey = "cricketheroes_dashboard_summary";
            if (_cache.TryGetValue(cacheKey, out DashboardSummaryDto? cached) && cached != null)
            {
                return ApiResponse<DashboardSummaryDto>.Ok(cached);
            }

            int totalPlayers = await _uow.Repository<Player>().CountAsync(p => p.IsActive, ct);
            int totalTeams = await _uow.Repository<Team>().CountAsync(t => t.IsActive, ct);
            int totalMatches = await _uow.Repository<Match>().CountAsync(null, ct);
            int totalTournaments = await _uow.Repository<Tournament>().CountAsync(t => t.IsActive, ct);
            int activeUsers = await _uow.Repository<User>().CountAsync(u => u.IsActive, ct);

            // Fast top players retrieval without full database table scans
            var topRunStats = await _uow.Repository<PlayerCareerStat>().Query(asNoTracking: true)
                .OrderByDescending(s => s.Runs)
                .Take(10)
                .ToListAsync(ct);

            var topWicketStats = await _uow.Repository<PlayerCareerStat>().Query(asNoTracking: true)
                .OrderByDescending(s => s.Wickets)
                .Take(10)
                .ToListAsync(ct);

            var topHeroStats = await _uow.Repository<HeroScore>().Query(asNoTracking: true)
                .OrderByDescending(h => h.TotalScore)
                .Take(10)
                .ToListAsync(ct);

            var targetPlayerIds = topRunStats.Select(s => s.PlayerId)
                .Concat(topWicketStats.Select(s => s.PlayerId))
                .Concat(topHeroStats.Select(h => h.PlayerId))
                .Distinct()
                .Take(25)
                .ToList();

            var players = await _uow.Repository<Player>().Query(asNoTracking: true)
                .Where(p => targetPlayerIds.Contains(p.Id) && p.IsActive)
                .Take(25)
                .ToListAsync(ct);

            var pagePlayerIds = players.Select(p => p.Id).ToList();
            var heroScoresMap = (await _uow.Repository<HeroScore>().Query(asNoTracking: true)
                .Where(h => pagePlayerIds.Contains(h.PlayerId))
                .ToListAsync(ct))
                .GroupBy(h => h.PlayerId)
                .ToDictionary(g => g.Key, g => g.First());

            var statsMap = (await _uow.Repository<PlayerCareerStat>().Query(asNoTracking: true)
                .Where(cs => pagePlayerIds.Contains(cs.PlayerId))
                .ToListAsync(ct))
                .GroupBy(cs => cs.PlayerId)
                .ToDictionary(g => g.Key, g => g.ToList());

            var countryIds = players.Where(p => p.CountryId.HasValue).Select(p => p.CountryId!.Value).Distinct().ToList();
            var countriesMap = (await _uow.Repository<Country>().Query(asNoTracking: true)
                .Where(c => countryIds.Contains(c.Id))
                .Select(c => new { c.Id, c.Name, c.Code, c.FlagImage })
                .ToListAsync(ct))
                .ToDictionary(c => c.Id);

            foreach (var p in players)
            {
                if (countriesMap.TryGetValue(p.CountryId ?? 0, out var c))
                {
                    p.Country = new Country { Id = c.Id, Name = c.Name, Code = c.Code, FlagImage = c.FlagImage };
                }
                if (heroScoresMap.TryGetValue(p.Id, out var hs))
                {
                    p.HeroScore = hs;
                }
                if (statsMap.TryGetValue(p.Id, out var csList))
                {
                    p.CareerStats = csList;
                }
            }

            var topRuns = players.OrderByDescending(p => p.CareerStats.Sum(s => s.Runs)).Take(5).Select(MapPlayerDto).ToList();
            var topWickets = players.OrderByDescending(p => p.CareerStats.Sum(s => s.Wickets)).Take(5).Select(MapPlayerDto).ToList();
            var popular = players.OrderByDescending(p => p.HeroScore != null ? p.HeroScore.TotalScore : 0).Take(6).Select(MapPlayerDto).ToList();
            var trending = players.Take(6).Select(MapPlayerDto).ToList();

            var matches = await _uow.Repository<Match>().Query(asNoTracking: true)
                .OrderByDescending(m => m.MatchDate)
                .Take(10)
                .ToListAsync(ct);

            var teamIds = matches.SelectMany(m => new[] { m.Team1Id, m.Team2Id, m.WinnerTeamId ?? 0 }).Where(id => id > 0).Distinct().ToList();
            var teamsMap = teamIds.Count > 0
                ? (await _uow.Repository<Team>().Query(asNoTracking: true).Where(t => teamIds.Contains(t.Id)).ToListAsync(ct)).ToDictionary(t => t.Id)
                : new();

            var trnIds = matches.Where(m => m.TournamentId.HasValue).Select(m => m.TournamentId!.Value).Distinct().ToList();
            var trnMap = trnIds.Count > 0
                ? (await _uow.Repository<Tournament>().Query(asNoTracking: true).Where(t => trnIds.Contains(t.Id)).ToListAsync(ct)).ToDictionary(t => t.Id)
                : new();

            var mIds = matches.Select(m => m.Id).ToList();
            var innings = mIds.Count > 0
                ? await _uow.Repository<MatchInnings>().Query(asNoTracking: true).Where(i => mIds.Contains(i.MatchId)).ToListAsync(ct)
                : new List<MatchInnings>();
            var inningsMap = innings.GroupBy(i => i.MatchId).ToDictionary(g => g.Key, g => g.ToList());

            foreach (var m in matches)
            {
                if (teamsMap.TryGetValue(m.Team1Id, out var t1)) m.Team1 = t1;
                if (teamsMap.TryGetValue(m.Team2Id, out var t2)) m.Team2 = t2;
                if (m.WinnerTeamId.HasValue && teamsMap.TryGetValue(m.WinnerTeamId.Value, out var wt)) m.WinnerTeam = wt;
                if (m.TournamentId.HasValue && trnMap.TryGetValue(m.TournamentId.Value, out var trn)) m.Tournament = trn;
                if (inningsMap.TryGetValue(m.Id, out var innList)) m.Innings = innList;
            }

            var liveMatches = matches.Where(m => m.Status == "Live").Select(MapMatchDto).ToList();
            var recentMatches = matches.Where(m => m.Status == "Completed").Take(6).Select(MapMatchDto).ToList();
            var upcomingMatches = matches.Where(m => m.Status == "Upcoming").Take(6).Select(MapMatchDto).ToList();

            var news = await _uow.Repository<News>().Query(asNoTracking: true)
                .Where(n => n.IsActive)
                .OrderByDescending(n => n.PublishedDate)
                .Take(4)
                .Select(n => new NewsDto
                {
                    Id = n.Id,
                    Title = n.Title,
                    Slug = n.Slug,
                    Summary = n.Summary,
                    FeaturedImage = n.FeaturedImage,
                    Category = n.Category,
                    PublishedDate = n.PublishedDate
                }).ToListAsync(ct);

            var runsChart = topRuns.Select(p => new ChartDataPointDto
            {
                Label = p.DisplayName,
                Value1 = p.TotalRuns,
                Value2 = p.TotalHundreds,
                Category = p.CountryName
            }).ToList();

            var wicketsChart = topWickets.Select(p => new ChartDataPointDto
            {
                Label = p.DisplayName,
                Value1 = p.TotalWickets,
                Value2 = p.HeroScore,
                Category = p.CountryName
            }).ToList();

            var summary = new DashboardSummaryDto
            {
                TotalPlayers = totalPlayers,
                TotalTeams = totalTeams,
                TotalMatches = totalMatches,
                TotalTournaments = totalTournaments,
                ActiveUsers = activeUsers,
                TopRunScorers = topRuns,
                TopWicketTakers = topWickets,
                PopularHeroes = popular,
                TrendingPlayers = trending,
                LiveMatches = liveMatches,
                RecentMatches = recentMatches,
                UpcomingMatches = upcomingMatches,
                LatestNews = news,
                RunsComparisonChart = runsChart,
                WicketsComparisonChart = wicketsChart
            };

            _cache.Set(cacheKey, summary, TimeSpan.FromSeconds(30));
            return ApiResponse<DashboardSummaryDto>.Ok(summary);
        }

        private static PlayerDto MapPlayerDto(Player p)
        {
            return new PlayerDto
            {
                Id = p.Id,
                FullName = p.FullName,
                DisplayName = p.DisplayName,
                CountryName = p.Country?.Name,
                CountryCode = p.Country?.Code,
                CountryFlagImage = p.Country?.FlagImage,
                ProfileImage = p.ProfileImage,
                PlayingRole = p.PlayingRole,
                TotalRuns = p.CareerStats.Sum(s => s.Runs),
                TotalWickets = p.CareerStats.Sum(s => s.Wickets),
                TotalHundreds = p.CareerStats.Sum(s => s.Hundreds),
                TotalFifties = p.CareerStats.Sum(s => s.Fifties),
                HeroScore = p.HeroScore?.TotalScore ?? 50.0m,
                PerformanceLevel = p.HeroScore?.PerformanceLevel ?? "Standard",
                RecentForm = p.HeroScore?.RecentForm ?? "Steady"
            };
        }

        private static MatchDto MapMatchDto(Match m)
        {
            var t1Inn = m.Innings?.FirstOrDefault(i => i.BattingTeamId == m.Team1Id);
            var t2Inn = m.Innings?.FirstOrDefault(i => i.BattingTeamId == m.Team2Id);

            if (t1Inn == null && t2Inn == null)
            {
                t1Inn = m.Innings?.FirstOrDefault(i => i.InningsNumber == 1);
                t2Inn = m.Innings?.FirstOrDefault(i => i.InningsNumber == 2);
            }

            int? currentBattingTeamId = null;
            if (m.Status == "Live" && m.Innings != null)
            {
                var activeInn = m.Innings.FirstOrDefault(i => !i.IsCompleted) ?? m.Innings.OrderByDescending(i => i.InningsNumber).FirstOrDefault();
                currentBattingTeamId = activeInn?.BattingTeamId;
            }

            return new MatchDto
            {
                Id = m.Id,
                TournamentName = m.Tournament?.TournamentName,
                MatchType = m.MatchType,
                Team1Id = m.Team1Id,
                Team1Name = m.Team1?.TeamName ?? $"Team {m.Team1Id}",
                Team1ShortName = m.Team1?.ShortName ?? "T1",
                Team1Logo = m.Team1?.TeamLogo,
                Team2Id = m.Team2Id,
                Team2Name = m.Team2?.TeamName ?? $"Team {m.Team2Id}",
                Team2ShortName = m.Team2?.ShortName ?? "T2",
                Team2Logo = m.Team2?.TeamLogo,
                Venue = m.Venue,
                MatchDate = m.MatchDate,
                StartTime = m.StartTime,
                Status = m.Status,
                CurrentBattingTeamId = currentBattingTeamId,
                ResultSummary = m.ResultSummary,
                WinnerTeamName = m.WinnerTeam?.TeamName,
                Team1ScoreSummary = t1Inn != null && m.Status != "Scheduled" && m.Status != "Upcoming" ? $"{t1Inn.TotalRuns}/{t1Inn.Wickets} ({t1Inn.Overs.ToString("0.#")} ov)" : null,
                Team2ScoreSummary = t2Inn != null && m.Status != "Scheduled" && m.Status != "Upcoming" ? $"{t2Inn.TotalRuns}/{t2Inn.Wickets} ({t2Inn.Overs.ToString("0.#")} ov)" : null
            };
        }
    }

    public class SearchService : ISearchService
    {
        private readonly IUnitOfWork _uow;

        public SearchService(IUnitOfWork uow)
        {
            _uow = uow;
        }

        public async Task<ApiResponse<GlobalSearchResultDto>> SearchAsync(string query, CancellationToken ct = default)
        {
            if (string.IsNullOrWhiteSpace(query))
            {
                return ApiResponse<GlobalSearchResultDto>.Ok(new GlobalSearchResultDto());
            }

            var q = query.Trim().ToLower();

            var players = await _uow.Repository<Player>().Query(asNoTracking: true)
                .Include(p => p.Country)
                .Include(p => p.HeroScore)
                .Include(p => p.CareerStats)
                .Where(p => p.IsActive && (p.FullName.ToLower().Contains(q) || p.DisplayName.ToLower().Contains(q)))
                .Take(8)
                .Select(p => new PlayerDto
                {
                    Id = p.Id,
                    FullName = p.FullName,
                    DisplayName = p.DisplayName,
                    CountryName = p.Country != null ? p.Country.CountryName : null,
                    CountryFlagImage = p.Country != null ? p.Country.FlagImage : null,
                    ProfileImage = p.ProfileImage,
                    PlayingRole = p.PlayingRole,
                    HeroScore = p.HeroScore != null ? p.HeroScore.TotalScore : 50.0m
                }).ToListAsync(ct);

            var teams = await _uow.Repository<Team>().Query(asNoTracking: true)
                .Where(t => t.IsActive && (t.TeamName.ToLower().Contains(q) || t.ShortName.ToLower().Contains(q)))
                .Take(6)
                .Select(t => new TeamDto
                {
                    Id = t.Id,
                    TeamName = t.TeamName,
                    ShortName = t.ShortName,
                    TeamLogo = t.TeamLogo,
                    TeamType = t.TeamType
                }).ToListAsync(ct);

            var tournaments = await _uow.Repository<Tournament>().Query(asNoTracking: true)
                .Where(t => t.IsActive && (t.TournamentName.ToLower().Contains(q) || t.ShortName.ToLower().Contains(q)))
                .Take(6)
                .Select(t => new TournamentDto
                {
                    Id = t.Id,
                    TournamentName = t.TournamentName,
                    ShortName = t.ShortName,
                    Logo = t.Logo,
                    Format = t.Format
                }).ToListAsync(ct);

            var news = await _uow.Repository<News>().Query(asNoTracking: true)
                .Where(n => n.IsActive && (n.Title.ToLower().Contains(q) || (n.Summary != null && n.Summary.ToLower().Contains(q))))
                .Take(6)
                .Select(n => new NewsDto
                {
                    Id = n.Id,
                    Title = n.Title,
                    Slug = n.Slug,
                    Summary = n.Summary,
                    FeaturedImage = n.FeaturedImage,
                    PublishedDate = n.PublishedDate
                }).ToListAsync(ct);

            return ApiResponse<GlobalSearchResultDto>.Ok(new GlobalSearchResultDto
            {
                Players = players,
                Teams = teams,
                Tournaments = tournaments,
                News = news
            });
        }
    }

    public class SettingsService : ISettingsService
    {
        private readonly IUnitOfWork _uow;

        public SettingsService(IUnitOfWork uow)
        {
            _uow = uow;
        }

        public async Task<ApiResponse<List<AppSettingDto>>> GetSettingsAsync(CancellationToken ct = default)
        {
            var settings = await _uow.Repository<AppSetting>().GetAllAsync(ct);
            var dtos = settings.Select(s => new AppSettingDto
            {
                Id = s.Id,
                SettingKey = s.SettingKey,
                SettingValue = s.SettingValue,
                Description = s.Description,
                GroupName = s.GroupName
            }).ToList();

            return ApiResponse<List<AppSettingDto>>.Ok(dtos);
        }

        public async Task<ApiResponse<bool>> UpdateSettingAsync(string key, string value, CancellationToken ct = default)
        {
            var repo = _uow.Repository<AppSetting>();
            var s = await repo.Query(asNoTracking: false).FirstOrDefaultAsync(x => x.SettingKey == key, ct);
            if (s == null)
            {
                await repo.AddAsync(new AppSetting { SettingKey = key, SettingValue = value }, ct);
            }
            else
            {
                s.SettingValue = value;
                s.UpdatedAt = DateTime.UtcNow;
            }
            await _uow.SaveChangesAsync(ct);
            return ApiResponse<bool>.Ok(true, "Setting updated successfully.");
        }
    }

    public class AuditLogService : IAuditLogService
    {
        private readonly IUnitOfWork _uow;

        public AuditLogService(IUnitOfWork uow)
        {
            _uow = uow;
        }

        public async Task<ApiResponse<PagedResponse<AuditLogDto>>> GetAuditLogsAsync(PaginationParams pagination, string? module, CancellationToken ct = default)
        {
            var query = _uow.Repository<AuditLog>().Query(asNoTracking: true).Include(a => a.User).AsQueryable();

            if (!string.IsNullOrWhiteSpace(module) && module != "ALL")
            {
                query = query.Where(a => a.Module == module);
            }

            var total = await query.CountAsync(ct);
            var logs = await query
                .OrderByDescending(a => a.CreatedAt)
                .Skip((pagination.PageNumber - 1) * pagination.PageSize)
                .Take(pagination.PageSize)
                .ToListAsync(ct);

            var dtos = logs.Select(a => new AuditLogDto
            {
                Id = a.Id,
                UserId = a.UserId,
                UserName = a.User?.Name,
                Action = a.Action,
                Module = a.Module,
                RecordId = a.RecordId,
                OldValue = a.OldValue,
                NewValue = a.NewValue,
                IPAddress = a.IPAddress,
                CreatedAt = a.CreatedAt
            }).ToList();

            return ApiResponse<PagedResponse<AuditLogDto>>.Ok(new PagedResponse<AuditLogDto>(dtos, total, pagination.PageNumber, pagination.PageSize));
        }

        public async Task LogActionAsync(int? userId, string action, string module, string? recordId, string? oldValue, string? newValue, string? ipAddress, CancellationToken ct = default)
        {
            var log = new AuditLog
            {
                UserId = userId,
                Action = action,
                Module = module,
                RecordId = recordId,
                OldValue = oldValue,
                NewValue = newValue,
                IPAddress = ipAddress,
                CreatedAt = DateTime.UtcNow
            };
            await _uow.Repository<AuditLog>().AddAsync(log, ct);
            await _uow.SaveChangesAsync(ct);
        }
    }

    public class FileStorageService : IFileStorageService
    {
        public async Task<string> UploadFileAsync(Stream fileStream, string fileName, string folderName, CancellationToken ct = default)
        {
            var extension = Path.GetExtension(fileName);
            var safeName = $"{Guid.NewGuid()}{extension}";
            var uploadsDir = Path.Combine(Directory.GetCurrentDirectory(), "wwwroot", "uploads", folderName);

            if (!Directory.Exists(uploadsDir))
            {
                Directory.CreateDirectory(uploadsDir);
            }

            var filePath = Path.Combine(uploadsDir, safeName);
            using (var destinationStream = new FileStream(filePath, FileMode.Create))
            {
                await fileStream.CopyToAsync(destinationStream, ct);
            }

            return $"/uploads/{folderName}/{safeName}";
        }

        public Task<bool> DeleteFileAsync(string fileUrl, CancellationToken ct = default)
        {
            if (string.IsNullOrWhiteSpace(fileUrl)) return Task.FromResult(false);
            var relativePath = fileUrl.TrimStart('/');
            var fullPath = Path.Combine(Directory.GetCurrentDirectory(), "wwwroot", relativePath.Replace('/', Path.DirectorySeparatorChar));
            if (File.Exists(fullPath))
            {
                File.Delete(fullPath);
                return Task.FromResult(true);
            }
            return Task.FromResult(false);
        }
    }

    public class DatabaseCricketDataProvider : ICricketDataProvider
    {
        private readonly ILiveMatchService _liveService;
        private readonly IPlayerService _playerService;

        public DatabaseCricketDataProvider(ILiveMatchService liveService, IPlayerService playerService)
        {
            _liveService = liveService;
            _playerService = playerService;
        }

        public async Task<List<MatchDto>> GetLiveMatchesAsync(CancellationToken ct = default)
        {
            var res = await _liveService.GetLiveMatchesAsync(ct);
            return res.Data ?? new List<MatchDto>();
        }

        public async Task<LiveMatchStateDto?> GetScoreAsync(int matchId, CancellationToken ct = default)
        {
            var res = await _liveService.GetLiveStateAsync(matchId, ct);
            return res.Data;
        }

        public async Task<List<PlayerDto>> GetPlayersAsync(CancellationToken ct = default)
        {
            var res = await _playerService.GetPlayersAsync(new PaginationParams { PageSize = 100 }, null, null, null, null, null, null, ct);
            return res.Data?.Items ?? new List<PlayerDto>();
        }
    }
}
