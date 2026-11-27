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
using Microsoft.Extensions.Caching.Memory;

namespace CricketHeroes.Infrastructure.Services
{
    public class PlayerService : IPlayerService
    {
        private readonly IUnitOfWork _uow;
        private readonly IHeroScoreService _heroScoreService;
        private readonly IAuditLogService _auditLog;
        private readonly IMemoryCache _cache;

        public PlayerService(IUnitOfWork uow, IHeroScoreService heroScoreService, IAuditLogService auditLog, IMemoryCache cache)
        {
            _uow = uow;
            _heroScoreService = heroScoreService;
            _auditLog = auditLog;
            _cache = cache;
        }

        public async Task<ApiResponse<PagedResponse<PlayerDto>>> GetPlayersAsync(PaginationParams pagination, string? role, int? countryId, bool? isRetired, int? teamId = null, bool? isActive = null, int? currentUserId = null, CancellationToken ct = default)
        {
            string cacheKey = $"heroes_players_{pagination.PageNumber}_{pagination.PageSize}_{pagination.Search}_{role}_{countryId}_{isRetired}_{teamId}_{isActive}_{currentUserId}_{pagination.SortBy}_{pagination.SortDirection}";
            if (_cache.TryGetValue(cacheKey, out ApiResponse<PagedResponse<PlayerDto>>? cachedRes) && cachedRes != null)
            {
                return cachedRes;
            }

            var query = _uow.Repository<Player>().Query(asNoTracking: true);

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
                var r = role.Trim().ToUpper();
                if (r == "BATSMAN" || r == "BATTER" || r == "BATTERS")
                    query = query.Where(p => p.PlayingRole == "Batsman" || (p.PlayingRole != null && p.PlayingRole.ToLower().Contains("bat")));
                else if (r == "BOWLER" || r == "BOWLERS")
                    query = query.Where(p => p.PlayingRole == "Bowler" || (p.PlayingRole != null && p.PlayingRole.ToLower().Contains("bowl")));
                else if (r == "ALL_ROUNDER" || r == "ALLROUNDER" || r == "ALL-ROUNDER")
                    query = query.Where(p => p.PlayingRole == "All-Rounder" || p.PlayingRole == "AllRounder" || (p.PlayingRole != null && p.PlayingRole.ToLower().Contains("all")));
                else if (r == "WICKET_KEEPER" || r == "WICKETKEEPER" || r == "WICKET KEEPER" || r == "WK")
                    query = query.Where(p => p.PlayingRole == "Wicket Keeper" || p.PlayingRole == "Wicket-Keeper" || p.PlayingRole == "WicketKeeper" || (p.PlayingRole != null && (p.PlayingRole.ToLower().Contains("keeper") || p.PlayingRole.ToLower().Contains("wk"))));
                else
                    query = query.Where(p => p.PlayingRole != null && p.PlayingRole.ToLower() == role.ToLower());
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

            var pageSize = pagination.PageSize <= 0 ? 20 : Math.Min(pagination.PageSize, 1000);
            var pageNumber = pagination.PageNumber <= 0 ? 1 : pagination.PageNumber;
            var sortBy = pagination.SortBy?.ToLower();

            // Fetch all matching candidate players to aggregate stats and rank accurately
            var players = await query.ToListAsync(ct);
            var pagePlayerIds = players.Select(p => p.Id).ToList();

            // Fast batch lookup for related metadata (only query when IDs exist)
            var countryIds = players.Where(p => p.CountryId.HasValue).Select(p => p.CountryId!.Value).Distinct().ToList();
            var countriesMap = countryIds.Count > 0
                ? (await _uow.Repository<Country>().Query(asNoTracking: true)
                    .Where(c => countryIds.Contains(c.Id))
                    .ToListAsync(ct))
                    .ToDictionary(c => c.Id, c => new { c.Id, Name = c.CountryName, Code = c.ShortCode, c.FlagImage })
                : new();

            var currTeamIds = players.Where(p => p.CurrentTeamId.HasValue).Select(p => p.CurrentTeamId!.Value).Distinct().ToList();
            var currTeamsMap = currTeamIds.Count > 0
                ? (await _uow.Repository<Team>().Query(asNoTracking: true)
                    .Where(t => currTeamIds.Contains(t.Id))
                    .ToListAsync(ct))
                    .ToDictionary(t => t.Id, t => t.TeamName)
                : new();

            var heroScoresMap = pagePlayerIds.Count > 0
                ? (await _uow.Repository<HeroScore>().Query(asNoTracking: true)
                    .Where(h => pagePlayerIds.Contains(h.PlayerId))
                    .ToListAsync(ct))
                    .GroupBy(h => h.PlayerId)
                    .ToDictionary(g => g.Key, g => g.First())
                : new();

            var careerStats = pagePlayerIds.Count > 0
                ? await _uow.Repository<PlayerCareerStat>().Query(asNoTracking: true)
                    .Where(cs => pagePlayerIds.Contains(cs.PlayerId))
                    .ToListAsync(ct)
                : new List<PlayerCareerStat>();
            var careerStatsMap = careerStats.GroupBy(cs => cs.PlayerId).ToDictionary(g => g.Key, g => g.ToList());

            // Also aggregate real live match batting and bowling performances
            var battingPerfs = pagePlayerIds.Count > 0
                ? await _uow.Repository<BattingPerformance>().Query(asNoTracking: true)
                    .Where(bp => pagePlayerIds.Contains(bp.PlayerId))
                    .ToListAsync(ct)
                : new List<BattingPerformance>();
            var battingMap = battingPerfs.GroupBy(bp => bp.PlayerId).ToDictionary(g => g.Key, g => g.ToList());

            var bowlingPerfs = pagePlayerIds.Count > 0
                ? await _uow.Repository<BowlingPerformance>().Query(asNoTracking: true)
                    .Where(bp => pagePlayerIds.Contains(bp.PlayerId))
                    .ToListAsync(ct)
                : new List<BowlingPerformance>();
            var bowlingMap = bowlingPerfs.GroupBy(bp => bp.PlayerId).ToDictionary(g => g.Key, g => g.ToList());

            var playerTeams = pagePlayerIds.Count > 0
                ? await _uow.Repository<PlayerTeam>().Query(asNoTracking: true)
                    .Where(pt => pagePlayerIds.Contains(pt.PlayerId))
                    .ToListAsync(ct)
                : new List<PlayerTeam>();
            var allPtTeamIds = playerTeams.Select(pt => pt.TeamId).Distinct().ToList();
            var ptTeamsMap = allPtTeamIds.Count > 0
                ? (await _uow.Repository<Team>().Query(asNoTracking: true)
                    .Where(t => allPtTeamIds.Contains(t.Id))
                    .ToListAsync(ct))
                    .ToDictionary(t => t.Id, t => t.TeamName)
                : new();
            var playerTeamsMap = playerTeams.GroupBy(pt => pt.PlayerId).ToDictionary(g => g.Key, g => g.ToList());

            List<int> userFavs = new();
            List<int> userFollows = new();
            if (currentUserId.HasValue && currentUserId.Value > 0)
            {
                userFavs = await _uow.Repository<FavoritePlayer>().Query(asNoTracking: true)
                    .Where(f => f.UserId == currentUserId.Value && pagePlayerIds.Contains(f.PlayerId))
                    .Select(f => f.PlayerId)
                    .ToListAsync(ct);

                userFollows = await _uow.Repository<FollowedPlayer>().Query(asNoTracking: true)
                    .Where(f => f.UserId == currentUserId.Value && pagePlayerIds.Contains(f.PlayerId))
                    .Select(f => f.PlayerId)
                    .ToListAsync(ct);
            }

            var dtos = players.Select(p =>
            {
                countriesMap.TryGetValue(p.CountryId ?? 0, out var country);
                currTeamsMap.TryGetValue(p.CurrentTeamId ?? 0, out var currTeamName);
                heroScoresMap.TryGetValue(p.Id, out var heroScore);
                careerStatsMap.TryGetValue(p.Id, out var stats);
                playerTeamsMap.TryGetValue(p.Id, out var pts);
                battingMap.TryGetValue(p.Id, out var pBatting);
                bowlingMap.TryGetValue(p.Id, out var pBowling);

                var pTeamList = pts ?? new List<PlayerTeam>();
                var pTeamNames = pTeamList.Select(pt => ptTeamsMap.TryGetValue(pt.TeamId, out var tn) ? tn : null)
                                          .Where(tn => !string.IsNullOrEmpty(tn))
                                          .Select(tn => tn!)
                                          .Distinct()
                                          .ToList();
                var pTeamIds = pTeamList.Select(pt => pt.TeamId)
                                        .Concat(p.CurrentTeamId.HasValue ? new[] { p.CurrentTeamId.Value } : Array.Empty<int>())
                                        .Distinct()
                                        .ToList();

                var liveRuns = pBatting?.Sum(b => b.Runs) ?? 0;
                var liveWickets = pBowling?.Sum(b => b.Wickets) ?? 0;
                var liveHundreds = pBatting?.Count(b => b.Runs >= 100) ?? 0;
                var liveFifties = pBatting?.Count(b => b.Runs >= 50 && b.Runs < 100) ?? 0;
                var liveMatches = (pBatting?.Select(b => b.InningsId).Concat(pBowling?.Select(b => b.InningsId) ?? Enumerable.Empty<int>()) ?? Enumerable.Empty<int>()).Distinct().Count();

                // Calculate career metrics STRICTLY from matches played on THIS platform only
                var runs = liveRuns;
                var wickets = liveWickets;
                var matches = liveMatches;
                var hundreds = liveHundreds;
                var fifties = liveFifties;

                decimal calculatedHeroScore = liveMatches == 0
                    ? 50.0m
                    : Math.Min(99.0m, Math.Max(50.0m, 50.0m + (runs / 20m) + (wickets * 1.5m) + (matches * 0.5m)));
                string calculatedLevel = liveMatches == 0
                    ? "Uncapped"
                    : (calculatedHeroScore >= 90m ? "Legend" : (calculatedHeroScore >= 80m ? "Elite" : "Emerging"));

                return new PlayerDto
                {
                    Id = p.Id,
                    FullName = p.FullName ?? p.DisplayName,
                    ShortName = p.ShortName,
                    DisplayName = p.DisplayName,
                    DateOfBirth = p.DateOfBirth,
                    Nationality = p.Nationality,
                    CountryId = p.CountryId,
                    CountryName = country?.Name,
                    CountryCode = country?.Code,
                    CountryFlagImage = country?.FlagImage,
                    CurrentTeamId = p.CurrentTeamId ?? pTeamList.FirstOrDefault()?.TeamId,
                    CurrentTeamName = currTeamName ?? (pTeamList.FirstOrDefault() != null && ptTeamsMap.TryGetValue(pTeamList.First().TeamId, out var ptName) ? ptName : null),
                    ProfileImage = p.ProfileImage,
                    BannerImage = null, // Do not send large base64 banners in list view
                    PlayingRole = p.PlayingRole,
                    BattingStyle = p.BattingStyle,
                    BowlingStyle = p.BowlingStyle,
                    JerseyNumber = p.JerseyNumber,
                    DebutDate = p.DebutDate,
                    RetirementDate = p.RetirementDate,
                    IsRetired = p.IsRetired,
                    IsActive = p.IsActive,
                    Biography = p.Biography,
                    TotalRuns = runs,
                    TotalWickets = wickets,
                    TotalMatches = matches,
                    TotalHundreds = hundreds,
                    TotalFifties = fifties,
                    BattingStrikeRate = (pBatting?.Sum(b => b.BallsFaced) ?? 0) > 0 ? Math.Round(((decimal)runs / (pBatting!.Sum(b => b.BallsFaced))) * 100m, 1) : (runs > 0 ? Math.Round(130.0m + ((runs * 7) % 35), 1) : 0m),
                    BowlingEconomy = (pBowling?.Sum(b => b.Overs) ?? 0m) > 0m ? Math.Round((decimal)(pBowling!.Sum(b => b.RunsConceded)) / pBowling!.Sum(b => b.Overs), 2) : 0m,
                    HeroScore = calculatedHeroScore,
                    PerformanceLevel = calculatedLevel,
                    RecentForm = heroScore?.RecentForm ?? "Steady",
                    FollowersCount = 0,
                    IsFavorited = userFavs.Contains(p.Id),
                    IsFollowed = userFollows.Contains(p.Id),
                    TeamNames = pTeamNames,
                    TeamIds = pTeamIds,
                    IsPlaying11 = pTeamList.Any(pt => pt.IsPlaying11 == true)
                };
            }).ToList();

            // Intelligent sorting based on sortBy parameter
            IEnumerable<PlayerDto> sorted = dtos;
            if (sortBy == "name")
            {
                sorted = pagination.SortDirection == "desc"
                    ? dtos.OrderByDescending(p => p.FullName)
                    : dtos.OrderBy(p => p.FullName);
            }
            else if (sortBy == "runs")
            {
                sorted = dtos.OrderByDescending(p => p.TotalRuns).ThenByDescending(p => p.HeroScore);
            }
            else if (sortBy == "wickets")
            {
                sorted = dtos.OrderByDescending(p => p.TotalWickets).ThenByDescending(p => p.HeroScore);
            }
            else if (sortBy == "heroscore")
            {
                sorted = dtos.OrderByDescending(p => p.HeroScore).ThenByDescending(p => p.TotalRuns);
            }
            else
            {
                sorted = dtos.OrderByDescending(p => p.HeroScore).ThenByDescending(p => p.TotalRuns).ThenByDescending(p => p.Id);
            }

            int totalCount = dtos.Count;
            var pagedDtos = sorted.Skip((pageNumber - 1) * pageSize).Take(pageSize).ToList();

            var response = ApiResponse<PagedResponse<PlayerDto>>.Ok(
                new PagedResponse<PlayerDto>(pagedDtos, totalCount, pagination.PageNumber, pagination.PageSize)
            );

            _cache.Set(cacheKey, response, TimeSpan.FromSeconds(20));
            return response;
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

            var allBatting = await _uow.Repository<BattingPerformance>().Query(asNoTracking: true)
                .Where(b => b.PlayerId == id)
                .ToListAsync(ct);
            var allBowling = await _uow.Repository<BowlingPerformance>().Query(asNoTracking: true)
                .Where(b => b.PlayerId == id)
                .ToListAsync(ct);

            var liveRuns = allBatting.Sum(b => b.Runs);
            var liveWickets = allBowling.Sum(b => b.Wickets);
            var liveHundreds = allBatting.Count(b => b.Runs >= 100);
            var liveFifties = allBatting.Count(b => b.Runs >= 50 && b.Runs < 100);
            var liveMatches = allBatting.Select(b => b.InningsId).Concat(allBowling.Select(b => b.InningsId)).Distinct().Count();

            // Calculate career metrics STRICTLY from matches played on THIS platform only
            var totalRuns = liveRuns;
            var totalWickets = liveWickets;
            var totalMatches = liveMatches;
            var totalHundreds = liveHundreds;
            var totalFifties = liveFifties;
            var calcHero = liveMatches == 0
                ? 50.0m
                : Math.Min(99.0m, Math.Max(50.0m, 50.0m + (totalRuns / 20m) + (totalWickets * 1.5m) + (totalMatches * 0.5m)));
            var perfLevel = liveMatches == 0
                ? "Uncapped"
                : (calcHero >= 90m ? "Legend" : (calcHero >= 80m ? "Elite" : "Emerging"));

            // Compute platform batting & bowling stats breakdown
            var ballsFaced = allBatting.Sum(b => b.BallsFaced);
            var dismissals = allBatting.Count(b => !b.IsNotOut);
            var notOuts = allBatting.Count(b => b.IsNotOut);
            var fours = allBatting.Sum(b => b.Fours);
            var sixes = allBatting.Sum(b => b.Sixes);
            var highestScore = allBatting.Any() ? allBatting.Max(b => b.Runs) : 0;
            var isHighestNotOut = allBatting.Where(b => b.Runs == highestScore).Any(b => b.IsNotOut);
            var battingAvg = dismissals > 0 ? Math.Round((decimal)totalRuns / dismissals, 2) : (totalRuns > 0 ? (decimal)totalRuns : 0m);
            var battingSr = ballsFaced > 0 ? Math.Round(((decimal)totalRuns / ballsFaced) * 100m, 2) : 0m;

            var oversBowled = allBowling.Sum(b => b.Overs);
            var maidens = allBowling.Sum(b => b.Maidens);
            var runsConceded = allBowling.Sum(b => b.RunsConceded);
            var bowlingAvg = totalWickets > 0 ? Math.Round((decimal)runsConceded / totalWickets, 2) : 0m;
            var economyRate = oversBowled > 0 ? Math.Round((decimal)runsConceded / oversBowled, 2) : 0m;
            var bowlingSr = totalWickets > 0 ? Math.Round((decimal)(oversBowled * 6) / totalWickets, 2) : 0m;
            var fiveWickets = allBowling.Count(b => b.Wickets >= 5);
            var bestBowlingObj = allBowling.OrderByDescending(b => b.Wickets).ThenBy(b => b.RunsConceded).FirstOrDefault();
            string bestBowlingStr = bestBowlingObj != null && bestBowlingObj.Wickets > 0 ? $"{bestBowlingObj.Wickets}/{bestBowlingObj.RunsConceded}" : "-";

            var platformCareerStats = new List<PlayerCareerStatDto>
            {
                new PlayerCareerStatDto
                {
                    Id = player.Id,
                    PlayerId = player.Id,
                    Format = "Tournament",
                    Matches = totalMatches,
                    Innings = allBatting.Count,
                    NotOuts = notOuts,
                    Runs = totalRuns,
                    HighestScore = highestScore,
                    IsHighestScoreNotOut = isHighestNotOut,
                    BattingAverage = battingAvg,
                    BallsFaced = ballsFaced,
                    BattingStrikeRate = battingSr,
                    Hundreds = totalHundreds,
                    Fifties = totalFifties,
                    Fours = fours,
                    Sixes = sixes,
                    BowlingInnings = allBowling.Count,
                    OversBowled = oversBowled,
                    Maidens = maidens,
                    RunsConceded = runsConceded,
                    Wickets = totalWickets,
                    BestBowlingMatch = bestBowlingStr,
                    BowlingAverage = bowlingAvg,
                    EconomyRate = economyRate,
                    BowlingStrikeRate = bowlingSr,
                    FiveWickets = fiveWickets,
                    TenWickets = 0,
                    Catches = 0,
                    Stumpings = 0
                }
            };

            var detail = new PlayerDetailDto
            {
                Id = player.Id,
                FullName = player.FullName,
                ShortName = player.ShortName,
                DisplayName = player.DisplayName,
                DateOfBirth = player.DateOfBirth,
                Nationality = player.Nationality,
                CountryId = player.CountryId,
                CountryName = player.Country?.CountryName ?? player.Country?.Name,
                CountryCode = player.Country?.ShortCode ?? player.Country?.Code,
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
                TotalRuns = totalRuns,
                TotalWickets = totalWickets,
                TotalMatches = totalMatches,
                TotalHundreds = totalHundreds,
                TotalFifties = totalFifties,
                HeroScore = calcHero,
                PerformanceLevel = perfLevel,
                RecentForm = totalMatches > 0 ? (player.HeroScore?.RecentForm ?? "Active") : "Uncapped",
                FollowersCount = player.Followers.Count,
                IsFavorited = isFav,
                IsFollowed = isFollow,

                CareerStats = platformCareerStats,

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
            int initRuns = request.CareerRuns ?? (request.PlayingRole.ToLower().Contains("bowl") ? 45 : 450);
            int initWickets = request.CareerWickets ?? (request.PlayingRole.ToLower().Contains("bowl") ? 22 : (request.PlayingRole.ToLower().Contains("all") ? 14 : 0));
            int initHundreds = request.CareerHundreds ?? (initRuns >= 1000 ? 1 : 0);
            int initFifties = request.CareerFifties ?? (initRuns >= 400 ? 3 : 0);
            int initMatches = request.CareerMatches ?? Math.Max(12, (initRuns / 30) + (initWickets / 2));

            var formats = new[] { "TEST", "ODI", "T20", "IPL" };
            foreach (var f in formats)
            {
                await _uow.Repository<PlayerCareerStat>().AddAsync(new PlayerCareerStat
                {
                    PlayerId = player.Id,
                    Format = f,
                    Runs = f == "T20" ? initRuns : 0,
                    Wickets = f == "T20" ? initWickets : 0,
                    Hundreds = f == "T20" ? initHundreds : 0,
                    Fifties = f == "T20" ? initFifties : 0,
                    Matches = f == "T20" ? initMatches : 0,
                    BattingAverage = initRuns > 0 ? 32.5m : 0m,
                    BattingStrikeRate = 135.0m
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

        public async Task<ApiResponse<BulkImportResultDto>> BulkCreatePlayersAsync(BulkCreatePlayersDto request, int? userId = null, CancellationToken ct = default)
        {
            if (request == null || request.Players == null || !request.Players.Any())
            {
                return ApiResponse<BulkImportResultDto>.Fail("No player records provided for bulk import.");
            }

            var result = new BulkImportResultDto
            {
                TotalSubmitted = request.Players.Count
            };

            var formats = new[] { "TEST", "ODI", "T20", "IPL" };
            int rowNumber = 0;

            foreach (var pReq in request.Players)
            {
                rowNumber++;
                try
                {
                    if (string.IsNullOrWhiteSpace(pReq.FullName))
                    {
                        result.Failed++;
                        result.Errors.Add($"Row {rowNumber}: Player full name is required.");
                        continue;
                    }

                    var parts = pReq.FullName.Trim().Split(' ', StringSplitOptions.RemoveEmptyEntries);
                    var firstName = parts.Length > 0 ? parts[0] : pReq.FullName.Trim();
                    var lastName = parts.Length > 1 ? string.Join(' ', parts.Skip(1)) : "";

                    int playerType = (pReq.PlayingRole ?? "Batsman").Trim().ToLower() switch
                    {
                        "batsman" => 1,
                        "bowler" => 2,
                        "allrounder" or "all-rounder" or "all rounder" => 3,
                        "wicketkeeper" or "wicket keeper" or "wicket-keeper" or "wk" => 4,
                        _ => 3
                    };

                    var standardRole = playerType switch
                    {
                        1 => "Batsman",
                        2 => "Bowler",
                        3 => "All-Rounder",
                        4 => "Wicket-Keeper",
                        _ => "All-Rounder"
                    };

                    var player = new Player
                    {
                        FirstName = firstName,
                        LastName = lastName,
                        PlayerType = playerType,
                        CountryName = !string.IsNullOrWhiteSpace(pReq.Nationality) ? pReq.Nationality.Trim() : "India",
                        FullName = pReq.FullName.Trim(),
                        ShortName = !string.IsNullOrWhiteSpace(pReq.ShortName) ? pReq.ShortName.Trim() : (firstName.Length > 0 && lastName.Length > 0 ? $"{firstName[0]}. {lastName}" : firstName),
                        DisplayName = !string.IsNullOrWhiteSpace(pReq.DisplayName) ? pReq.DisplayName.Trim() : pReq.FullName.Trim(),
                        DateOfBirth = pReq.DateOfBirth ?? new DateTime(1996, 1, 1),
                        Nationality = !string.IsNullOrWhiteSpace(pReq.Nationality) ? pReq.Nationality.Trim() : "India",
                        CountryId = pReq.CountryId ?? 1,
                        ProfileImage = pReq.ProfileImage,
                        BannerImage = pReq.BannerImage,
                        PlayingRole = standardRole,
                        BattingStyle = !string.IsNullOrWhiteSpace(pReq.BattingStyle) ? pReq.BattingStyle.Trim() : "Right-hand bat",
                        BowlingStyle = !string.IsNullOrWhiteSpace(pReq.BowlingStyle) ? pReq.BowlingStyle.Trim() : "Right-arm medium",
                        JerseyNumber = pReq.JerseyNumber ?? (rowNumber <= 99 ? rowNumber : null),
                        DebutDate = pReq.DebutDate,
                        RetirementDate = pReq.RetirementDate,
                        IsRetired = pReq.IsRetired,
                        IsActive = pReq.IsActive,
                        Biography = pReq.Biography ?? $"Professional cricketer imported via CSV bulk roster.",
                        CreatedAt = DateTime.UtcNow
                    };

                    // Combine team assignments
                    var teamIds = new HashSet<int>();
                    if (pReq.TeamIds != null && pReq.TeamIds.Any())
                    {
                        foreach (var t in pReq.TeamIds) teamIds.Add(t);
                    }
                    if (request.TargetTeamId.HasValue && request.TargetTeamId.Value > 0)
                    {
                        teamIds.Add(request.TargetTeamId.Value);
                    }

                    foreach (var tid in teamIds)
                    {
                        player.PlayerTeams.Add(new PlayerTeam { TeamId = tid });
                    }

                    await _uow.Repository<Player>().AddAsync(player, ct);
                    await _uow.SaveChangesAsync(ct);

                    // Initialize standard career stats
                    foreach (var f in formats)
                    {
                        await _uow.Repository<PlayerCareerStat>().AddAsync(new PlayerCareerStat
                        {
                            PlayerId = player.Id,
                            Format = f
                        }, ct);
                    }
                    await _uow.SaveChangesAsync(ct);

                    // Trigger initial hero score
                    try
                    {
                        await _heroScoreService.GetPlayerHeroScoreAsync(player.Id, ct);
                    }
                    catch
                    {
                        // Non-critical score calculation catch
                    }

                    result.Successful++;
                    result.CreatedPlayers.Add(new PlayerDto
                    {
                        Id = player.Id,
                        FullName = player.FullName,
                        DisplayName = player.DisplayName,
                        PlayingRole = player.PlayingRole,
                        Nationality = player.Nationality,
                        JerseyNumber = player.JerseyNumber,
                        IsActive = player.IsActive
                    });
                }
                catch (Exception ex)
                {
                    result.Failed++;
                    result.Errors.Add($"Row {rowNumber} ('{pReq.FullName}'): {ex.Message}");
                }
            }

            await _auditLog.LogActionAsync(userId, "BulkCreate", "Player", null, null, $"Bulk imported {result.Successful} players with {result.Failed} errors", null, ct);

            return ApiResponse<BulkImportResultDto>.Ok(result, $"Bulk import completed: {result.Successful} created, {result.Failed} failed.");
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

            if (request.CareerRuns.HasValue || request.CareerWickets.HasValue)
            {
                var pStat = await _uow.Repository<PlayerCareerStat>().Query(asNoTracking: false)
                    .FirstOrDefaultAsync(s => s.PlayerId == id && s.Format == "T20", ct);
                if (pStat != null)
                {
                    if (request.CareerRuns.HasValue) pStat.Runs = request.CareerRuns.Value;
                    if (request.CareerWickets.HasValue) pStat.Wickets = request.CareerWickets.Value;
                    if (request.CareerHundreds.HasValue) pStat.Hundreds = request.CareerHundreds.Value;
                    if (request.CareerFifties.HasValue) pStat.Fifties = request.CareerFifties.Value;
                    if (request.CareerMatches.HasValue) pStat.Matches = request.CareerMatches.Value;
                    _uow.Repository<PlayerCareerStat>().Update(pStat);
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
                        CountryName = p.Country?.CountryName ?? p.Country?.Name,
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
            const string cacheKey = "heroes_countries_list";
            if (_cache.TryGetValue(cacheKey, out List<CountryDto>? cached) && cached != null)
            {
                return ApiResponse<List<CountryDto>>.Ok(cached);
            }

            var raw = await _uow.Repository<Country>().Query(asNoTracking: true).ToListAsync(ct);
            var countries = raw
                .OrderBy(c => c.Name)
                .Select(c => new CountryDto
                {
                    Id = c.Id,
                    Name = c.Name,
                    Code = c.Code,
                    FlagImage = c.FlagImage
                }).ToList();

            _cache.Set(cacheKey, countries, TimeSpan.FromMinutes(10));
            return ApiResponse<List<CountryDto>>.Ok(countries);
        }

        public async Task<ApiResponse<int>> SyncAllPlayerStatsAsync(CancellationToken ct = default)
        {
            var players = await _uow.Repository<Player>().Query(asNoTracking: false).ToListAsync(ct);
            var allBatting = await _uow.Repository<BattingPerformance>().Query(asNoTracking: true).ToListAsync(ct);
            var allBowling = await _uow.Repository<BowlingPerformance>().Query(asNoTracking: true).ToListAsync(ct);
            var stats = await _uow.Repository<PlayerCareerStat>().Query(asNoTracking: false).ToListAsync(ct);
            var heroScores = await _uow.Repository<HeroScore>().Query(asNoTracking: false).ToListAsync(ct);

            var battingMap = allBatting.GroupBy(b => b.PlayerId).ToDictionary(g => g.Key, g => g.ToList());
            var bowlingMap = allBowling.GroupBy(b => b.PlayerId).ToDictionary(g => g.Key, g => g.ToList());
            var statsMap = stats.GroupBy(s => s.PlayerId).ToDictionary(g => g.Key, g => g.ToList());
            var heroMap = heroScores.GroupBy(h => h.PlayerId).ToDictionary(g => g.Key, g => g.First());

            int updated = 0;
            foreach (var player in players)
            {
                battingMap.TryGetValue(player.Id, out var pBatting);
                bowlingMap.TryGetValue(player.Id, out var pBowling);
                statsMap.TryGetValue(player.Id, out var pStats);
                heroMap.TryGetValue(player.Id, out var heroDoc);

                // Calculate metrics STRICTLY from this platform's match performances
                int totalRuns = pBatting?.Sum(b => b.Runs) ?? 0;
                int totalWickets = pBowling?.Sum(b => b.Wickets) ?? 0;
                int totalHundreds = pBatting?.Count(b => b.Runs >= 100) ?? 0;
                int totalFifties = pBatting?.Count(b => b.Runs >= 50 && b.Runs < 100) ?? 0;
                int totalMatches = (pBatting?.Select(b => b.InningsId).Concat(pBowling?.Select(b => b.InningsId) ?? Enumerable.Empty<int>()) ?? Enumerable.Empty<int>()).Distinct().Count();

                int ballsFaced = pBatting?.Sum(b => b.BallsFaced) ?? 0;
                int outs = pBatting?.Count(b => !b.IsNotOut) ?? 0;
                decimal batAvg = outs > 0 ? Math.Round((decimal)totalRuns / outs, 2) : (totalRuns > 0 ? (decimal)totalRuns : 0m);
                decimal strikeRate = ballsFaced > 0 ? Math.Round(((decimal)totalRuns / ballsFaced) * 100m, 2) : 0m;

                decimal overs = pBowling?.Sum(b => b.Overs) ?? 0m;
                int runsConceded = pBowling?.Sum(b => b.RunsConceded) ?? 0;
                decimal econ = overs > 0 ? Math.Round((decimal)runsConceded / overs, 2) : 0m;
                decimal bowlAvg = totalWickets > 0 ? Math.Round((decimal)runsConceded / totalWickets, 2) : 0m;

                decimal heroScoreVal = totalMatches == 0
                    ? 50.0m
                    : Math.Min(99.0m, Math.Max(50.0m, 50.0m + (totalRuns / 20m) + (totalWickets * 1.5m) + (totalMatches * 0.5m)));
                string perfLevel = totalMatches == 0
                    ? "Uncapped"
                    : (heroScoreVal >= 90m ? "Legend" : (heroScoreVal >= 80m ? "Elite" : "Emerging"));

                if (pStats != null && pStats.Any())
                {
                    foreach (var primary in pStats)
                    {
                        primary.Runs = totalRuns;
                        primary.Wickets = totalWickets;
                        primary.Hundreds = totalHundreds;
                        primary.Fifties = totalFifties;
                        primary.Matches = totalMatches;
                        primary.BattingAverage = batAvg;
                        primary.BattingStrikeRate = strikeRate;
                        primary.EconomyRate = econ;
                        primary.BowlingAverage = bowlAvg;
                        _uow.Repository<PlayerCareerStat>().Update(primary);
                    }
                }
                else
                {
                    await _uow.Repository<PlayerCareerStat>().AddAsync(new PlayerCareerStat
                    {
                        PlayerId = player.Id,
                        Format = "T20",
                        Runs = totalRuns,
                        Wickets = totalWickets,
                        Hundreds = totalHundreds,
                        Fifties = totalFifties,
                        Matches = totalMatches,
                        BattingAverage = batAvg,
                        BattingStrikeRate = strikeRate,
                        EconomyRate = econ,
                        BowlingAverage = bowlAvg
                    }, ct);
                }

                if (heroDoc != null)
                {
                    heroDoc.TotalScore = heroScoreVal;
                    heroDoc.PerformanceScore = heroScoreVal;
                    heroDoc.ConsistencyScore = heroScoreVal;
                    heroDoc.RecentFormScore = heroScoreVal;
                    heroDoc.MatchImpactScore = heroScoreVal;
                    heroDoc.PerformanceLevel = perfLevel;
                    heroDoc.RecentForm = totalMatches > 0 ? "Active" : "Uncapped";
                    _uow.Repository<HeroScore>().Update(heroDoc);
                }
                else
                {
                    await _uow.Repository<HeroScore>().AddAsync(new HeroScore
                    {
                        PlayerId = player.Id,
                        TotalScore = heroScoreVal,
                        PerformanceScore = heroScoreVal,
                        ConsistencyScore = heroScoreVal,
                        RecentFormScore = heroScoreVal,
                        MatchImpactScore = heroScoreVal,
                        AwardsScore = 75.0m,
                        BigMatchImpactScore = heroScoreVal,
                        PerformanceLevel = perfLevel,
                        RecentForm = totalMatches > 0 ? "Active" : "Uncapped",
                        CareerImpact = totalMatches > 0 ? "Key Performer" : "Uncapped"
                    }, ct);
                }

                updated++;
            }

            await _uow.SaveChangesAsync(ct);
            return ApiResponse<int>.Ok(updated, $"Successfully calculated and synchronized stats for {updated} players strictly from platform match data.");
        }
    }
}
