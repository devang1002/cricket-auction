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
    public class PlayerService : IPlayerService
    {
        private readonly IUnitOfWork _uow;
        private readonly IHeroScoreService _heroScoreService;
        private readonly IAuditLogService _auditLog;

        public PlayerService(IUnitOfWork uow, IHeroScoreService heroScoreService, IAuditLogService auditLog)
        {
            _uow = uow;
            _heroScoreService = heroScoreService;
            _auditLog = auditLog;
        }

        public async Task<ApiResponse<PagedResponse<PlayerDto>>> GetPlayersAsync(PaginationParams pagination, string? role, int? countryId, bool? isRetired, int? teamId = null, bool? isActive = null, int? currentUserId = null, CancellationToken ct = default)
        {
            var query = _uow.Repository<Player>().Query(asNoTracking: true)
                .Include(p => p.Country)
                .Include(p => p.CurrentTeam)
                .Include(p => p.PlayerTeams).ThenInclude(pt => pt.Team)
                .Include(p => p.HeroScore)
                .Include(p => p.CareerStats)
                .Include(p => p.Followers)
                .AsQueryable();

            if (isActive.HasValue)
            {
                query = query.Where(p => p.IsActive == isActive.Value);
            }

            if (!string.IsNullOrWhiteSpace(pagination.Search))
            {
                var s = pagination.Search.Trim().ToLower();
                query = query.Where(p => p.FullName.ToLower().Contains(s) || p.DisplayName.ToLower().Contains(s) || (p.ShortName != null && p.ShortName.ToLower().Contains(s)));
            }

            if (!string.IsNullOrWhiteSpace(role) && role != "ALL")
            {
                query = query.Where(p => p.PlayingRole == role);
            }

            if (countryId.HasValue && countryId.Value > 0)
            {
                query = query.Where(p => p.CountryId == countryId.Value);
            }

            if (teamId.HasValue && teamId.Value > 0)
            {
                var playerIdsInTeam = await _uow.Repository<PlayerTeam>().Query(asNoTracking: true)
                    .Where(pt => pt.TeamId == teamId.Value)
                    .Select(pt => pt.PlayerId)
                    .ToListAsync(ct);
                query = query.Where(p => p.CurrentTeamId == teamId.Value || playerIdsInTeam.Contains(p.Id));
            }

            if (isRetired.HasValue)
            {
                query = query.Where(p => p.IsRetired == isRetired.Value);
            }

            var pageSize = pagination.PageSize <= 0 ? 20 : Math.Min(pagination.PageSize, 300);
            var pageNumber = pagination.PageNumber <= 0 ? 1 : pagination.PageNumber;
            var sortBy = pagination.SortBy?.ToLower();

            List<Player> players;
            int totalCount;

            if (string.IsNullOrEmpty(sortBy) || sortBy == "name" || sortBy == "id")
            {
                if (sortBy == "name")
                {
                    query = pagination.SortDirection == "desc"
                        ? query.OrderByDescending(p => p.FullName)
                        : query.OrderBy(p => p.FullName);
                }
                else
                {
                    query = query.OrderByDescending(p => p.Id);
                }

                totalCount = await query.CountAsync(ct);
                players = await query
                    .Skip((pageNumber - 1) * pageSize)
                    .Take(pageSize)
                    .ToListAsync(ct);
            }
            else
            {
                var allItems = await query.ToListAsync(ct);
                allItems = sortBy switch
                {
                    "runs" => pagination.SortDirection == "asc" 
                        ? allItems.OrderBy(p => p.CareerStats.Sum(s => s.Runs)).ToList()
                        : allItems.OrderByDescending(p => p.CareerStats.Sum(s => s.Runs)).ToList(),
                    "wickets" => pagination.SortDirection == "asc" 
                        ? allItems.OrderBy(p => p.CareerStats.Sum(s => s.Wickets)).ToList()
                        : allItems.OrderByDescending(p => p.CareerStats.Sum(s => s.Wickets)).ToList(),
                    "heroscore" => pagination.SortDirection == "asc" 
                        ? allItems.OrderBy(p => p.HeroScore?.TotalScore ?? 0).ToList()
                        : allItems.OrderByDescending(p => p.HeroScore?.TotalScore ?? 0).ToList(),
                    _ => allItems.OrderByDescending(p => p.Id).ToList()
                };

                totalCount = allItems.Count;
                players = allItems
                    .Skip((pageNumber - 1) * pageSize)
                    .Take(pageSize)
                    .ToList();
            }

            List<int> userFavs = new();
            List<int> userFollows = new();
            if (currentUserId.HasValue && currentUserId.Value > 0)
            {
                userFavs = await _uow.Repository<FavoritePlayer>().Query(asNoTracking: true)
                    .Where(f => f.UserId == currentUserId.Value)
                    .Select(f => f.PlayerId)
                    .ToListAsync(ct);

                userFollows = await _uow.Repository<FollowedPlayer>().Query(asNoTracking: true)
                    .Where(f => f.UserId == currentUserId.Value)
                    .Select(f => f.PlayerId)
                    .ToListAsync(ct);
            }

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
                CurrentTeamId = p.CurrentTeamId ?? p.PlayerTeams.FirstOrDefault()?.TeamId,
                CurrentTeamName = p.CurrentTeam?.TeamName ?? p.PlayerTeams.FirstOrDefault()?.Team?.TeamName,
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
                Biography = p.Biography,
                TotalRuns = p.CareerStats.Sum(s => s.Runs),
                TotalWickets = p.CareerStats.Sum(s => s.Wickets),
                TotalMatches = p.CareerStats.Sum(s => s.Matches),
                TotalHundreds = p.CareerStats.Sum(s => s.Hundreds),
                TotalFifties = p.CareerStats.Sum(s => s.Fifties),
                HeroScore = p.HeroScore?.TotalScore ?? 50.0m,
                PerformanceLevel = p.HeroScore?.PerformanceLevel ?? "Standard",
                RecentForm = p.HeroScore?.RecentForm ?? "Steady",
                FollowersCount = p.Followers.Count,
                IsFavorited = userFavs.Contains(p.Id),
                IsFollowed = userFollows.Contains(p.Id),
                TeamNames = p.PlayerTeams.Where(pt => pt.Team != null).Select(pt => pt.Team.TeamName).Distinct().ToList(),
                TeamIds = p.PlayerTeams.Select(pt => pt.TeamId).Concat(p.CurrentTeamId.HasValue ? new[] { p.CurrentTeamId.Value } : Array.Empty<int>()).Distinct().ToList(),
                IsPlaying11 = p.PlayerTeams.Any(pt => pt.IsPlaying11 == true)
            }).ToList();

            return ApiResponse<PagedResponse<PlayerDto>>.Ok(
                new PagedResponse<PlayerDto>(dtos, totalCount, pagination.PageNumber, pagination.PageSize)
            );
        }

        public async Task<ApiResponse<PlayerDetailDto>> GetPlayerByIdAsync(int id, int? currentUserId = null, CancellationToken ct = default)
        {
            var player = await _uow.Repository<Player>().Query(asNoTracking: true)
                .Include(p => p.Country)
                .Include(p => p.HeroScore)
                .Include(p => p.CareerStats)
                .Include(p => p.Achievements)
                .Include(p => p.PlayerTeams).ThenInclude(pt => pt.Team)
                .Include(p => p.Rankings)
                .Include(p => p.Followers)
                .FirstOrDefaultAsync(p => p.Id == id, ct);

            if (player == null)
            {
                return ApiResponse<PlayerDetailDto>.Fail("Player not found.");
            }

            bool isFav = false;
            bool isFollow = false;
            if (currentUserId.HasValue && currentUserId.Value > 0)
            {
                isFav = await _uow.Repository<FavoritePlayer>().AnyAsync(f => f.UserId == currentUserId.Value && f.PlayerId == id, ct);
                isFollow = await _uow.Repository<FollowedPlayer>().AnyAsync(f => f.UserId == currentUserId.Value && f.PlayerId == id, ct);
            }

            // Recent batting and bowling
            var recentBatting = await _uow.Repository<BattingPerformance>().Query(asNoTracking: true)
                .Include(b => b.Innings).ThenInclude(i => i.Match)
                .Where(b => b.PlayerId == id)
                .OrderByDescending(b => b.Id)
                .Take(5)
                .Select(b => new BattingPerformanceDto
                {
                    Id = b.Id,
                    InningsId = b.InningsId,
                    PlayerId = b.PlayerId,
                    PlayerName = player.DisplayName,
                    Runs = b.Runs,
                    Balls = b.Balls,
                    Fours = b.Fours,
                    Sixes = b.Sixes,
                    Dismissal = b.Dismissal,
                    IsNotOut = b.IsNotOut
                }).ToListAsync(ct);

            var recentBowling = await _uow.Repository<BowlingPerformance>().Query(asNoTracking: true)
                .Include(b => b.Innings).ThenInclude(i => i.Match)
                .Where(b => b.PlayerId == id)
                .OrderByDescending(b => b.Id)
                .Take(5)
                .Select(b => new BowlingPerformanceDto
                {
                    Id = b.Id,
                    InningsId = b.InningsId,
                    PlayerId = b.PlayerId,
                    PlayerName = player.DisplayName,
                    Overs = b.Overs,
                    Maidens = b.Maidens,
                    RunsConceded = b.RunsConceded,
                    Wickets = b.Wickets,
                    Wides = b.Wides,
                    NoBalls = b.NoBalls
                }).ToListAsync(ct);

            var detail = new PlayerDetailDto
            {
                Id = player.Id,
                FullName = player.FullName,
                ShortName = player.ShortName,
                DisplayName = player.DisplayName,
                DateOfBirth = player.DateOfBirth,
                Nationality = player.Nationality,
                CountryId = player.CountryId,
                CountryName = player.Country?.Name,
                CountryCode = player.Country?.Code,
                CountryFlagImage = player.Country?.FlagImage,
                ProfileImage = player.ProfileImage,
                BannerImage = player.BannerImage,
                PlayingRole = player.PlayingRole,
                BattingStyle = player.BattingStyle,
                BowlingStyle = player.BowlingStyle,
                JerseyNumber = player.JerseyNumber,
                DebutDate = player.DebutDate,
                RetirementDate = player.RetirementDate,
                IsRetired = player.IsRetired,
                IsActive = player.IsActive,
                Biography = player.Biography,
                TotalRuns = player.CareerStats.Sum(s => s.Runs),
                TotalWickets = player.CareerStats.Sum(s => s.Wickets),
                TotalMatches = player.CareerStats.Sum(s => s.Matches),
                TotalHundreds = player.CareerStats.Sum(s => s.Hundreds),
                TotalFifties = player.CareerStats.Sum(s => s.Fifties),
                HeroScore = player.HeroScore?.TotalScore ?? 50.0m,
                PerformanceLevel = player.HeroScore?.PerformanceLevel ?? "Standard",
                RecentForm = player.HeroScore?.RecentForm ?? "Steady",
                FollowersCount = player.Followers.Count,
                IsFavorited = isFav,
                IsFollowed = isFollow,

                CareerStats = player.CareerStats.Select(s => new PlayerCareerStatDto
                {
                    Id = s.Id,
                    PlayerId = s.PlayerId,
                    Format = s.Format,
                    Matches = s.Matches,
                    Innings = s.Innings,
                    NotOuts = s.NotOuts,
                    Runs = s.Runs,
                    HighestScore = s.HighestScore,
                    IsHighestScoreNotOut = s.IsHighestScoreNotOut,
                    BattingAverage = s.BattingAverage,
                    BallsFaced = s.BallsFaced,
                    BattingStrikeRate = s.BattingStrikeRate,
                    Hundreds = s.Hundreds,
                    Fifties = s.Fifties,
                    Fours = s.Fours,
                    Sixes = s.Sixes,
                    BowlingInnings = s.BowlingInnings,
                    OversBowled = s.OversBowled,
                    Maidens = s.Maidens,
                    RunsConceded = s.RunsConceded,
                    Wickets = s.Wickets,
                    BestBowlingMatch = s.BestBowlingMatch,
                    BowlingAverage = s.BowlingAverage,
                    EconomyRate = s.EconomyRate,
                    BowlingStrikeRate = s.BowlingStrikeRate,
                    FiveWickets = s.FiveWickets,
                    TenWickets = s.TenWickets,
                    Catches = s.Catches,
                    Stumpings = s.Stumpings
                }).ToList(),

                Achievements = player.Achievements.Select(a => new PlayerAchievementDto
                {
                    Id = a.Id,
                    PlayerId = a.PlayerId,
                    PlayerName = player.FullName,
                    Title = a.Title,
                    Description = a.Description,
                    AchievementDate = a.AchievementDate,
                    Tournament = a.Tournament,
                    Image = a.Image,
                    Category = a.Category
                }).ToList(),

                Teams = player.PlayerTeams.Where(pt => pt.Team != null).Select(pt => new TeamDto
                {
                    Id = pt.Team!.Id,
                    TeamName = pt.Team.TeamName,
                    ShortName = pt.Team.ShortName,
                    TeamLogo = pt.Team.TeamLogo,
                    TeamType = pt.Team.TeamType
                }).ToList(),

                HeroScoreDetail = player.HeroScore == null ? null : new HeroScoreDto
                {
                    Id = player.HeroScore.Id,
                    PlayerId = player.Id,
                    PlayerName = player.FullName,
                    TotalScore = player.HeroScore.TotalScore,
                    PerformanceScore = player.HeroScore.PerformanceScore,
                    ConsistencyScore = player.HeroScore.ConsistencyScore,
                    RecentFormScore = player.HeroScore.RecentFormScore,
                    MatchImpactScore = player.HeroScore.MatchImpactScore,
                    AwardsScore = player.HeroScore.AwardsScore,
                    BigMatchImpactScore = player.HeroScore.BigMatchImpactScore,
                    PerformanceLevel = player.HeroScore.PerformanceLevel,
                    RecentForm = player.HeroScore.RecentForm,
                    CareerImpact = player.HeroScore.CareerImpact,
                    LastCalculatedAt = player.HeroScore.LastCalculatedAt
                },

                Rankings = player.Rankings.Select(r => new PlayerRankingDto
                {
                    Id = r.Id,
                    PlayerId = r.PlayerId,
                    Category = r.Category,
                    Format = r.Format,
                    Rank = r.Rank,
                    Rating = r.Rating,
                    PreviousRank = r.PreviousRank
                }).ToList(),

                RecentBatting = recentBatting,
                RecentBowling = recentBowling
            };

            return ApiResponse<PlayerDetailDto>.Ok(detail);
        }

        public async Task<ApiResponse<PlayerDto>> CreatePlayerAsync(CreatePlayerDto request, int? userId = null, CancellationToken ct = default)
        {
            var parts = request.FullName.Trim().Split(' ', StringSplitOptions.RemoveEmptyEntries);
            var firstName = parts.Length > 0 ? parts[0] : request.FullName.Trim();
            var lastName = parts.Length > 1 ? string.Join(' ', parts.Skip(1)) : "";

            int playerType = request.PlayingRole?.ToLower() switch
            {
                "batsman" => 1,
                "bowler" => 2,
                "allrounder" or "all-rounder" => 3,
                "wicketkeeper" or "wicket keeper" => 4,
                _ => 3
            };

            var player = new Player
            {
                FirstName = firstName,
                LastName = lastName,
                PlayerType = playerType,
                CountryName = request.Nationality?.Trim() ?? "India",
                FullName = request.FullName.Trim(),
                ShortName = request.ShortName?.Trim(),
                DisplayName = string.IsNullOrWhiteSpace(request.DisplayName) ? request.FullName.Trim() : request.DisplayName.Trim(),
                DateOfBirth = request.DateOfBirth,
                Nationality = request.Nationality.Trim(),
                CountryId = request.CountryId,
                ProfileImage = request.ProfileImage,
                BannerImage = request.BannerImage,
                PlayingRole = request.PlayingRole,
                BattingStyle = request.BattingStyle,
                BowlingStyle = request.BowlingStyle,
                JerseyNumber = request.JerseyNumber,
                DebutDate = request.DebutDate,
                RetirementDate = request.RetirementDate,
                IsRetired = request.IsRetired,
                IsActive = request.IsActive,
                Biography = request.Biography,
                CreatedAt = DateTime.UtcNow
            };

            if (request.TeamIds != null && request.TeamIds.Any())
            {
                foreach (var tid in request.TeamIds)
                {
                    player.PlayerTeams.Add(new PlayerTeam { TeamId = tid });
                }
            }

            await _uow.Repository<Player>().AddAsync(player, ct);
            await _uow.SaveChangesAsync(ct);

            // Initialize baseline Career Stats for standard formats
            var formats = new[] { "TEST", "ODI", "T20", "IPL" };
            foreach (var f in formats)
            {
                await _uow.Repository<PlayerCareerStat>().AddAsync(new PlayerCareerStat
                {
                    PlayerId = player.Id,
                    Format = f
                }, ct);
            }
            await _uow.SaveChangesAsync(ct);

            // Calculate Hero Score
            await _heroScoreService.GetPlayerHeroScoreAsync(player.Id, ct);

            await _auditLog.LogActionAsync(userId, "Create", "Player", player.Id.ToString(), null, $"Created player {player.FullName}", null, ct);

            return ApiResponse<PlayerDto>.Ok(new PlayerDto
            {
                Id = player.Id,
                FullName = player.FullName,
                DisplayName = player.DisplayName,
                PlayingRole = player.PlayingRole,
                Nationality = player.Nationality,
                IsActive = player.IsActive
            }, "Player created successfully");
        }

        public async Task<ApiResponse<PlayerDto>> UpdatePlayerAsync(int id, UpdatePlayerDto request, int? userId = null, CancellationToken ct = default)
        {
            var player = await _uow.Repository<Player>().Query(asNoTracking: false)
                .Include(p => p.PlayerTeams)
                .FirstOrDefaultAsync(p => p.Id == id, ct);

            if (player == null)
            {
                return ApiResponse<PlayerDto>.Fail("Player not found.");
            }

            var parts = request.FullName.Trim().Split(' ', StringSplitOptions.RemoveEmptyEntries);
            var firstName = parts.Length > 0 ? parts[0] : request.FullName.Trim();
            var lastName = parts.Length > 1 ? string.Join(' ', parts.Skip(1)) : "";

            int playerType = request.PlayingRole?.ToLower() switch
            {
                "batsman" => 1,
                "bowler" => 2,
                "allrounder" or "all-rounder" => 3,
                "wicketkeeper" or "wicket keeper" => 4,
                _ => 3
            };

            player.FirstName = firstName;
            player.LastName = lastName;
            player.PlayerType = playerType;
            player.CountryName = request.Nationality?.Trim() ?? "India";
            player.FullName = request.FullName.Trim();
            player.ShortName = request.ShortName?.Trim();
            player.DisplayName = string.IsNullOrWhiteSpace(request.DisplayName) ? request.FullName.Trim() : request.DisplayName.Trim();
            player.DateOfBirth = request.DateOfBirth;
            player.Nationality = request.Nationality.Trim();
            player.CountryId = request.CountryId;
            player.ProfileImage = request.ProfileImage;
            player.BannerImage = request.BannerImage;
            player.PlayingRole = request.PlayingRole;
            player.BattingStyle = request.BattingStyle;
            player.BowlingStyle = request.BowlingStyle;
            player.JerseyNumber = request.JerseyNumber;
            player.DebutDate = request.DebutDate;
            player.RetirementDate = request.RetirementDate;
            player.IsRetired = request.IsRetired;
            player.IsActive = request.IsActive;
            player.Biography = request.Biography;
            player.UpdatedAt = DateTime.UtcNow;

            if (request.TeamIds != null)
            {
                player.PlayerTeams.Clear();
                foreach (var tid in request.TeamIds)
                {
                    player.PlayerTeams.Add(new PlayerTeam { PlayerId = id, TeamId = tid });
                }
            }

            await _uow.SaveChangesAsync(ct);

            await _auditLog.LogActionAsync(userId, "Update", "Player", player.Id.ToString(), null, $"Updated player {player.FullName}", null, ct);

            return ApiResponse<PlayerDto>.Ok(new PlayerDto
            {
                Id = player.Id,
                FullName = player.FullName,
                DisplayName = player.DisplayName,
                PlayingRole = player.PlayingRole,
                Nationality = player.Nationality
            }, "Player updated successfully");
        }

        public async Task<ApiResponse<bool>> DeletePlayerAsync(int id, int? userId = null, CancellationToken ct = default)
        {
            var player = await _uow.Repository<Player>().Query(asNoTracking: false).FirstOrDefaultAsync(p => p.Id == id, ct);
            if (player == null)
            {
                return ApiResponse<bool>.Fail("Player not found.");
            }

            _uow.Repository<Player>().Remove(player);
            await _uow.SaveChangesAsync(ct);

            await _auditLog.LogActionAsync(userId, "Delete", "Player", id.ToString(), null, $"Deleted player {player.FullName}", null, ct);

            return ApiResponse<bool>.Ok(true, "Player deleted successfully.");
        }

        public async Task<ApiResponse<bool>> TogglePlayerActiveStatusAsync(int id, int? userId = null, CancellationToken ct = default)
        {
            var player = await _uow.Repository<Player>().Query(asNoTracking: false).FirstOrDefaultAsync(p => p.Id == id, ct);
            if (player == null)
            {
                return ApiResponse<bool>.Fail("Player not found.");
            }

            player.IsActive = !player.IsActive;
            player.UpdatedAt = DateTime.UtcNow;
            await _uow.SaveChangesAsync(ct);

            var statusText = player.IsActive ? "Activated" : "Deactivated";
            await _auditLog.LogActionAsync(userId, "Update", "Player", id.ToString(), null, $"{statusText} player {player.FullName}", null, ct);

            return ApiResponse<bool>.Ok(player.IsActive, $"Player {player.DisplayName} is now {(player.IsActive ? "Active" : "Inactive")}.");
        }

        public async Task<ApiResponse<PlayerComparisonDto>> ComparePlayersAsync(List<int> playerIds, CancellationToken ct = default)
        {
            if (playerIds == null || playerIds.Count < 2)
            {
                return ApiResponse<PlayerComparisonDto>.Fail("Please select at least 2 players to compare.");
            }

            var selectedIds = playerIds.Take(4).ToList();
            var players = await _uow.Repository<Player>().Query(asNoTracking: true)
                .Include(p => p.Country)
                .Include(p => p.HeroScore)
                .Include(p => p.CareerStats)
                .Where(p => selectedIds.Contains(p.Id))
                .ToListAsync(ct);

            var items = new List<PlayerComparisonItemDto>();
            foreach (var p in players)
            {
                var statsMap = p.CareerStats.ToDictionary(s => s.Format, s => new PlayerCareerStatDto
                {
                    Id = s.Id,
                    PlayerId = s.PlayerId,
                    Format = s.Format,
                    Matches = s.Matches,
                    Innings = s.Innings,
                    Runs = s.Runs,
                    HighestScore = s.HighestScore,
                    BattingAverage = s.BattingAverage,
                    BattingStrikeRate = s.BattingStrikeRate,
                    Hundreds = s.Hundreds,
                    Fifties = s.Fifties,
                    Wickets = s.Wickets,
                    BowlingAverage = s.BowlingAverage,
                    EconomyRate = s.EconomyRate,
                    FiveWickets = s.FiveWickets,
                    Catches = s.Catches
                });

                var totalRuns = p.CareerStats.Sum(s => s.Runs);
                var totalWickets = p.CareerStats.Sum(s => s.Wickets);
                var avgBat = p.CareerStats.Any() ? p.CareerStats.Average(s => s.BattingAverage) : 0m;
                var hero = p.HeroScore?.TotalScore ?? 50.0m;

                var radar = new Dictionary<string, decimal>
                {
                    { "Hero Score", hero },
                    { "Batting Impact", Math.Min(100m, totalRuns / 250m) },
                    { "Bowling Impact", Math.Min(100m, totalWickets / 6m) },
                    { "Consistency", Math.Min(100m, avgBat * 1.8m) },
                    { "Match Winner", p.HeroScore?.MatchImpactScore ?? 65.0m },
                    { "Longevity", Math.Min(100m, p.CareerStats.Sum(s => s.Matches) / 4m) }
                };

                items.Add(new PlayerComparisonItemDto
                {
                    Player = new PlayerDto
                    {
                        Id = p.Id,
                        FullName = p.FullName,
                        DisplayName = p.DisplayName,
                        CountryName = p.Country?.Name,
                        CountryFlagImage = p.Country?.FlagImage,
                        ProfileImage = p.ProfileImage,
                        PlayingRole = p.PlayingRole,
                        BattingStyle = p.BattingStyle,
                        BowlingStyle = p.BowlingStyle,
                        TotalRuns = totalRuns,
                        TotalWickets = totalWickets,
                        TotalMatches = p.CareerStats.Sum(s => s.Matches),
                        HeroScore = hero,
                        PerformanceLevel = p.HeroScore?.PerformanceLevel ?? "Standard",
                        RecentForm = p.HeroScore?.RecentForm ?? "Steady"
                    },
                    StatsByFormat = statsMap,
                    HeroScore = p.HeroScore == null ? null : new HeroScoreDto
                    {
                        TotalScore = p.HeroScore.TotalScore,
                        PerformanceScore = p.HeroScore.PerformanceScore,
                        ConsistencyScore = p.HeroScore.ConsistencyScore,
                        RecentFormScore = p.HeroScore.RecentFormScore,
                        MatchImpactScore = p.HeroScore.MatchImpactScore,
                        AwardsScore = p.HeroScore.AwardsScore,
                        BigMatchImpactScore = p.HeroScore.BigMatchImpactScore,
                        PerformanceLevel = p.HeroScore.PerformanceLevel,
                        RecentForm = p.HeroScore.RecentForm,
                        CareerImpact = p.HeroScore.CareerImpact
                    },
                    RadarMetrics = radar
                });
            }

            var comp = new PlayerComparisonDto
            {
                Players = items,
                FormatsAvailable = new List<string> { "TEST", "ODI", "T20", "IPL" },
                Summary = $"Statistical comparison between {string.Join(" vs ", items.Select(i => i.Player.DisplayName))}"
            };

            return ApiResponse<PlayerComparisonDto>.Ok(comp);
        }

        public async Task<ApiResponse<List<CountryDto>>> GetCountriesAsync(CancellationToken ct = default)
        {
            var countries = await _uow.Repository<Country>().Query(asNoTracking: true)
                .OrderBy(c => c.Name)
                .Select(c => new CountryDto
                {
                    Id = c.Id,
                    Name = c.Name,
                    Code = c.Code,
                    FlagImage = c.FlagImage
                }).ToListAsync(ct);

            return ApiResponse<List<CountryDto>>.Ok(countries);
        }
    }
}
