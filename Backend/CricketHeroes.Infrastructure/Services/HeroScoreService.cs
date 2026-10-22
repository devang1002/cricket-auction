using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using CricketHeroes.Application.Common;
using CricketHeroes.Application.DTOs;
using CricketHeroes.Application.Interfaces;
using CricketHeroes.Domain.Entities;

namespace CricketHeroes.Infrastructure.Services
{
    public class HeroScoreService : IHeroScoreService
    {
        private readonly IUnitOfWork _uow;
        private readonly IAuditLogService _auditLog;

        public HeroScoreService(IUnitOfWork uow, IAuditLogService auditLog)
        {
            _uow = uow;
            _auditLog = auditLog;
        }

        public async Task<ApiResponse<PagedResponse<PlayerDto>>> GetHeroRankingsAsync(PaginationParams pagination, string? role, int? countryId, CancellationToken ct = default)
        {
            var query = _uow.Repository<Player>().Query(asNoTracking: true)
                .Include(p => p.Country)
                .Include(p => p.HeroScore)
                .Include(p => p.CareerStats)
                .Include(p => p.Followers)
                .Where(p => p.IsActive);

            if (!string.IsNullOrWhiteSpace(pagination.Search))
            {
                var s = pagination.Search.ToLower();
                query = query.Where(p => p.FullName.ToLower().Contains(s) || p.DisplayName.ToLower().Contains(s));
            }

            if (!string.IsNullOrWhiteSpace(role) && role != "ALL")
            {
                query = query.Where(p => p.PlayingRole == role);
            }

            if (countryId.HasValue && countryId.Value > 0)
            {
                query = query.Where(p => p.CountryId == countryId.Value);
            }

            query = query.OrderByDescending(p => p.Id);

            var allMatching = await query.ToListAsync(ct);
            var totalCount = allMatching.Count;

            var players = allMatching
                .OrderByDescending(p => p.HeroScore?.TotalScore ?? 0)
                .Skip((pagination.PageNumber - 1) * pagination.PageSize)
                .Take(pagination.PageSize)
                .ToList();

            var dtos = players.Select(p => new PlayerDto
            {
                Id = p.Id,
                FullName = p.FullName,
                ShortName = p.ShortName,
                DisplayName = p.DisplayName,
                DateOfBirth = p.DateOfBirth,
                Nationality = p.Nationality,
                CountryId = p.CountryId,
                CountryName = p.Country?.Name,
                CountryCode = p.Country?.Code,
                CountryFlagImage = p.Country?.FlagImage,
                ProfileImage = p.ProfileImage,
                BannerImage = p.BannerImage,
                PlayingRole = p.PlayingRole,
                BattingStyle = p.BattingStyle,
                BowlingStyle = p.BowlingStyle,
                JerseyNumber = p.JerseyNumber,
                DebutDate = p.DebutDate,
                RetirementDate = p.RetirementDate,
                IsRetired = p.IsRetired,
                IsActive = p.IsActive,
                TotalRuns = p.CareerStats.Sum(s => s.Runs),
                TotalWickets = p.CareerStats.Sum(s => s.Wickets),
                TotalMatches = p.CareerStats.Sum(s => s.Matches),
                TotalHundreds = p.CareerStats.Sum(s => s.Hundreds),
                TotalFifties = p.CareerStats.Sum(s => s.Fifties),
                HeroScore = p.HeroScore?.TotalScore ?? 50.0m,
                PerformanceLevel = p.HeroScore?.PerformanceLevel ?? "Standard",
                RecentForm = p.HeroScore?.RecentForm ?? "Steady",
                FollowersCount = p.Followers.Count
            }).ToList();

            return ApiResponse<PagedResponse<PlayerDto>>.Ok(
                new PagedResponse<PlayerDto>(dtos, totalCount, pagination.PageNumber, pagination.PageSize)
            );
        }

        public async Task<ApiResponse<HeroScoreDto>> GetPlayerHeroScoreAsync(int playerId, CancellationToken ct = default)
        {
            var heroScore = await _uow.Repository<HeroScore>().Query(asNoTracking: true)
                .Include(h => h.Player)
                .ThenInclude(p => p.Country)
                .FirstOrDefaultAsync(h => h.PlayerId == playerId, ct);

            if (heroScore == null)
            {
                // Calculate dynamically if not yet calculated
                await CalculateScoreForPlayerAsync(playerId, ct);
                heroScore = await _uow.Repository<HeroScore>().Query(asNoTracking: true)
                    .Include(h => h.Player)
                    .ThenInclude(p => p.Country)
                    .FirstOrDefaultAsync(h => h.PlayerId == playerId, ct);
            }

            if (heroScore == null)
            {
                return ApiResponse<HeroScoreDto>.Fail("Hero Score not found for this player.");
            }

            return ApiResponse<HeroScoreDto>.Ok(new HeroScoreDto
            {
                Id = heroScore.Id,
                PlayerId = heroScore.PlayerId,
                PlayerName = heroScore.Player.FullName,
                PlayerImage = heroScore.Player.ProfileImage,
                CountryName = heroScore.Player.Country?.Name,
                PlayingRole = heroScore.Player.PlayingRole,
                TotalScore = heroScore.TotalScore,
                PerformanceScore = heroScore.PerformanceScore,
                ConsistencyScore = heroScore.ConsistencyScore,
                RecentFormScore = heroScore.RecentFormScore,
                MatchImpactScore = heroScore.MatchImpactScore,
                AwardsScore = heroScore.AwardsScore,
                BigMatchImpactScore = heroScore.BigMatchImpactScore,
                PerformanceLevel = heroScore.PerformanceLevel,
                RecentForm = heroScore.RecentForm,
                CareerImpact = heroScore.CareerImpact,
                LastCalculatedAt = heroScore.LastCalculatedAt
            });
        }

        public async Task<ApiResponse<HeroScoreConfigDto>> GetActiveConfigAsync(CancellationToken ct = default)
        {
            var config = await _uow.Repository<HeroScoreConfig>().FirstOrDefaultAsync(c => c.IsActive, ct);
            if (config == null)
            {
                config = new HeroScoreConfig
                {
                    ConfigName = "Standard ICC Performance Weights",
                    PerformanceWeight = 30.0m,
                    ConsistencyWeight = 20.0m,
                    RecentFormWeight = 20.0m,
                    MatchImpactWeight = 15.0m,
                    AwardsWeight = 10.0m,
                    BigMatchWeight = 5.0m,
                    IsActive = true
                };
                await _uow.Repository<HeroScoreConfig>().AddAsync(config, ct);
                await _uow.SaveChangesAsync(ct);
            }

            return ApiResponse<HeroScoreConfigDto>.Ok(new HeroScoreConfigDto
            {
                Id = config.Id,
                ConfigName = config.ConfigName,
                PerformanceWeight = config.PerformanceWeight,
                ConsistencyWeight = config.ConsistencyWeight,
                RecentFormWeight = config.RecentFormWeight,
                MatchImpactWeight = config.MatchImpactWeight,
                AwardsWeight = config.AwardsWeight,
                BigMatchWeight = config.BigMatchWeight,
                IsActive = config.IsActive
            });
        }

        public async Task<ApiResponse<HeroScoreConfigDto>> UpdateConfigAsync(HeroScoreConfigDto request, int? userId = null, CancellationToken ct = default)
        {
            var configRepo = _uow.Repository<HeroScoreConfig>();
            var config = await configRepo.Query(asNoTracking: false).FirstOrDefaultAsync(c => c.Id == request.Id || c.IsActive, ct);
            
            if (config == null)
            {
                config = new HeroScoreConfig();
                await configRepo.AddAsync(config, ct);
            }

            config.ConfigName = request.ConfigName;
            config.PerformanceWeight = request.PerformanceWeight;
            config.ConsistencyWeight = request.ConsistencyWeight;
            config.RecentFormWeight = request.RecentFormWeight;
            config.MatchImpactWeight = request.MatchImpactWeight;
            config.AwardsWeight = request.AwardsWeight;
            config.BigMatchWeight = request.BigMatchWeight;
            config.IsActive = true;
            config.UpdatedAt = DateTime.UtcNow;

            await _uow.SaveChangesAsync(ct);

            // Trigger dynamic recalculation across all players
            await RecalculateAllHeroScoresAsync(ct);

            await _auditLog.LogActionAsync(userId, "UpdateConfig", "HeroScore", config.Id.ToString(), null, "Updated Hero Score configuration weights and recalculated scores", null, ct);

            return ApiResponse<HeroScoreConfigDto>.Ok(request, "Hero Score Configuration updated and all player scores recalculated successfully.");
        }

        public async Task<ApiResponse<bool>> RecalculateAllHeroScoresAsync(CancellationToken ct = default)
        {
            var players = await _uow.Repository<Player>().Query(asNoTracking: true).Select(p => p.Id).ToListAsync(ct);
            foreach (var pid in players)
            {
                await CalculateScoreForPlayerAsync(pid, ct);
            }
            return ApiResponse<bool>.Ok(true, "All Hero Scores recalculated successfully.");
        }

        private async Task CalculateScoreForPlayerAsync(int playerId, CancellationToken ct)
        {
            var player = await _uow.Repository<Player>().Query(asNoTracking: true)
                .Include(p => p.CareerStats)
                .Include(p => p.BattingPerformances)
                .Include(p => p.BowlingPerformances)
                .FirstOrDefaultAsync(p => p.Id == playerId, ct);

            if (player == null) return;

            var config = await _uow.Repository<HeroScoreConfig>().FirstOrDefaultAsync(c => c.IsActive, ct)
                ?? new HeroScoreConfig { PerformanceWeight = 30m, ConsistencyWeight = 20m, RecentFormWeight = 20m, MatchImpactWeight = 15m, AwardsWeight = 10m, BigMatchWeight = 5m };

            var achievementsCount = await _uow.Repository<PlayerAchievement>().CountAsync(a => a.PlayerId == playerId, ct);
            var recordsCount = await _uow.Repository<CricketRecord>().CountAsync(r => r.PlayerId == playerId, ct);

            // 1. Performance calculation (0 - 100 base)
            decimal perf = 50m;
            int totalRuns = player.CareerStats.Sum(s => s.Runs);
            int totalWickets = player.CareerStats.Sum(s => s.Wickets);
            int total100s = player.CareerStats.Sum(s => s.Hundreds);
            int total5Ws = player.CareerStats.Sum(s => s.FiveWickets);

            if (player.PlayingRole.Contains("Bat") || player.PlayingRole.Contains("Keeper"))
            {
                perf = Math.Min(99m, 40m + (totalRuns / 300m) + (total100s * 0.7m));
            }
            else if (player.PlayingRole.Contains("Bowl"))
            {
                perf = Math.Min(99m, 40m + (totalWickets / 6m) + (total5Ws * 1.5m));
            }
            else // All-Rounder
            {
                perf = Math.Min(99m, 35m + (totalRuns / 500m) + (totalWickets / 10m) + (total100s * 0.5m) + (total5Ws * 1.0m));
            }

            // 2. Consistency calculation
            decimal avgBat = player.CareerStats.Any() ? player.CareerStats.Average(s => s.BattingAverage) : 30m;
            decimal consistency = Math.Min(98m, Math.Max(40m, avgBat * 1.6m));

            // 3. Recent Form
            var recentRuns = player.BattingPerformances.OrderByDescending(b => b.Id).Take(5).Sum(b => b.Runs);
            var recentWickets = player.BowlingPerformances.OrderByDescending(b => b.Id).Take(5).Sum(b => b.Wickets);
            decimal recentForm = Math.Min(98m, 60m + (recentRuns / 10m) + (recentWickets * 4m));

            // 4. Match Impact
            decimal matchImpact = Math.Min(99m, 65m + (total100s * 0.4m) + (total5Ws * 0.8m));

            // 5. Awards & Achievements
            decimal awardsScore = Math.Min(99m, 50m + (achievementsCount * 8m) + (recordsCount * 5m));

            // 6. Big Match Impact
            decimal bigMatch = Math.Min(99m, 70m + (recordsCount * 4m));

            // Weighted Total
            decimal totalWeight = config.PerformanceWeight + config.ConsistencyWeight + config.RecentFormWeight + config.MatchImpactWeight + config.AwardsWeight + config.BigMatchWeight;
            if (totalWeight <= 0) totalWeight = 100m;

            decimal totalScore = (
                (perf * config.PerformanceWeight) +
                (consistency * config.ConsistencyWeight) +
                (recentForm * config.RecentFormWeight) +
                (matchImpact * config.MatchImpactWeight) +
                (awardsScore * config.AwardsWeight) +
                (bigMatch * config.BigMatchWeight)
            ) / totalWeight;

            totalScore = Math.Round(Math.Min(99.9m, Math.Max(10.0m, totalScore)), 1);

            string level = totalScore switch
            {
                >= 93 => "Legendary",
                >= 85 => "Elite",
                >= 75 => "World Class",
                >= 60 => "High Performer",
                _ => "Emerging"
            };

            string form = recentForm switch
            {
                >= 90 => "In Unstoppable Form",
                >= 75 => "Hot",
                >= 60 => "Steady",
                _ => "Rebuilding"
            };

            string impact = totalScore >= 90 ? "All-Time Great" : totalScore >= 80 ? "Match Winner" : "Key Performer";

            var heroScoreRepo = _uow.Repository<HeroScore>();
            var existingHero = await heroScoreRepo.Query(asNoTracking: false).FirstOrDefaultAsync(h => h.PlayerId == playerId, ct);
            if (existingHero == null)
            {
                existingHero = new HeroScore { PlayerId = playerId };
                await heroScoreRepo.AddAsync(existingHero, ct);
            }

            existingHero.TotalScore = totalScore;
            existingHero.PerformanceScore = Math.Round(perf, 1);
            existingHero.ConsistencyScore = Math.Round(consistency, 1);
            existingHero.RecentFormScore = Math.Round(recentForm, 1);
            existingHero.MatchImpactScore = Math.Round(matchImpact, 1);
            existingHero.AwardsScore = Math.Round(awardsScore, 1);
            existingHero.BigMatchImpactScore = Math.Round(bigMatch, 1);
            existingHero.PerformanceLevel = level;
            existingHero.RecentForm = form;
            existingHero.CareerImpact = impact;
            existingHero.LastCalculatedAt = DateTime.UtcNow;

            await _uow.SaveChangesAsync(ct);
        }
    }
}
