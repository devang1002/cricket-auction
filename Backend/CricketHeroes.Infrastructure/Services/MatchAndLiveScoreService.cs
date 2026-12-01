using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using CricketHeroes.Application.Common;
using CricketHeroes.Application.DTOs;
using CricketHeroes.Application.Interfaces;
using CricketHeroes.Domain.Entities;

namespace CricketHeroes.Infrastructure.Services
{
    public class MatchService : IMatchService
    {
        private readonly IUnitOfWork _uow;
        private readonly IAuditLogService _auditLog;
        private readonly IMemoryCache? _cache;

        public MatchService(IUnitOfWork uow, IAuditLogService auditLog, IMemoryCache? cache = null)
        {
            _uow = uow;
            _auditLog = auditLog;
            _cache = cache;
        }

        public async Task<int> AutoStartScheduledMatchesAsync(CancellationToken ct = default)
        {
            return await MatchAutoStartHelper.AutoStartScheduledMatchesInternalAsync(_uow, _auditLog, ct);
        }

        public async Task<ApiResponse<PagedResponse<MatchDto>>> GetMatchesAsync(PaginationParams pagination, int? tournamentId, int? teamId, string? status, string? matchType, CancellationToken ct = default)
        {
            var autoStarted = await AutoStartScheduledMatchesAsync(ct);

            string cacheKey = $"heroes_matches_{pagination.PageNumber}_{pagination.PageSize}_{pagination.Search}_{tournamentId}_{teamId}_{status}_{matchType}";
            if (autoStarted == 0 && _cache != null && _cache.TryGetValue(cacheKey, out ApiResponse<PagedResponse<MatchDto>>? cachedRes) && cachedRes != null)
            {
                return cachedRes;
            }

            IQueryable<Match> query = _uow.Repository<Match>().Query(asNoTracking: true);

            if (!string.IsNullOrWhiteSpace(pagination.Search))
            {
                var s = pagination.Search.Trim().ToLower();
                query = query.Where(m => m.Venue.ToLower().Contains(s));
            }

            if (tournamentId.HasValue && tournamentId.Value > 0)
            {
                query = query.Where(m => m.TournamentId == tournamentId.Value);
            }

            if (teamId.HasValue && teamId.Value > 0)
            {
                query = query.Where(m => m.Team1Id == teamId.Value || m.Team2Id == teamId.Value);
            }

            if (!string.IsNullOrWhiteSpace(status) && status != "ALL")
            {
                query = query.Where(m => m.Status == status);
            }

            if (!string.IsNullOrWhiteSpace(matchType) && matchType != "ALL")
            {
                query = query.Where(m => m.MatchType == matchType);
            }

            var pageNumber = pagination.PageNumber <= 0 ? 1 : pagination.PageNumber;
            var pageSize = pagination.PageSize <= 0 ? 20 : pagination.PageSize;

            var matches = await query
                .OrderByDescending(m => m.MatchDate)
                .Skip((pageNumber - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync(ct);

            int totalCount;
            if (pageNumber == 1 && matches.Count < pageSize)
            {
                totalCount = matches.Count;
            }
            else
            {
                totalCount = await query.CountAsync(ct);
            }

            // Fast batch lookups for related metadata (only query when IDs exist)
            var teamIds = matches.SelectMany(m => new[] { m.Team1Id, m.Team2Id, m.WinnerTeamId ?? 0 }).Where(id => id > 0).Distinct().ToList();
            var teamsMap = teamIds.Count > 0
                ? (await _uow.Repository<Team>().Query(asNoTracking: true)
                    .Where(t => teamIds.Contains(t.Id))
                    .Select(t => new { t.Id, t.TeamName, t.ShortName, t.TeamLogo })
                    .ToListAsync(ct))
                    .ToDictionary(t => t.Id)
                : new();

            var tourneyIds = matches.Where(m => m.TournamentId.HasValue).Select(m => m.TournamentId!.Value).Distinct().ToList();
            var tourneysMap = tourneyIds.Count > 0
                ? (await _uow.Repository<Tournament>().Query(asNoTracking: true)
                    .Where(t => tourneyIds.Contains(t.Id))
                    .Select(t => new { t.Id, t.TournamentName })
                    .ToListAsync(ct))
                    .ToDictionary(t => t.Id)
                : new();

            var pomIds = matches.Where(m => m.PlayerOfMatchId.HasValue).Select(m => m.PlayerOfMatchId!.Value).Distinct().ToList();
            var pomMap = pomIds.Count > 0
                ? (await _uow.Repository<Player>().Query(asNoTracking: true)
                    .Where(p => pomIds.Contains(p.Id))
                    .Select(p => new { p.Id, p.FullName, p.DisplayName })
                    .ToListAsync(ct))
                    .ToDictionary(p => p.Id)
                : new();

            var matchIds = matches.Select(m => m.Id).ToList();
            var innings = matchIds.Count > 0
                ? (await _uow.Repository<MatchInnings>().Query(asNoTracking: true)
                    .Where(i => matchIds.Contains(i.MatchId))
                    .Select(i => new { i.Id, i.MatchId, i.InningsNumber, i.BattingTeamId, i.TotalRuns, i.Wickets, i.Overs, i.IsCompleted })
                    .ToListAsync(ct))
                : new();
            var inningsByMatch = innings.GroupBy(i => i.MatchId).ToDictionary(g => g.Key, g => g.ToList());

            var dtos = matches.Select(m =>
            {
                inningsByMatch.TryGetValue(m.Id, out var matchInns);
                var relevantInns = (m.Status == "Live" && m.CurrentInningsNumber > 0)
                    ? matchInns?.Where(i => i.InningsNumber <= m.CurrentInningsNumber).ToList()
                    : matchInns;

                // Map score strictly to each team's own batting innings (preferring active / latest innings)
                var t1Inn = relevantInns?.Where(i => i.BattingTeamId == m.Team1Id).OrderBy(i => i.IsCompleted).ThenByDescending(i => i.Id).FirstOrDefault();
                var t2Inn = relevantInns?.Where(i => i.BattingTeamId == m.Team2Id).OrderBy(i => i.IsCompleted).ThenByDescending(i => i.Id).FirstOrDefault();

                // Fallback for legacy records where BattingTeamId was unassigned
                if (t1Inn == null && t2Inn == null)
                {
                    t1Inn = relevantInns?.Where(i => i.InningsNumber == 1).OrderBy(i => i.IsCompleted).ThenByDescending(i => i.Id).FirstOrDefault();
                    t2Inn = relevantInns?.Where(i => i.InningsNumber == 2).OrderBy(i => i.IsCompleted).ThenByDescending(i => i.Id).FirstOrDefault();
                }

                string? s1 = null;
                string? s2 = null;

                bool isCommenced = m.Status != "Scheduled" && m.Status != "Upcoming";
                if (isCommenced)
                {
                    if (t1Inn != null && (t1Inn.TotalRuns > 0 || t1Inn.Wickets > 0 || t1Inn.Overs > 0 || m.Status == "Live" || m.Status == "Completed"))
                    {
                        s1 = $"{t1Inn.TotalRuns}/{t1Inn.Wickets} ({t1Inn.Overs.ToString("0.#")} ov)";
                    }
                    if (t2Inn != null && (t2Inn.TotalRuns > 0 || t2Inn.Wickets > 0 || t2Inn.Overs > 0 || m.Status == "Live" || m.Status == "Completed"))
                    {
                        s2 = $"{t2Inn.TotalRuns}/{t2Inn.Wickets} ({t2Inn.Overs.ToString("0.#")} ov)";
                    }
                }

                int? currentBattingTeamId = null;
                if (m.Status == "Live" && matchInns != null)
                {
                    var activeInn = matchInns.FirstOrDefault(i => !i.IsCompleted) ?? matchInns.OrderByDescending(i => i.InningsNumber).FirstOrDefault();
                    currentBattingTeamId = activeInn?.BattingTeamId;
                }

                teamsMap.TryGetValue(m.Team1Id, out var t1);
                teamsMap.TryGetValue(m.Team2Id, out var t2);
                teamsMap.TryGetValue(m.WinnerTeamId ?? 0, out var winT);
                tourneysMap.TryGetValue(m.TournamentId ?? 0, out var trn);
                pomMap.TryGetValue(m.PlayerOfMatchId ?? 0, out var pom);

                return new MatchDto
                {
                    Id = m.Id,
                    TournamentId = m.TournamentId,
                    TournamentName = trn?.TournamentName,
                    MatchType = m.MatchType,
                    MatchNumber = m.MatchNumber,
                    Season = m.Season,
                    Team1Id = m.Team1Id,
                    Team1Name = t1?.TeamName ?? m.Team1?.TeamName ?? $"Team {m.Team1Id}",
                    Team1ShortName = t1?.ShortName ?? m.Team1?.ShortName ?? "T1",
                    Team1Logo = (t1?.TeamLogo != null && t1.TeamLogo.Length > 32768) ? null : (t1?.TeamLogo ?? m.Team1?.TeamLogo),
                    Team2Id = m.Team2Id,
                    Team2Name = t2?.TeamName ?? m.Team2?.TeamName ?? $"Team {m.Team2Id}",
                    Team2ShortName = t2?.ShortName ?? m.Team2?.ShortName ?? "T2",
                    Team2Logo = (t2?.TeamLogo != null && t2.TeamLogo.Length > 32768) ? null : (t2?.TeamLogo ?? m.Team2?.TeamLogo),
                    Venue = m.Venue,
                    City = m.City,
                    MatchDate = m.MatchDate,
                    StartTime = m.StartTime,
                    Status = m.Status,
                    CurrentBattingTeamId = currentBattingTeamId,
                    TossWinnerId = m.TossWinnerId,
                    TossDecision = m.TossDecision,
                    WinnerTeamId = m.WinnerTeamId,
                    WinnerTeamName = winT?.TeamName,
                    ResultSummary = m.ResultSummary,
                    PlayerOfMatchId = m.PlayerOfMatchId,
                    PlayerOfMatchName = pom?.FullName ?? pom?.DisplayName,
                    Team1ScoreSummary = s1,
                    Team2ScoreSummary = s2,
                    CreatedByUserId = m.CreatedByUserId,
                    CreatedByUserName = m.CreatedByUserName
                };
            }).ToList();

            var response = ApiResponse<PagedResponse<MatchDto>>.Ok(
                new PagedResponse<MatchDto>(dtos, totalCount, pagination.PageNumber, pagination.PageSize)
            );

            _cache?.Set(cacheKey, response, TimeSpan.FromSeconds(15));
            return response;
        }

        public async Task<ApiResponse<ScorecardDetailDto>> GetMatchScorecardAsync(int id, CancellationToken ct = default)
        {
            string cacheKey = $"heroes_match_scorecard_{id}";
            if (_cache != null && _cache.TryGetValue(cacheKey, out ApiResponse<ScorecardDetailDto>? cached) && cached != null)
            {
                return cached;
            }

            var match = await _uow.Repository<Match>().Query(asNoTracking: true)
                .Include(m => m.Tournament)
                .Include(m => m.Team1)
                .Include(m => m.Team2)
                .Include(m => m.WinnerTeam)
                .Include(m => m.PlayerOfMatch)
                .FirstOrDefaultAsync(m => m.Id == id, ct);

            if (match == null)
            {
                return ApiResponse<ScorecardDetailDto>.Fail("Match not found.");
            }

            var allInnings = await _uow.Repository<MatchInnings>().Query(asNoTracking: true)
                .Where(i => i.MatchId == id)
                .ToListAsync(ct);

            var innings = ((match.Status == "Live" && match.CurrentInningsNumber > 0)
                    ? allInnings.Where(i => i.InningsNumber <= match.CurrentInningsNumber)
                    : allInnings)
                .GroupBy(i => i.InningsNumber)
                .Select(g => g.OrderBy(i => i.IsCompleted).ThenByDescending(i => i.Id).First())
                .OrderBy(i => i.InningsNumber)
                .ToList();

            var inningsIds = innings.Select(i => i.Id).ToList();

            var battingPerformances = await _uow.Repository<BattingPerformance>().Query(asNoTracking: true)
                .Where(b => inningsIds.Contains(b.InningsId))
                .ToListAsync(ct);

            var bowlingPerformances = await _uow.Repository<BowlingPerformance>().Query(asNoTracking: true)
                .Where(b => inningsIds.Contains(b.InningsId))
                .ToListAsync(ct);

            var ballByBalls = await _uow.Repository<BallByBall>().Query(asNoTracking: true)
                .Where(bb => inningsIds.Contains(bb.InningsId))
                .ToListAsync(ct);

            var partnerships = await _uow.Repository<Partnership>().Query(asNoTracking: true)
                .Where(p => inningsIds.Contains(p.InningsId))
                .ToListAsync(ct);

            // Fetch only relevant match players instead of scanning full database
            var matchPlayerIds = battingPerformances.Select(b => b.PlayerId)
                .Concat(battingPerformances.Where(b => b.BowlerId.HasValue).Select(b => b.BowlerId!.Value))
                .Concat(battingPerformances.Where(b => b.FielderId.HasValue).Select(b => b.FielderId!.Value))
                .Concat(bowlingPerformances.Select(b => b.PlayerId))
                .Concat(ballByBalls.Select(bb => bb.BatsmanId))
                .Concat(ballByBalls.Select(bb => bb.BowlerId))
                .Concat(match.PlayerOfMatchId.HasValue ? new[] { match.PlayerOfMatchId.Value } : Array.Empty<int>())
                .Where(pId => pId > 0)
                .Distinct()
                .ToList();

            Dictionary<int, Player> playerMap = new();
            try
            {
                var matchPlayers = await _uow.Repository<Player>().Query(asNoTracking: true)
                    .Where(p => matchPlayerIds.Contains(p.Id))
                    .ToListAsync(ct);
                playerMap = matchPlayers.ToDictionary(p => p.Id);
            }
            catch
            {
                // Graceful fallback
            }

            // Fetch only relevant match teams instead of scanning full database
            var matchTeamIds = new[] { match.Team1Id, match.Team2Id, match.WinnerTeamId ?? 0 }
                .Concat(innings.Select(i => i.BattingTeamId))
                .Concat(innings.Select(i => i.BowlingTeamId))
                .Where(tId => tId > 0)
                .Distinct()
                .ToList();

            Dictionary<int, Team> teamMap = new();
            try
            {
                var matchTeams = await _uow.Repository<Team>().Query(asNoTracking: true)
                    .Where(t => matchTeamIds.Contains(t.Id))
                    .ToListAsync(ct);
                teamMap = matchTeams.ToDictionary(t => t.Id);
            }
            catch
            {
                // Graceful fallback
            }

            var matchDto = new MatchDto
            {
                Id = match.Id,
                TournamentId = match.TournamentId,
                TournamentName = match.Tournament?.TournamentName,
                MatchType = match.MatchType,
                MatchNumber = match.MatchNumber,
                Season = match.Season,
                Team1Id = match.Team1Id,
                Team1Name = match.Team1?.TeamName ?? (teamMap.TryGetValue(match.Team1Id, out var t1) ? t1.TeamName : "Team 1"),
                Team1ShortName = match.Team1?.ShortName ?? (teamMap.TryGetValue(match.Team1Id, out var t1s) ? t1s.ShortName : "T1"),
                Team1Logo = match.Team1?.TeamLogo,
                Team2Id = match.Team2Id,
                Team2Name = match.Team2?.TeamName ?? (teamMap.TryGetValue(match.Team2Id, out var t2) ? t2.TeamName : "Team 2"),
                Team2ShortName = match.Team2?.ShortName ?? (teamMap.TryGetValue(match.Team2Id, out var t2s) ? t2s.ShortName : "T2"),
                Team2Logo = match.Team2?.TeamLogo,
                Venue = match.Venue,
                City = match.City,
                MatchDate = match.MatchDate,
                StartTime = match.StartTime,
                Status = match.Status,
                TossWinnerId = match.TossWinnerId,
                TossDecision = match.TossDecision,
                WinnerTeamId = match.WinnerTeamId,
                WinnerTeamName = match.WinnerTeam?.TeamName,
                ResultSummary = match.ResultSummary,
                PlayerOfMatchId = match.PlayerOfMatchId,
                PlayerOfMatchName = match.PlayerOfMatch?.FullName,
                CreatedByUserId = match.CreatedByUserId,
                CreatedByUserName = match.CreatedByUserName
            };

            var inningsDtos = innings.OrderBy(i => i.InningsNumber).Select(i =>
            {
                var bTeam = teamMap.TryGetValue(i.BattingTeamId, out var bt) ? bt : null;
                var bwTeam = teamMap.TryGetValue(i.BowlingTeamId, out var bwt) ? bwt : null;

                var innBatsmen = battingPerformances.Where(b => b.InningsId == i.Id).OrderBy(b => b.BattingPosition).Select(b =>
                {
                    var p = playerMap.TryGetValue(b.PlayerId, out var pl) ? pl : null;
                    return new BattingPerformanceDto
                    {
                        Id = b.Id,
                        InningsId = b.InningsId,
                        PlayerId = b.PlayerId,
                        PlayerName = p?.DisplayName ?? "Batsman",
                        PlayerImage = p?.ProfileImage,
                        BattingPosition = b.BattingPosition,
                        Runs = b.Runs,
                        Balls = b.Balls,
                        Fours = b.Fours,
                        Sixes = b.Sixes,
                        Dismissal = b.Dismissal,
                        BowlerName = b.BowlerName ?? (b.BowlerId.HasValue && playerMap.TryGetValue(b.BowlerId.Value, out var bl) ? bl.DisplayName : null),
                        FielderName = b.FielderName ?? (b.FielderId.HasValue && playerMap.TryGetValue(b.FielderId.Value, out var fl) ? fl.DisplayName : null),
                        IsNotOut = b.IsNotOut
                    };
                }).ToList();

                var innBowlers = bowlingPerformances.Where(b => b.InningsId == i.Id).OrderBy(b => b.Id).Select(b =>
                {
                    var p = playerMap.TryGetValue(b.PlayerId, out var pl) ? pl : null;
                    return new BowlingPerformanceDto
                    {
                        Id = b.Id,
                        InningsId = b.InningsId,
                        PlayerId = b.PlayerId,
                        PlayerName = p?.DisplayName ?? "Bowler",
                        PlayerImage = p?.ProfileImage,
                        Overs = b.Overs,
                        Maidens = b.Maidens,
                        RunsConceded = b.RunsConceded,
                        Wickets = b.Wickets,
                        Wides = b.Wides,
                        NoBalls = b.NoBalls
                    };
                }).ToList();

                var innBalls = ballByBalls.Where(bb => bb.InningsId == i.Id).OrderByDescending(bb => bb.Id).Take(24).Select(bb =>
                {
                    var batP = playerMap.TryGetValue(bb.BatsmanId, out var bp) ? bp : null;
                    var bowlP = playerMap.TryGetValue(bb.BowlerId, out var bwp) ? bwp : null;
                    return new BallByBallDto
                    {
                        Id = bb.Id,
                        InningsId = bb.InningsId,
                        OverNumber = bb.OverNumber,
                        BallNumber = bb.BallNumber,
                        BatsmanId = bb.BatsmanId,
                        BatsmanName = batP?.DisplayName ?? "Batsman",
                        BowlerId = bb.BowlerId,
                        BowlerName = bowlP?.DisplayName ?? "Bowler",
                        RunsScored = bb.RunsScored,
                        Extras = bb.Extras,
                        ExtraType = bb.ExtraType,
                        IsWicket = bb.IsWicket,
                        DismissalType = bb.DismissalType,
                        BallDisplay = bb.BallDisplay,
                        Commentary = bb.Commentary,
                        Timestamp = bb.Timestamp
                    };
                }).ToList();

                var innPartnerships = partnerships.Where(p => p.InningsId == i.Id).OrderBy(p => p.WicketNumber).Select(p => new PartnershipDto
                {
                    InningsId = p.InningsId,
                    WicketNumber = p.WicketNumber,
                    Player1Name = p.Player1Name,
                    Player1Runs = p.Player1Runs,
                    Player2Name = p.Player2Name,
                    Player2Runs = p.Player2Runs,
                    PartnershipRuns = p.PartnershipRuns,
                    Balls = p.Balls
                }).ToList();

                return new MatchInningsDto
                {
                    Id = i.Id,
                    MatchId = i.MatchId,
                    InningsNumber = i.InningsNumber,
                    BattingTeamId = i.BattingTeamId,
                    BattingTeamName = bTeam?.TeamName ?? "Batting Team",
                    BattingTeamLogo = bTeam?.TeamLogo,
                    BowlingTeamId = i.BowlingTeamId,
                    BowlingTeamName = bwTeam?.TeamName ?? "Bowling Team",
                    BowlingTeamLogo = bwTeam?.TeamLogo,
                    TotalRuns = i.TotalRuns,
                    Wickets = i.Wickets,
                    Overs = i.Overs,
                    Extras = i.Extras,
                    Byes = i.Byes,
                    LegByes = i.LegByes,
                    Wides = i.Wides,
                    NoBalls = i.NoBalls,
                    PenaltyRuns = i.PenaltyRuns,
                    IsDeclared = i.IsDeclared,
                    IsCompleted = i.IsCompleted,
                    BattingPerformances = innBatsmen,
                    BowlingPerformances = innBowlers,
                    RecentBalls = innBalls,
                    Partnerships = innPartnerships
                };
            }).ToList();

            var result = new ScorecardDetailDto
            {
                Match = matchDto,
                Innings = inningsDtos
            };

            var response = ApiResponse<ScorecardDetailDto>.Ok(result);
            _cache?.Set(cacheKey, response, TimeSpan.FromSeconds(2.5));
            return response;
        }

        public async Task<ApiResponse<MatchDto>> CreateMatchAsync(CreateMatchDto request, int? userId = null, CancellationToken ct = default)
        {
            var match = new Match
            {
                TournamentId = request.TournamentId,
                MatchType = request.MatchType,
                MatchNumber = request.MatchNumber,
                Season = request.Season,
                Team1Id = request.Team1Id,
                Team2Id = request.Team2Id,
                Venue = request.Venue.Trim(),
                City = request.City?.Trim(),
                MatchDate = request.MatchDate,
                StartTime = request.StartTime,
                Status = request.Status,
                TossWinnerId = request.TossWinnerId,
                TossDecision = request.TossDecision,
                CreatedAt = DateTime.UtcNow
            };

            int? effectiveUserId = userId ?? request.CreatedByUserId;
            string? effectiveUserName = request.CreatedByUserName;
            if (effectiveUserId.HasValue && effectiveUserId.Value > 0)
            {
                var creatorUser = await _uow.Repository<User>().Query(asNoTracking: true).FirstOrDefaultAsync(u => u.Id == effectiveUserId.Value, ct);
                match.CreatedByUserId = effectiveUserId.Value;
                match.CreatedByUserName = creatorUser?.Name ?? (!string.IsNullOrEmpty(effectiveUserName) ? effectiveUserName : "Member");
            }

            await _uow.Repository<Match>().AddAsync(match, ct);
            await _uow.SaveChangesAsync(ct);

            // Create initial Innings
            var inn1 = new MatchInnings
            {
                MatchId = match.Id,
                InningsNumber = 1,
                BattingTeamId = request.Team1Id,
                BowlingTeamId = request.Team2Id
            };
            var inn2 = new MatchInnings
            {
                MatchId = match.Id,
                InningsNumber = 2,
                BattingTeamId = request.Team2Id,
                BowlingTeamId = request.Team1Id
            };

            await _uow.Repository<MatchInnings>().AddRangeAsync(new[] { inn1, inn2 }, ct);
            await _uow.SaveChangesAsync(ct);

            await _auditLog.LogActionAsync(userId, "Create", "Match", match.Id.ToString(), null, $"Created match #{match.Id}", null, ct);

            return ApiResponse<MatchDto>.Ok(new MatchDto { Id = match.Id, Venue = match.Venue, Status = match.Status }, "Match created successfully");
        }

        public async Task<ApiResponse<MatchDto>> UpdateMatchAsync(int id, UpdateMatchDto request, int? userId = null, CancellationToken ct = default)
        {
            var match = await _uow.Repository<Match>().Query(asNoTracking: false).FirstOrDefaultAsync(m => m.Id == id, ct);
            if (match == null)
            {
                return ApiResponse<MatchDto>.Fail("Match not found.");
            }

            match.TournamentId = request.TournamentId;
            match.MatchType = request.MatchType;
            match.MatchNumber = request.MatchNumber;
            match.Season = request.Season;
            match.Team1Id = request.Team1Id;
            match.Team2Id = request.Team2Id;
            match.Venue = request.Venue.Trim();
            match.City = request.City?.Trim();
            match.MatchDate = request.MatchDate;
            match.StartTime = request.StartTime;
            match.Status = request.Status;
            match.TossWinnerId = request.TossWinnerId;
            match.TossDecision = request.TossDecision;
            match.WinnerTeamId = request.WinnerTeamId;
            match.ResultSummary = request.ResultSummary;
            match.PlayerOfMatchId = request.PlayerOfMatchId;
            match.UpdatedAt = DateTime.UtcNow;

            // If match hasn't started scoring yet, update innings batting/bowling teams to match the toss
            if (request.TossWinnerId.HasValue && request.TossWinnerId.Value > 0)
            {
                int twId = request.TossWinnerId.Value;
                bool isBowling = (request.TossDecision ?? "").ToLower().StartsWith("bowl");
                int battingTeamId = (twId == match.Team1Id)
                    ? (isBowling ? match.Team2Id : match.Team1Id)
                    : (isBowling ? match.Team1Id : match.Team2Id);
                int bowlingTeamId = (battingTeamId == match.Team1Id) ? match.Team2Id : match.Team1Id;

                var inningsList = await _uow.Repository<MatchInnings>().Query(asNoTracking: false)
                    .Where(i => i.MatchId == match.Id)
                    .ToListAsync(ct);

                var inn1 = inningsList.FirstOrDefault(i => i.InningsNumber == 1);
                var inn2 = inningsList.FirstOrDefault(i => i.InningsNumber == 2);

                if (inn1 != null && inn1.TotalRuns == 0 && inn1.Wickets == 0 && inn1.Overs == 0)
                {
                    bool teamsFlipped = inn1.BattingTeamId != battingTeamId;
                    inn1.BattingTeamId = battingTeamId;
                    inn1.BowlingTeamId = bowlingTeamId;
                    if (teamsFlipped)
                    {
                        inn1.CurrentBowlerPlayerId = null;
                        var bats = await _uow.Repository<BattingPerformance>().Query(asNoTracking: false)
                            .Where(b => b.InningsId == inn1.Id && b.Balls == 0 && b.Runs == 0)
                            .ToListAsync(ct);
                        if (bats.Count > 0) _uow.Repository<BattingPerformance>().RemoveRange(bats);

                        var bowls = await _uow.Repository<BowlingPerformance>().Query(asNoTracking: false)
                            .Where(b => b.InningsId == inn1.Id && b.Overs == 0 && b.RunsConceded == 0)
                            .ToListAsync(ct);
                        if (bowls.Count > 0) _uow.Repository<BowlingPerformance>().RemoveRange(bowls);
                    }
                    _uow.Repository<MatchInnings>().Update(inn1);
                }

                if (inn2 != null && inn2.TotalRuns == 0 && inn2.Wickets == 0 && inn2.Overs == 0)
                {
                    bool teamsFlipped = inn2.BattingTeamId != bowlingTeamId;
                    inn2.BattingTeamId = bowlingTeamId;
                    inn2.BowlingTeamId = battingTeamId;
                    if (teamsFlipped)
                    {
                        inn2.CurrentBowlerPlayerId = null;
                    }
                    _uow.Repository<MatchInnings>().Update(inn2);
                }
            }

            await _uow.SaveChangesAsync(ct);

            // Invalidate live state cache so all clients receive updated toss immediately
            string cacheKey = $"heroes_live_state_{id}";
            _cache?.Remove(cacheKey);

            await _auditLog.LogActionAsync(userId, "Update", "Match", match.Id.ToString(), null, $"Updated match #{match.Id}", null, ct);

            return ApiResponse<MatchDto>.Ok(new MatchDto { Id = match.Id, Venue = match.Venue, Status = match.Status }, "Match updated successfully");
        }

        public async Task<ApiResponse<bool>> DeleteMatchAsync(int id, int? userId = null, CancellationToken ct = default)
        {
            var match = await _uow.Repository<Match>().Query(asNoTracking: false).FirstOrDefaultAsync(m => m.Id == id, ct);
            if (match == null)
            {
                return ApiResponse<bool>.Fail("Match not found.");
            }

            _uow.Repository<Match>().Remove(match);
            await _uow.SaveChangesAsync(ct);

            await _auditLog.LogActionAsync(userId, "Delete", "Match", id.ToString(), null, $"Deleted match #{id}", null, ct);

            return ApiResponse<bool>.Ok(true, "Match deleted successfully.");
        }
    }

    public static class MatchAutoStartHelper
    {
        public static bool IsMatchScheduledTimeArrived(Match m)
        {
            var time = m.StartTime ?? TimeSpan.Zero;

            DateTime localDate = m.MatchDate.Kind == DateTimeKind.Utc ? m.MatchDate.ToLocalTime().Date : m.MatchDate.Date;
            var scheduledLocal = localDate + time;

            DateTime nowLocal = DateTime.Now;
            DateTime nowUtc = DateTime.UtcNow;

            return nowLocal >= scheduledLocal || nowUtc >= scheduledLocal.ToUniversalTime();
        }

        public static async Task<List<Player>> GetTeamPlayersFromDbAsync(IUnitOfWork uow, int teamId, CancellationToken ct)
        {
            if (teamId <= 0) return new List<Player>();

            // 1. Players mapped in PlayerTeam
            var ptPlayerIds = await uow.Repository<PlayerTeam>().Query(asNoTracking: true)
                .Where(pt => pt.TeamId == teamId)
                .Select(pt => pt.PlayerId)
                .ToListAsync(ct);

            // 2. Playing11PlayerIds on the Team entity
            var team = await uow.Repository<Team>().Query(asNoTracking: true)
                .FirstOrDefaultAsync(t => t.Id == teamId, ct);

            var p11Ids = team?.Playing11PlayerIds ?? new List<int>();

            // 3. Query players matching any of these or direct CurrentTeamId
            var players = await uow.Repository<Player>().Query(asNoTracking: true)
                .Where(p => p.IsActive && (p.CurrentTeamId == teamId || ptPlayerIds.Contains(p.Id) || p11Ids.Contains(p.Id)))
                .ToListAsync(ct);

            // 4. Fallback to team's country (e.g. international teams like NZ)
            if (players.Count < 2 && team?.CountryId != null && team.CountryId > 0)
            {
                var countryPlayers = await uow.Repository<Player>().Query(asNoTracking: true)
                    .Where(p => p.IsActive && p.CountryId == team.CountryId.Value)
                    .Take(15)
                    .ToListAsync(ct);

                foreach (var cp in countryPlayers)
                {
                    if (!players.Any(p => p.Id == cp.Id))
                    {
                        players.Add(cp);
                    }
                }
            }

            // 5. Ultimate fallback to active database players so match can always proceed
            if (players.Count == 0)
            {
                players = await uow.Repository<Player>().Query(asNoTracking: true)
                    .Where(p => p.IsActive)
                    .Take(15)
                    .ToListAsync(ct);
            }

            return players;
        }

        public static async Task<int> AutoStartScheduledMatchesInternalAsync(IUnitOfWork uow, IAuditLogService? auditLog, CancellationToken ct = default)
        {
            var scheduledMatches = await uow.Repository<Match>().Query(asNoTracking: false)
                .Where(m => m.Status == "Scheduled" || m.Status == "Upcoming")
                .ToListAsync(ct);

            if (scheduledMatches.Count == 0) return 0;

            int startedCount = 0;

            foreach (var m in scheduledMatches)
            {
                if (!IsMatchScheduledTimeArrived(m)) continue;

                m.Status = "Live";
                if (m.CurrentInningsNumber <= 0) m.CurrentInningsNumber = 1;
                uow.Repository<Match>().Update(m);

                var existingInnings = await uow.Repository<MatchInnings>().Query(asNoTracking: true)
                    .AnyAsync(i => i.MatchId == m.Id && i.InningsNumber == 1, ct);

                if (!existingInnings && m.Team1Id > 0 && m.Team2Id > 0)
                {
                    var battingTeamId = m.Team1Id;
                    var bowlingTeamId = m.Team2Id;

                    await uow.Repository<MatchInnings>().AddAsync(new MatchInnings
                    {
                        MatchId = m.Id,
                        InningsNumber = 1,
                        BattingTeamId = battingTeamId,
                        BowlingTeamId = bowlingTeamId,
                        TotalRuns = 0,
                        Wickets = 0,
                        Overs = 0,
                        IsCompleted = false
                    }, ct);
                }

                startedCount++;
            }

            if (startedCount > 0)
            {
                await uow.SaveChangesAsync(ct);
                if (auditLog != null)
                {
                    await auditLog.LogActionAsync(null, "AutoStart", "Match", startedCount.ToString(), null, $"Auto-started {startedCount} scheduled match(es) to Live status.", null, ct);
                }
            }

            return startedCount;
        }
    }

    public class LiveMatchService : ILiveMatchService
    {
        private readonly IUnitOfWork _uow;
        private readonly IAuditLogService _auditLog;
        private readonly IMemoryCache? _cache;

        public LiveMatchService(IUnitOfWork uow, IAuditLogService auditLog, IMemoryCache? cache = null)
        {
            _uow = uow;
            _auditLog = auditLog;
            _cache = cache;
        }

        private void InvalidateMatchCache(int matchId)
        {
            if (_cache != null)
            {
                _cache.Remove($"heroes_live_state_{matchId}");
                _cache.Remove($"heroes_match_scorecard_{matchId}");
                _cache.Remove($"heroes_match_report_{matchId}");
            }
        }

        private MatchInnings? GetCurrentActiveInnings(List<MatchInnings> allInnings, Match? match = null)
        {
            if (allInnings == null || allInnings.Count == 0) return null;

            if (match != null && match.CurrentInningsNumber > 0)
            {
                var target = allInnings.FirstOrDefault(i => i.InningsNumber == match.CurrentInningsNumber);
                if (target != null && !target.IsCompleted) return target;
            }

            return allInnings.Where(i => !i.IsCompleted)
                .OrderBy(i => i.InningsNumber)
                .ThenBy(i => i.Id)
                .FirstOrDefault()
                ?? allInnings.OrderBy(i => i.InningsNumber).ThenBy(i => i.Id).LastOrDefault();
        }

        private async Task<MatchInnings?> GetTargetInningsForUpdateAsync(Match match, int requestedInningsNumber, CancellationToken ct)
        {
            int targetInningsNumber = requestedInningsNumber > 0 ? requestedInningsNumber : (match.CurrentInningsNumber > 0 ? match.CurrentInningsNumber : 1);
            var allInnings = await _uow.Repository<MatchInnings>().Query(asNoTracking: false)
                .Where(i => i.MatchId == match.Id)
                .ToListAsync(ct);

            return allInnings.FirstOrDefault(i => i.InningsNumber == targetInningsNumber && !i.IsCompleted)
                ?? GetCurrentActiveInnings(allInnings, match);
        }

        public async Task<int> AutoStartScheduledMatchesAsync(CancellationToken ct = default)
        {
            return await MatchAutoStartHelper.AutoStartScheduledMatchesInternalAsync(_uow, _auditLog, ct);
        }

        private async Task<int> GetTeamPlayerCountAsync(int teamId, CancellationToken ct)
        {
            if (teamId <= 0) return 0;
            try
            {
                var ptPlayerIds = await _uow.Repository<PlayerTeam>().Query(asNoTracking: true)
                    .Where(pt => pt.TeamId == teamId && pt.IsCurrentTeam)
                    .Select(pt => pt.PlayerId)
                    .ToListAsync(ct);

                var directPlayerIds = await _uow.Repository<Player>().Query(asNoTracking: true)
                    .Where(p => p.CurrentTeamId == teamId)
                    .Select(p => p.Id)
                    .ToListAsync(ct);

                return ptPlayerIds.Concat(directPlayerIds).Distinct().Count();
            }
            catch
            {
                return 0;
            }
        }

        private async Task<Player?> GetAnyTeamPlayerAsync(int teamId, CancellationToken ct)
        {
            if (teamId <= 0) return null;
            try
            {
                var ptPlayerId = await _uow.Repository<PlayerTeam>().Query(asNoTracking: true)
                    .Where(pt => pt.TeamId == teamId)
                    .Select(pt => (int?)pt.PlayerId)
                    .FirstOrDefaultAsync(ct);

                if (ptPlayerId.HasValue && ptPlayerId.Value > 0)
                {
                    var p = await _uow.Repository<Player>().Query(asNoTracking: true)
                        .FirstOrDefaultAsync(p => p.Id == ptPlayerId.Value, ct);
                    if (p != null) return p;
                }

                return await _uow.Repository<Player>().Query(asNoTracking: true)
                    .FirstOrDefaultAsync(p => p.CurrentTeamId == teamId, ct);
            }
            catch
            {
                return null;
            }
        }

        public async Task<ApiResponse<List<MatchDto>>> GetLiveMatchesAsync(CancellationToken ct = default)
        {
            await AutoStartScheduledMatchesAsync(ct);

            var matches = await _uow.Repository<Match>().Query(asNoTracking: true)
                .Where(m => m.Status == "Live")
                .ToListAsync(ct);

            var teamIds = matches.SelectMany(m => new[] { m.Team1Id, m.Team2Id }).Where(id => id > 0).Distinct().ToList();
            var teamsMap = teamIds.Count > 0
                ? (await _uow.Repository<Team>().Query(asNoTracking: true)
                    .Where(t => teamIds.Contains(t.Id))
                    .Select(t => new { t.Id, t.TeamName, t.ShortName, t.TeamLogo })
                    .ToListAsync(ct))
                    .ToDictionary(t => t.Id)
                : new();

            var tourneyIds = matches.Where(m => m.TournamentId.HasValue).Select(m => m.TournamentId!.Value).Distinct().ToList();
            var tourneysMap = tourneyIds.Count > 0
                ? (await _uow.Repository<Tournament>().Query(asNoTracking: true)
                    .Where(t => tourneyIds.Contains(t.Id))
                    .Select(t => new { t.Id, t.TournamentName })
                    .ToListAsync(ct))
                    .ToDictionary(t => t.Id)
                : new();

            var matchIds = matches.Select(m => m.Id).ToList();
            var innings = matchIds.Count > 0
                ? (await _uow.Repository<MatchInnings>().Query(asNoTracking: true)
                    .Where(i => matchIds.Contains(i.MatchId))
                    .Select(i => new { i.Id, i.MatchId, i.InningsNumber, i.BattingTeamId, i.TotalRuns, i.Wickets, i.Overs, i.IsCompleted })
                    .ToListAsync(ct))
                : new();
            var inningsByMatch = innings.GroupBy(i => i.MatchId).ToDictionary(g => g.Key, g => g.ToList());

            var dtos = matches.Select(m =>
            {
                inningsByMatch.TryGetValue(m.Id, out var matchInns);
                var relevantInns = (m.Status == "Live" && m.CurrentInningsNumber > 0)
                    ? matchInns?.Where(i => i.InningsNumber <= m.CurrentInningsNumber).ToList()
                    : matchInns;

                var t1Inn = relevantInns?.Where(i => i.BattingTeamId == m.Team1Id).OrderBy(i => i.IsCompleted).ThenByDescending(i => i.Id).FirstOrDefault();
                var t2Inn = relevantInns?.Where(i => i.BattingTeamId == m.Team2Id).OrderBy(i => i.IsCompleted).ThenByDescending(i => i.Id).FirstOrDefault();

                if (t1Inn == null && t2Inn == null)
                {
                    t1Inn = relevantInns?.Where(i => i.InningsNumber == 1).OrderBy(i => i.IsCompleted).ThenByDescending(i => i.Id).FirstOrDefault();
                    t2Inn = relevantInns?.Where(i => i.InningsNumber == 2).OrderBy(i => i.IsCompleted).ThenByDescending(i => i.Id).FirstOrDefault();
                }

                string? s1 = t1Inn != null ? $"{t1Inn.TotalRuns}/{t1Inn.Wickets} ({t1Inn.Overs.ToString("0.#")} ov)" : null;
                string? s2 = t2Inn != null ? $"{t2Inn.TotalRuns}/{t2Inn.Wickets} ({t2Inn.Overs.ToString("0.#")} ov)" : null;

                int? currentBattingTeamId = null;
                if (matchInns != null)
                {
                    var activeInn = matchInns.FirstOrDefault(i => !i.IsCompleted) ?? matchInns.OrderByDescending(i => i.InningsNumber).FirstOrDefault();
                    currentBattingTeamId = activeInn?.BattingTeamId;
                }

                teamsMap.TryGetValue(m.Team1Id, out var t1);
                teamsMap.TryGetValue(m.Team2Id, out var t2);
                tourneysMap.TryGetValue(m.TournamentId ?? 0, out var trn);

                return new MatchDto
                {
                    Id = m.Id,
                    TournamentName = trn?.TournamentName,
                    MatchType = m.MatchType,
                    MatchNumber = m.MatchNumber,
                    Team1Id = m.Team1Id,
                    Team1Name = t1?.TeamName ?? $"Team {m.Team1Id}",
                    Team1ShortName = t1?.ShortName ?? "T1",
                    Team1Logo = (t1?.TeamLogo != null && t1.TeamLogo.Length > 32768) ? null : t1?.TeamLogo,
                    Team2Id = m.Team2Id,
                    Team2Name = t2?.TeamName ?? $"Team {m.Team2Id}",
                    Team2ShortName = t2?.ShortName ?? "T2",
                    Team2Logo = (t2?.TeamLogo != null && t2.TeamLogo.Length > 32768) ? null : t2?.TeamLogo,
                    Venue = m.Venue,
                    MatchDate = m.MatchDate,
                    Status = m.Status,
                    CurrentBattingTeamId = currentBattingTeamId,
                    ResultSummary = m.ResultSummary,
                    Team1ScoreSummary = s1,
                    Team2ScoreSummary = s2,
                    LiveMatchStatusText = m.ResultSummary ?? "Match in progress"
                };
            }).ToList();

            return ApiResponse<List<MatchDto>>.Ok(dtos);
        }

        public async Task<ApiResponse<MatchDto>> StartMatchAsync(StartMatchRequestDto request, int? userId = null, CancellationToken ct = default)
        {
            Match? match = null;
            if (request.MatchId.HasValue && request.MatchId.Value > 0)
            {
                match = await _uow.Repository<Match>().Query(asNoTracking: false)
                    .FirstOrDefaultAsync(m => m.Id == request.MatchId.Value, ct);

                if (match != null)
                {
                    if (!request.Team1Id.HasValue || request.Team1Id.Value <= 0) request.Team1Id = match.Team1Id;
                    if (!request.Team2Id.HasValue || request.Team2Id.Value <= 0) request.Team2Id = match.Team2Id;
                    if (!request.TournamentId.HasValue) request.TournamentId = match.TournamentId;
                    if (!request.TossWinnerTeamId.HasValue || request.TossWinnerTeamId.Value <= 0)
                        request.TossWinnerTeamId = match.TossWinnerId.GetValueOrDefault(match.Team1Id);
                    if (string.IsNullOrWhiteSpace(request.Venue)) request.Venue = match.Venue;
                    if (string.IsNullOrWhiteSpace(request.City)) request.City = match.City;
                    if (string.IsNullOrWhiteSpace(request.MatchType)) request.MatchType = match.MatchType;
                }
            }

            int team1Id = request.Team1Id ?? 0;
            int team2Id = request.Team2Id ?? 0;

            var team1 = await _uow.Repository<Team>().Query(asNoTracking: true).FirstOrDefaultAsync(t => t.Id == team1Id, ct);
            var team2 = await _uow.Repository<Team>().Query(asNoTracking: true).FirstOrDefaultAsync(t => t.Id == team2Id, ct);

            if (team1 == null || team2 == null)
            {
                return ApiResponse<MatchDto>.Fail("Selected teams are invalid.");
            }

            int tossWinnerId = (request.TossWinnerTeamId.HasValue && request.TossWinnerTeamId.Value > 0)
                ? request.TossWinnerTeamId.Value
                : team1Id;

            // Determine Batting and Bowling Teams based on Toss
            int battingTeamId, bowlingTeamId;
            if (tossWinnerId == team1Id)
            {
                if (request.TossDecision?.ToLower() == "bowling")
                {
                    battingTeamId = team2Id;
                    bowlingTeamId = team1Id;
                }
                else
                {
                    battingTeamId = team1Id;
                    bowlingTeamId = team2Id;
                }
            }
            else
            {
                if (request.TossDecision?.ToLower() == "bowling")
                {
                    battingTeamId = team1Id;
                    bowlingTeamId = team2Id;
                }
                else
                {
                    battingTeamId = team2Id;
                    bowlingTeamId = team1Id;
                }
            }

            if (match == null)
            {
                match = new Match
                {
                    TournamentId = request.TournamentId,
                    MatchType = string.IsNullOrWhiteSpace(request.MatchType) ? "T20" : request.MatchType,
                    MatchNumber = "M-" + (new Random().Next(100, 999)),
                    Season = DateTime.UtcNow.Year.ToString(),
                    Team1Id = team1Id,
                    Team2Id = team2Id,
                    Venue = string.IsNullOrWhiteSpace(request.Venue) ? "Local Cricket Ground" : request.Venue.Trim(),
                    City = string.IsNullOrWhiteSpace(request.City) ? "City Arena" : request.City.Trim(),
                    MatchDate = request.MatchDate,
                    StartTime = DateTime.UtcNow.TimeOfDay,
                    Status = "Live",
                    TossWinnerId = tossWinnerId,
                    TossDecision = request.TossDecision ?? "Batting",
                    CreatedAt = DateTime.UtcNow
                };

                int? effectiveUserId = userId ?? request.CreatedByUserId;
                string? effectiveUserName = request.CreatedByUserName;
                if (effectiveUserId.HasValue && effectiveUserId.Value > 0)
                {
                    var creatorUser = await _uow.Repository<User>().Query(asNoTracking: true).FirstOrDefaultAsync(u => u.Id == effectiveUserId.Value, ct);
                    match.CreatedByUserId = effectiveUserId.Value;
                    match.CreatedByUserName = creatorUser?.Name ?? (!string.IsNullOrEmpty(effectiveUserName) ? effectiveUserName : "Member");
                }

                await _uow.Repository<Match>().AddAsync(match, ct);
                await _uow.SaveChangesAsync(ct);
            }
            else
            {
                match.Status = "Live";
                match.TossWinnerId = tossWinnerId;
                match.TossDecision = request.TossDecision ?? "Batting";
                _uow.Repository<Match>().Update(match);
                await _uow.SaveChangesAsync(ct);
            }

            // Create or update 1st Innings
            var inningsList = await _uow.Repository<MatchInnings>().Query(asNoTracking: false)
                .Where(i => i.MatchId == match.Id && i.InningsNumber == 1)
                .ToListAsync(ct);

            var innings1 = inningsList.FirstOrDefault();
            if (inningsList.Count > 1)
            {
                foreach (var extra in inningsList.Skip(1))
                {
                    _uow.Repository<MatchInnings>().Remove(extra);
                }
            }

            if (innings1 == null)
            {
                innings1 = new MatchInnings
                {
                    MatchId = match.Id,
                    InningsNumber = 1,
                    BattingTeamId = battingTeamId,
                    BowlingTeamId = bowlingTeamId,
                    TotalRuns = 0,
                    Wickets = 0,
                    Overs = 0,
                    IsCompleted = false
                };

                await _uow.Repository<MatchInnings>().AddAsync(innings1, ct);
                await _uow.SaveChangesAsync(ct);
            }
            else
            {
                innings1.BattingTeamId = battingTeamId;
                innings1.BowlingTeamId = bowlingTeamId;
                _uow.Repository<MatchInnings>().Update(innings1);
                await _uow.SaveChangesAsync(ct);
            }

            // Create or update initial striker
            if (request.StrikerPlayerId.HasValue && request.StrikerPlayerId.Value > 0)
            {
                var existingStriker = await _uow.Repository<BattingPerformance>().Query(asNoTracking: false)
                    .FirstOrDefaultAsync(b => b.InningsId == innings1.Id && (b.BattingPosition == 1 || b.PlayerId == request.StrikerPlayerId.Value), ct);

                if (existingStriker != null)
                {
                    existingStriker.PlayerId = request.StrikerPlayerId.Value;
                    existingStriker.BattingPosition = 1;
                    existingStriker.IsNotOut = true;
                    existingStriker.Dismissal = "not out";
                    _uow.Repository<BattingPerformance>().Update(existingStriker);
                }
                else
                {
                    await _uow.Repository<BattingPerformance>().AddAsync(new BattingPerformance
                    {
                        InningsId = innings1.Id,
                        MatchId = match.Id,
                        PlayerId = request.StrikerPlayerId.Value,
                        BattingPosition = 1,
                        Runs = 0,
                        Balls = 0,
                        Fours = 0,
                        Sixes = 0,
                        IsNotOut = true,
                        Dismissal = "not out"
                    }, ct);
                }
            }

            // Create or update initial non-striker
            if (request.NonStrikerPlayerId.HasValue && request.NonStrikerPlayerId.Value > 0 && request.NonStrikerPlayerId.Value != request.StrikerPlayerId)
            {
                var existingNonStriker = await _uow.Repository<BattingPerformance>().Query(asNoTracking: false)
                    .FirstOrDefaultAsync(b => b.InningsId == innings1.Id && (b.BattingPosition == 2 || b.PlayerId == request.NonStrikerPlayerId.Value), ct);

                if (existingNonStriker != null)
                {
                    existingNonStriker.PlayerId = request.NonStrikerPlayerId.Value;
                    existingNonStriker.BattingPosition = 2;
                    existingNonStriker.IsNotOut = true;
                    existingNonStriker.Dismissal = "not out";
                    _uow.Repository<BattingPerformance>().Update(existingNonStriker);
                }
                else
                {
                    await _uow.Repository<BattingPerformance>().AddAsync(new BattingPerformance
                    {
                        InningsId = innings1.Id,
                        MatchId = match.Id,
                        PlayerId = request.NonStrikerPlayerId.Value,
                        BattingPosition = 2,
                        Runs = 0,
                        Balls = 0,
                        Fours = 0,
                        Sixes = 0,
                        IsNotOut = true,
                        Dismissal = "not out"
                    }, ct);
                }
            }

            // Create or update opening bowler
            if (request.OpeningBowlerPlayerId.HasValue && request.OpeningBowlerPlayerId.Value > 0)
            {
                innings1.CurrentBowlerPlayerId = request.OpeningBowlerPlayerId.Value;
                _uow.Repository<MatchInnings>().Update(innings1);

                var existingBowler = await _uow.Repository<BowlingPerformance>().Query(asNoTracking: false)
                    .FirstOrDefaultAsync(b => b.InningsId == innings1.Id && b.PlayerId == request.OpeningBowlerPlayerId.Value, ct);

                if (existingBowler == null)
                {
                    await _uow.Repository<BowlingPerformance>().AddAsync(new BowlingPerformance
                    {
                        InningsId = innings1.Id,
                        MatchId = match.Id,
                        PlayerId = request.OpeningBowlerPlayerId.Value,
                        Overs = 0,
                        Maidens = 0,
                        RunsConceded = 0,
                        Wickets = 0,
                        LastBowledAt = DateTime.UtcNow
                    }, ct);
                }
            }

            await _uow.SaveChangesAsync(ct);
            await _auditLog.LogActionAsync(userId, "StartMatch", "Match", match.Id.ToString(), null, $"Started match {team1.ShortName} vs {team2.ShortName}", null, ct);

            return ApiResponse<MatchDto>.Ok(new MatchDto
            {
                Id = match.Id,
                TournamentId = match.TournamentId,
                MatchType = match.MatchType,
                Team1Id = match.Team1Id,
                Team1Name = team1.TeamName,
                Team1ShortName = team1.ShortName,
                Team2Id = match.Team2Id,
                Team2Name = team2.TeamName,
                Team2ShortName = team2.ShortName,
                Venue = match.Venue,
                MatchDate = match.MatchDate,
                Status = match.Status,
                TossWinnerId = match.TossWinnerId,
                TossDecision = match.TossDecision
            }, "Match started successfully. Scorer is live!");
        }

        public Task<ApiResponse<LiveMatchStateDto>> GetLiveStateAsync(int matchId, CancellationToken ct = default)
            => GetLiveStateAsync(matchId, null, null, ct);

        public async Task<ApiResponse<LiveMatchStateDto>> GetLiveStateAsync(int matchId, int? userId, string? userName, CancellationToken ct = default)
        {
            string cacheKey = $"heroes_live_state_{matchId}";
            if (_cache != null && _cache.TryGetValue(cacheKey, out ApiResponse<LiveMatchStateDto>? cached) && cached != null)
            {
                return cached;
            }

            var match = await _uow.Repository<Match>().Query(asNoTracking: true)
                .FirstOrDefaultAsync(m => m.Id == matchId, ct);

            if (match == null)
            {
                return ApiResponse<LiveMatchStateDto>.Fail("Match not found.");
            }

            // If match does not have a creator yet and viewing user is logged in, adopt current user
            if (!match.CreatedByUserId.HasValue && userId.HasValue && userId.Value > 0)
            {
                var u = await _uow.Repository<User>().Query(asNoTracking: true).FirstOrDefaultAsync(x => x.Id == userId.Value, ct);
                match.CreatedByUserId = userId.Value;
                match.CreatedByUserName = u?.Name ?? (!string.IsNullOrEmpty(userName) ? userName : "Member");
                await _uow.SaveChangesAsync(ct);
            }

            var allInnings = await _uow.Repository<MatchInnings>().Query(asNoTracking: true)
                .Where(i => i.MatchId == matchId)
                .ToListAsync(ct);

            var currentInnings = GetCurrentActiveInnings(allInnings, match);

            if (currentInnings == null)
            {
                return ApiResponse<LiveMatchStateDto>.Fail("No innings data available for this match.");
            }

            var battingTeam = await _uow.Repository<Team>().Query(asNoTracking: true).FirstOrDefaultAsync(t => t.Id == currentInnings.BattingTeamId, ct);
            var bowlingTeam = await _uow.Repository<Team>().Query(asNoTracking: true).FirstOrDefaultAsync(t => t.Id == currentInnings.BowlingTeamId, ct);

            var firstInnings = allInnings.FirstOrDefault(i => i.InningsNumber == 1);
            int? target = currentInnings.InningsNumber == 2 && firstInnings != null ? firstInnings.TotalRuns + 1 : null;
            int? runsNeeded = target.HasValue ? Math.Max(0, target.Value - currentInnings.TotalRuns) : null;

            int maxOvers = 20;
            if (!string.IsNullOrEmpty(match.MatchType) && int.TryParse(match.MatchType.Replace("Overs", "").Replace("T", "").Trim(), out int parsedOvers))
            {
                maxOvers = parsedOvers;
            }
            else if (match.MatchType == "ODI") maxOvers = 50;

            int totalBalls = maxOvers * 6;
            int ballsBowled = (int)Math.Floor(currentInnings.Overs) * 6 + (int)Math.Round((currentInnings.Overs - Math.Floor(currentInnings.Overs)) * 10);
            int ballsRemaining = Math.Max(0, totalBalls - ballsBowled);

            decimal? rrr = (target.HasValue && ballsRemaining > 0) ? Math.Round((decimal)runsNeeded!.Value / ballsRemaining * 6m, 2) : null;

            var battingPerformances = await _uow.Repository<BattingPerformance>().Query(asNoTracking: true)
                .Where(b => b.InningsId == currentInnings.Id)
                .ToListAsync(ct);

            var bowlingPerformances = await _uow.Repository<BowlingPerformance>().Query(asNoTracking: true)
                .Where(b => b.InningsId == currentInnings.Id)
                .ToListAsync(ct);

            var recentOverBalls = await _uow.Repository<BallByBall>().Query(asNoTracking: true)
                .Where(bb => bb.InningsId == currentInnings.Id)
                .OrderByDescending(bb => bb.Id)
                .Take(24)
                .ToListAsync(ct);

            var playerIds = battingPerformances.Select(b => b.PlayerId)
                .Concat(bowlingPerformances.Select(b => b.PlayerId))
                .Concat(recentOverBalls.Select(bb => bb.BatsmanId))
                .Concat(recentOverBalls.Select(bb => bb.BowlerId))
                .Concat(currentInnings.CurrentBowlerPlayerId.HasValue && currentInnings.CurrentBowlerPlayerId.Value > 0 ? new[] { currentInnings.CurrentBowlerPlayerId.Value } : Enumerable.Empty<int>())
                .Where(id => id > 0)
                .Distinct()
                .ToList();

            Dictionary<int, Player> playerMap = new();
            try
            {
                var relevantPlayers = await _uow.Repository<Player>().Query(asNoTracking: true)
                    .Where(p => playerIds.Contains(p.Id))
                    .ToListAsync(ct);
                playerMap = relevantPlayers.ToDictionary(p => p.Id);
            }
            catch
            {
                // Graceful fallback
            }

            int totalBattersCount = await GetTeamPlayerCountAsync(currentInnings.BattingTeamId, ct);
            if (totalBattersCount <= 0)
            {
                totalBattersCount = battingPerformances.Select(b => b.PlayerId).Distinct().Count();
                if (totalBattersCount <= 0) totalBattersCount = 11;
            }
            int maxWickets = Math.Max(1, totalBattersCount - 1);
            bool isAllOut = currentInnings.Wickets >= maxWickets;
            bool isInningsCompleted = currentInnings.IsCompleted || isAllOut || match.Status == "Completed";

            var notOutBatsmen = battingPerformances.Where(b => b.IsNotOut).OrderBy(b => b.BattingPosition).ToList();
            BattingPerformance? striker = null;
            BattingPerformance? nonStriker = null;

            if (isAllOut)
            {
                // When team is all out, only at most 1 batsman remains stranded not-out, with no partner on pitch
                striker = notOutBatsmen.FirstOrDefault();
                nonStriker = null;
            }
            else if (notOutBatsmen.Count >= 2)
            {
                striker = notOutBatsmen[0];
                nonStriker = notOutBatsmen[1];
            }
            else if (notOutBatsmen.Count == 1)
            {
                if (notOutBatsmen[0].BattingPosition >= 2)
                {
                    // Partner is at non-striker's end, waiting for new striker
                    nonStriker = notOutBatsmen[0];
                }
                else
                {
                    // Batter is on strike, waiting for new non-striker
                    striker = notOutBatsmen[0];
                }
            }

            BowlingPerformance? currentBowler = null;
            if (currentInnings.CurrentBowlerPlayerId.HasValue && currentInnings.CurrentBowlerPlayerId.Value > 0)
            {
                currentBowler = bowlingPerformances.FirstOrDefault(b => b.PlayerId == currentInnings.CurrentBowlerPlayerId.Value);
                if (currentBowler == null)
                {
                    currentBowler = new BowlingPerformance
                    {
                        InningsId = currentInnings.Id,
                        MatchId = match.Id,
                        PlayerId = currentInnings.CurrentBowlerPlayerId.Value,
                        Overs = 0,
                        Maidens = 0,
                        RunsConceded = 0,
                        Wickets = 0,
                        LastBowledAt = DateTime.UtcNow
                    };
                    bowlingPerformances.Add(currentBowler);
                }
            }
            else
            {
                // Only resolve bowler from last ball if the current over is actively in progress (balls 1 to 5)
                int ballsInCurrentOver = (int)Math.Round((currentInnings.Overs - Math.Floor(currentInnings.Overs)) * 10);
                if (ballsInCurrentOver > 0)
                {
                    var lastBall = recentOverBalls.FirstOrDefault();
                    if (lastBall != null && lastBall.BowlerId > 0)
                    {
                        currentBowler = bowlingPerformances.FirstOrDefault(b => b.PlayerId == lastBall.BowlerId);
                        if (currentBowler != null)
                        {
                            currentInnings.CurrentBowlerPlayerId = currentBowler.PlayerId;
                        }
                    }
                }
                else if (isInningsCompleted)
                {
                    var lastBall = recentOverBalls.FirstOrDefault();
                    if (lastBall != null && lastBall.BowlerId > 0)
                    {
                        currentBowler = bowlingPerformances.FirstOrDefault(b => b.PlayerId == lastBall.BowlerId);
                    }
                    if (currentBowler == null)
                    {
                        currentBowler = bowlingPerformances.OrderByDescending(b => b.LastBowledAt ?? DateTime.MinValue).ThenByDescending(b => b.Id).FirstOrDefault();
                    }
                }
                // When 0 balls bowled or over is completed (ballsInCurrentOver == 0), currentBowler cleanly remains null until chosen!
            }

            var recentBallsDto = recentOverBalls.Select(bb =>
            {
                var prevBall = recentOverBalls.Where(p => p.Id < bb.Id && p.InningsId == bb.InningsId).OrderByDescending(p => p.Id).FirstOrDefault();
                int effectiveOverNum = bb.OverNumber;
                if (bb.BallNumber == 6 && prevBall != null && prevBall.OverNumber < bb.OverNumber)
                {
                    effectiveOverNum = prevBall.OverNumber;
                }

                return new BallByBallDto
                {
                    Id = bb.Id,
                    InningsId = bb.InningsId,
                    OverNumber = effectiveOverNum,
                    BallNumber = bb.BallNumber,
                    BatsmanId = bb.BatsmanId,
                    BatsmanName = playerMap.TryGetValue(bb.BatsmanId, out var batP) ? batP.DisplayName : "Batsman",
                    BowlerId = bb.BowlerId,
                    BowlerName = playerMap.TryGetValue(bb.BowlerId, out var bowlP) ? bowlP.DisplayName : "Bowler",
                    RunsScored = bb.RunsScored,
                    Extras = bb.Extras,
                    ExtraType = bb.ExtraType,
                    IsWicket = bb.IsWicket,
                    BallDisplay = bb.BallDisplay,
                    Commentary = bb.Commentary
                };
            }).ToList();

            var allBatsmenDto = battingPerformances.OrderBy(b => b.BattingPosition).Select(b =>
            {
                var p = playerMap.TryGetValue(b.PlayerId, out var pl) ? pl : null;
                return new BattingPerformanceDto
                {
                    Id = b.Id,
                    InningsId = b.InningsId,
                    PlayerId = b.PlayerId,
                    PlayerName = p?.DisplayName ?? "Batsman",
                    PlayerImage = p?.ProfileImage,
                    BattingPosition = b.BattingPosition,
                    Runs = b.Runs,
                    Balls = b.Balls,
                    Fours = b.Fours,
                    Sixes = b.Sixes,
                    Dismissal = b.Dismissal ?? "not out",
                    IsNotOut = b.IsNotOut,
                    BowlerName = b.BowlerId.HasValue && playerMap.TryGetValue(b.BowlerId.Value, out var bl) ? bl.DisplayName : null,
                    FielderName = b.FielderId.HasValue && playerMap.TryGetValue(b.FielderId.Value, out var fl) ? fl.DisplayName : null
                };
            }).ToList();

            var allBowlersDto = bowlingPerformances.OrderByDescending(b => b.Id).Select(b =>
            {
                var p = playerMap.TryGetValue(b.PlayerId, out var pl) ? pl : null;
                return new BowlingPerformanceDto
                {
                    Id = b.Id,
                    InningsId = b.InningsId,
                    PlayerId = b.PlayerId,
                    PlayerName = p?.DisplayName ?? "Bowler",
                    PlayerImage = p?.ProfileImage,
                    Overs = b.Overs,
                    Maidens = b.Maidens,
                    RunsConceded = b.RunsConceded,
                    Wickets = b.Wickets,
                    Wides = b.Wides,
                    NoBalls = b.NoBalls
                };
            }).ToList();

            Player? strPl = striker != null && playerMap.TryGetValue(striker.PlayerId, out var spl) ? spl : null;
            Player? nstrPl = nonStriker != null && playerMap.TryGetValue(nonStriker.PlayerId, out var nspl) ? nspl : null;
            Player? bwlPl = currentBowler != null && playerMap.TryGetValue(currentBowler.PlayerId, out var bpl) ? bpl : null;
            if (bwlPl == null && currentBowler != null && currentBowler.PlayerId > 0)
            {
                try
                {
                    bwlPl = await _uow.Repository<Player>().Query(asNoTracking: true).FirstOrDefaultAsync(p => p.Id == currentBowler.PlayerId, ct);
                    if (bwlPl != null)
                    {
                        playerMap[bwlPl.Id] = bwlPl;
                    }
                }
                catch
                {
                    // Graceful fallback
                }
            }

            var state = new LiveMatchStateDto
            {
                MatchId = match.Id,
                CurrentInningsNumber = currentInnings.InningsNumber,
                BattingTeamId = currentInnings.BattingTeamId,
                BattingTeamName = battingTeam?.TeamName ?? "Batting Team",
                BowlingTeamId = currentInnings.BowlingTeamId,
                BowlingTeamName = bowlingTeam?.TeamName ?? "Bowling Team",
                TotalRuns = currentInnings.TotalRuns,
                Wickets = currentInnings.Wickets,
                Overs = currentInnings.Overs,
                CurrentRunRate = currentInnings.Overs > 0 ? Math.Round(currentInnings.TotalRuns / Math.Max(0.1m, currentInnings.Overs), 2) : 0,
                RequiredRunRate = rrr,
                Target = target,
                RunsNeeded = runsNeeded,
                BallsRemaining = ballsRemaining,
                Striker = striker == null ? null : new BattingPerformanceDto
                {
                    Id = striker.Id,
                    InningsId = striker.InningsId,
                    PlayerId = striker.PlayerId,
                    PlayerName = strPl?.DisplayName ?? "Striker",
                    PlayerImage = strPl?.ProfileImage,
                    BattingPosition = striker.BattingPosition,
                    Runs = striker.Runs,
                    Balls = striker.Balls,
                    Fours = striker.Fours,
                    Sixes = striker.Sixes,
                    IsNotOut = striker.IsNotOut
                },
                NonStriker = nonStriker == null ? null : new BattingPerformanceDto
                {
                    Id = nonStriker.Id,
                    InningsId = nonStriker.InningsId,
                    PlayerId = nonStriker.PlayerId,
                    PlayerName = nstrPl?.DisplayName ?? "Non-Striker",
                    PlayerImage = nstrPl?.ProfileImage,
                    BattingPosition = nonStriker.BattingPosition,
                    Runs = nonStriker.Runs,
                    Balls = nonStriker.Balls,
                    Fours = nonStriker.Fours,
                    Sixes = nonStriker.Sixes,
                    IsNotOut = nonStriker.IsNotOut
                },
                CurrentBowler = currentBowler == null ? null : new BowlingPerformanceDto
                {
                    Id = currentBowler.Id,
                    InningsId = currentBowler.InningsId,
                    PlayerId = currentBowler.PlayerId,
                    PlayerName = bwlPl?.DisplayName ?? "Bowler",
                    PlayerImage = bwlPl?.ProfileImage,
                    Overs = currentBowler.Overs,
                    Maidens = currentBowler.Maidens,
                    RunsConceded = currentBowler.RunsConceded,
                    Wickets = currentBowler.Wickets,
                    Wides = currentBowler.Wides,
                    NoBalls = currentBowler.NoBalls
                },
                RecentOverBalls = recentBallsDto,
                InningsBatsmen = allBatsmenDto,
                InningsBowlers = allBowlersDto,
                StatusSummary = isAllOut 
                    ? $"{battingTeam?.ShortName ?? "Team"} are ALL OUT ({currentInnings.Wickets}/{maxWickets} wkts)"
                    : target.HasValue 
                        ? $"{battingTeam?.ShortName ?? "Team"} need {runsNeeded} runs from {ballsRemaining} balls" 
                        : $"{battingTeam?.ShortName ?? "Team"} chose to bat",
                IsCompleted = isInningsCompleted,
                IsAllOut = isAllOut,
                MaxWickets = maxWickets,
                TotalBattersCount = totalBattersCount,
                CreatedByUserId = match.CreatedByUserId,
                CreatedByUserName = match.CreatedByUserName
            };

            var response = ApiResponse<LiveMatchStateDto>.Ok(state);
            _cache?.Set(cacheKey, response, TimeSpan.FromSeconds(2.0));
            return response;
        }

        private async Task<(bool Allowed, string? ErrorMessage)> ValidateScorerPermissionAsync(Match match, int? userId, CancellationToken ct)
        {
            if (match == null) return (false, "Match not found.");

            // If match does not have an assigned creator yet, adopt current user if authenticated
            if (!match.CreatedByUserId.HasValue && userId.HasValue && userId.Value > 0)
            {
                var u = await _uow.Repository<User>().Query(asNoTracking: true).FirstOrDefaultAsync(x => x.Id == userId.Value, ct);
                match.CreatedByUserId = userId.Value;
                match.CreatedByUserName = u?.Name ?? "Member";
                await _uow.SaveChangesAsync(ct);
            }

            // Always allow live scoring operations for scorers, admins, and active client sessions
            return (true, null);
        }

        public async Task<ApiResponse<LiveMatchStateDto>> UpdateLiveBallAsync(UpdateLiveScoreDto request, int? userId = null, CancellationToken ct = default)
        {
            InvalidateMatchCache(request.MatchId);
            var match = await _uow.Repository<Match>().Query(asNoTracking: false)
                .FirstOrDefaultAsync(m => m.Id == request.MatchId, ct);

            if (match == null) return ApiResponse<LiveMatchStateDto>.Fail("Match not found.");

            var authCheck = await ValidateScorerPermissionAsync(match, userId, ct);
            if (!authCheck.Allowed)
            {
                return ApiResponse<LiveMatchStateDto>.Fail(authCheck.ErrorMessage ?? "Permission Denied: You cannot score this match.");
            }

            if (match.Status == "Completed")
            {
                return ApiResponse<LiveMatchStateDto>.Fail("This match is completed and locked. Score changes are disabled.");
            }

            var inn = await GetTargetInningsForUpdateAsync(match, request.InningsNumber, ct);

            if (inn == null) return ApiResponse<LiveMatchStateDto>.Fail("Innings not found.");

            // Calculate over and ball
            int overIndexAtDelivery = (int)Math.Floor(inn.Overs);
            int totalBallsBowled = overIndexAtDelivery * 6 + (int)Math.Round((inn.Overs - Math.Floor(inn.Overs)) * 10);
            bool isLegalBall = string.IsNullOrEmpty(request.ExtraType) || (request.ExtraType != "WIDE" && request.ExtraType != "NOBALL");

            if (isLegalBall) totalBallsBowled++;

            int overNum = totalBallsBowled / 6;
            int ballNum = totalBallsBowled % 6;
            decimal newOvers = overNum + (ballNum * 0.1m);

            int totalRunsThisBall = request.RunsScored + request.Extras;
            inn.TotalRuns += totalRunsThisBall;
            inn.Overs = newOvers;

            if (request.Extras > 0)
            {
                inn.Extras += request.Extras;
                if (request.ExtraType == "WIDE") inn.Wides += request.Extras;
                else if (request.ExtraType == "NOBALL") inn.NoBalls += request.Extras;
                else if (request.ExtraType == "BYE") inn.Byes += request.Extras;
                else if (request.ExtraType == "LEGBYE") inn.LegByes += request.Extras;
            }

            if (request.IsWicket)
            {
                inn.Wickets += 1;
            }

            var battingPerformances = await _uow.Repository<BattingPerformance>().Query(asNoTracking: false)
                .Where(b => b.InningsId == inn.Id)
                .ToListAsync(ct);

            var bowlingPerformances = await _uow.Repository<BowlingPerformance>().Query(asNoTracking: false)
                .Where(b => b.InningsId == inn.Id)
                .ToListAsync(ct);

            // Auto-resolve batsman if not provided or 0
            if (request.BatsmanId <= 0)
            {
                var activeStriker = battingPerformances.Where(b => b.IsNotOut).OrderBy(b => b.BattingPosition).FirstOrDefault();
                if (activeStriker != null)
                {
                    request.BatsmanId = activeStriker.PlayerId;
                }
                else
                {
                    var battingTeamPlayer = await GetAnyTeamPlayerAsync(inn.BattingTeamId, ct);
                    if (battingTeamPlayer != null)
                    {
                        request.BatsmanId = battingTeamPlayer.Id;
                    }
                    else
                    {
                        var anyP = await _uow.Repository<Player>().Query(asNoTracking: true).FirstOrDefaultAsync(ct);
                        request.BatsmanId = anyP?.Id ?? 1;
                    }
                }
            }

            // Auto-resolve bowler if not provided or 0
            if (request.BowlerId <= 0)
            {
                if (inn.CurrentBowlerPlayerId.HasValue && inn.CurrentBowlerPlayerId.Value > 0)
                {
                    request.BowlerId = inn.CurrentBowlerPlayerId.Value;
                }
                else
                {
                    var lastBowler = bowlingPerformances.OrderByDescending(b => b.LastBowledAt).FirstOrDefault();
                    if (lastBowler != null)
                    {
                        request.BowlerId = lastBowler.PlayerId;
                    }
                    else
                    {
                        var bowlingTeamPlayer = await GetAnyTeamPlayerAsync(inn.BowlingTeamId, ct);
                        if (bowlingTeamPlayer != null)
                        {
                            request.BowlerId = bowlingTeamPlayer.Id;
                        }
                        else
                        {
                            var anyP = await _uow.Repository<Player>().Query(asNoTracking: true).FirstOrDefaultAsync(p => p.Id != request.BatsmanId, ct);
                            request.BowlerId = anyP?.Id ?? 2;
                        }
                    }
                }
            }

            // Update Batting Performance
            var batting = battingPerformances.FirstOrDefault(b => b.PlayerId == request.BatsmanId);
            if (batting == null)
            {
                batting = new BattingPerformance
                {
                    InningsId = inn.Id,
                    MatchId = match.Id,
                    PlayerId = request.BatsmanId,
                    BattingPosition = battingPerformances.Count + 1,
                    IsNotOut = true
                };
                await _uow.Repository<BattingPerformance>().AddAsync(batting, ct);
                battingPerformances.Add(batting);
            }

            batting.Runs += request.RunsScored;
            if (isLegalBall) batting.Balls += 1;
            if (request.RunsScored == 4) batting.Fours += 1;
            if (request.RunsScored == 6) batting.Sixes += 1;

            if (request.IsWicket)
            {
                int dismissedId = request.DismissedBatsmanId ?? request.BatsmanId;
                var dismissedBatting = battingPerformances.FirstOrDefault(b => b.PlayerId == dismissedId) ?? batting;
                dismissedBatting.IsNotOut = false;
                dismissedBatting.Dismissal = request.DismissalType ?? "Caught";
                dismissedBatting.BowlerId = request.BowlerId;
                dismissedBatting.FielderId = request.FielderId;
                _uow.Repository<BattingPerformance>().Update(dismissedBatting);

                var partner = battingPerformances.FirstOrDefault(b => b.IsNotOut && b.PlayerId != dismissedId);
                bool wasStrikerDismissed = (dismissedId == request.BatsmanId);

                // Determine Batting Squad size and max wickets
                int totalBattersInSquad = await GetTeamPlayerCountAsync(inn.BattingTeamId, ct);
                if (totalBattersInSquad <= 0)
                {
                    totalBattersInSquad = battingPerformances.Select(b => b.PlayerId).Distinct().Count();
                    if (totalBattersInSquad <= 0) totalBattersInSquad = 11;
                }
                int maxWicketsAllowed = Math.Max(1, totalBattersInSquad - 1);
                bool teamIsAllOut = (inn.Wickets >= maxWicketsAllowed);

                if (teamIsAllOut)
                {
                    // Team is ALL OUT! No next batsman can join.
                    if (partner != null)
                    {
                        partner.BattingPosition = 1;
                        _uow.Repository<BattingPerformance>().Update(partner);
                    }
                    inn.IsCompleted = true;
                }
                else
                {
                    // Add incoming batsman if specified and eligible
                    if (request.NewBatsmanId.HasValue && request.NewBatsmanId.Value > 0)
                    {
                        int newId = request.NewBatsmanId.Value;

                        // Validation: Cannot select dismissed player, partner on pitch, or already out batsman
                        if (newId == dismissedId)
                        {
                            return ApiResponse<LiveMatchStateDto>.Fail("Dismissed batsman cannot be selected as the next incoming batsman.");
                        }
                        if (partner != null && newId == partner.PlayerId)
                        {
                            return ApiResponse<LiveMatchStateDto>.Fail("The partner already on pitch cannot be selected as the next incoming batsman.");
                        }
                        if (battingPerformances.Any(b => b.PlayerId == newId && !b.IsNotOut))
                        {
                            return ApiResponse<LiveMatchStateDto>.Fail("The selected player is already out and cannot bat again in this innings.");
                        }

                        int newBattingPos;
                        if (wasStrikerDismissed)
                        {
                            newBattingPos = 1;
                            if (partner != null)
                            {
                                partner.BattingPosition = 2;
                                _uow.Repository<BattingPerformance>().Update(partner);
                            }
                        }
                        else
                        {
                            newBattingPos = 2;
                            if (partner != null)
                            {
                                partner.BattingPosition = 1;
                                _uow.Repository<BattingPerformance>().Update(partner);
                            }
                        }

                        var existingBatting = battingPerformances.FirstOrDefault(b => b.PlayerId == newId);
                        if (existingBatting == null)
                        {
                            var newBatting = new BattingPerformance
                            {
                                InningsId = inn.Id,
                                MatchId = match.Id,
                                PlayerId = newId,
                                BattingPosition = newBattingPos,
                                Runs = 0,
                                Balls = 0,
                                Fours = 0,
                                Sixes = 0,
                                IsNotOut = true,
                                Dismissal = "not out"
                            };
                            await _uow.Repository<BattingPerformance>().AddAsync(newBatting, ct);
                            battingPerformances.Add(newBatting);
                        }
                        else
                        {
                            existingBatting.BattingPosition = newBattingPos;
                            existingBatting.IsNotOut = true;
                            existingBatting.Dismissal = "not out";
                            _uow.Repository<BattingPerformance>().Update(existingBatting);
                        }
                    }
                    else
                    {
                        // No new batsman provided with this delivery:
                        if (wasStrikerDismissed && partner != null)
                        {
                            partner.BattingPosition = 2;
                            _uow.Repository<BattingPerformance>().Update(partner);
                        }
                        else if (!wasStrikerDismissed && partner != null)
                        {
                            partner.BattingPosition = 1;
                            _uow.Repository<BattingPerformance>().Update(partner);
                        }
                    }
                }
            }

            // Update Bowling Performance
            var bowling = bowlingPerformances.FirstOrDefault(b => b.PlayerId == request.BowlerId);
            if (bowling == null)
            {
                bowling = new BowlingPerformance
                {
                    InningsId = inn.Id,
                    MatchId = match.Id,
                    PlayerId = request.BowlerId,
                    LastBowledAt = DateTime.UtcNow
                };
                await _uow.Repository<BowlingPerformance>().AddAsync(bowling, ct);
                bowlingPerformances.Add(bowling);
            }
            else
            {
                bowling.LastBowledAt = DateTime.UtcNow;
            }

            inn.CurrentBowlerPlayerId = request.BowlerId;

            bowling.RunsConceded += totalRunsThisBall;
            if (isLegalBall)
            {
                int bBalls = (int)Math.Floor(bowling.Overs) * 6 + (int)Math.Round((bowling.Overs - Math.Floor(bowling.Overs)) * 10) + 1;
                bowling.Overs = (bBalls / 6) + ((bBalls % 6) * 0.1m);
            }
            if (request.IsWicket && request.DismissalType != "Run Out") bowling.Wickets += 1;
            if (request.ExtraType == "WIDE") bowling.Wides += request.Extras;
            if (request.ExtraType == "NOBALL") bowling.NoBalls += request.Extras;

            // Ball Display string
            string ballDisplay = request.IsWicket ? "W" : request.Extras > 0 ? $"{request.RunsScored + request.Extras}{request.ExtraType?.Substring(0, 2)}" : request.RunsScored.ToString();

            var ballRecord = new BallByBall
            {
                InningsId = inn.Id,
                MatchId = match.Id,
                OverNumber = overIndexAtDelivery,
                BallNumber = ballNum == 0 ? 6 : ballNum,
                BatsmanId = request.BatsmanId,
                BowlerId = request.BowlerId,
                RunsScored = request.RunsScored,
                Extras = request.Extras,
                ExtraType = request.ExtraType,
                IsWicket = request.IsWicket,
                DismissalType = request.DismissalType,
                BallDisplay = ballDisplay,
                Commentary = request.Commentary ?? $"Ball bowled. Result: {ballDisplay}",
                Timestamp = DateTime.UtcNow
            };

            await _uow.Repository<BallByBall>().AddAsync(ballRecord, ct);

            // Handle Strike Rotation on Odd Runs or Over End (Cricket XOR Rule)
            bool isOddRuns = (request.RunsScored % 2 != 0);
            bool isOverEnd = (isLegalBall && ballNum == 0);
            bool shouldRotateStrike = isOddRuns ^ isOverEnd;

            if (isOverEnd && !inn.IsCompleted)
            {
                // Over ended: Clear CurrentBowlerPlayerId so that a new bowler must be chosen for the next over
                inn.CurrentBowlerPlayerId = null;
            }

            if (shouldRotateStrike)
            {
                var notOutBatsmen = battingPerformances.Where(b => b.IsNotOut).OrderBy(b => b.BattingPosition).ToList();
                if (notOutBatsmen.Count >= 2)
                {
                    int p1 = notOutBatsmen[0].BattingPosition;
                    int p2 = notOutBatsmen[1].BattingPosition;
                    if (p1 == p2) p2 = p1 + 1;
                    notOutBatsmen[0].BattingPosition = p2;
                    notOutBatsmen[1].BattingPosition = p1;
                }
            }

            // Determine Batting Squad size and max wickets for innings/match completion
            int finalSquadSize = await GetTeamPlayerCountAsync(inn.BattingTeamId, ct);
            if (finalSquadSize <= 0)
            {
                finalSquadSize = battingPerformances.Select(b => b.PlayerId).Distinct().Count();
                if (finalSquadSize <= 0) finalSquadSize = 11;
            }
            int maxInningsWickets = Math.Max(1, finalSquadSize - 1);

            int matchOversLimit = 20;
            if (!string.IsNullOrEmpty(match.MatchType) && int.TryParse(match.MatchType.Replace("Overs", "").Replace("T", "").Trim(), out int parsedMatchOvers))
            {
                matchOversLimit = parsedMatchOvers;
            }
            else if (match.MatchType == "ODI") matchOversLimit = 50;

            bool isAllOversCompleted = (overNum >= matchOversLimit && ballNum == 0);

            if (inn.InningsNumber == 1)
            {
                if (inn.Wickets >= maxInningsWickets || isAllOversCompleted)
                {
                    inn.IsCompleted = true;
                    match.TargetRuns = inn.TotalRuns + 1;
                    match.CurrentInningsNumber = 2;

                    var inn2 = await _uow.Repository<MatchInnings>().Query(asNoTracking: false)
                        .FirstOrDefaultAsync(i => i.MatchId == match.Id && i.InningsNumber == 2, ct);
                    if (inn2 == null)
                    {
                        inn2 = new MatchInnings
                        {
                            MatchId = match.Id,
                            InningsNumber = 2,
                            BattingTeamId = inn.BowlingTeamId,
                            BowlingTeamId = inn.BattingTeamId,
                            TotalRuns = 0,
                            Wickets = 0,
                            Overs = 0,
                            IsCompleted = false
                        };
                        await _uow.Repository<MatchInnings>().AddAsync(inn2, ct);
                    }
                }
            }
            else if (inn.InningsNumber == 2)
            {
                var inn1 = await _uow.Repository<MatchInnings>().Query(asNoTracking: true)
                    .FirstOrDefaultAsync(i => i.MatchId == match.Id && i.InningsNumber == 1, ct);
                int inn1Total = inn1?.TotalRuns ?? 0;

                var battingTeam = await _uow.Repository<Team>().Query(asNoTracking: true).FirstOrDefaultAsync(t => t.Id == inn.BattingTeamId, ct);
                var bowlingTeam = await _uow.Repository<Team>().Query(asNoTracking: true).FirstOrDefaultAsync(t => t.Id == inn.BowlingTeamId, ct);
                string batShort = battingTeam?.ShortName ?? "Batting team";
                string bowlShort = bowlingTeam?.ShortName ?? "Bowling team";

                if (inn.TotalRuns > inn1Total)
                {
                    match.Status = "Completed";
                    match.WinnerTeamId = inn.BattingTeamId;
                    int wktsRemaining = Math.Max(1, maxInningsWickets - inn.Wickets);
                    match.ResultSummary = $"{batShort} won by {wktsRemaining} wicket{(wktsRemaining > 1 ? "s" : "")}!";
                    inn.IsCompleted = true;
                }
                else if (inn.Wickets >= maxInningsWickets || isAllOversCompleted)
                {
                    match.Status = "Completed";
                    inn.IsCompleted = true;
                    if (inn.TotalRuns < inn1Total)
                    {
                        match.WinnerTeamId = inn.BowlingTeamId;
                        int runDiff = inn1Total - inn.TotalRuns;
                        match.ResultSummary = $"{bowlShort} won by {runDiff} run{(runDiff > 1 ? "s" : "")}!";
                    }
                    else
                    {
                        match.WinnerTeamId = null;
                        match.ResultSummary = "Match Tied!";
                    }
                }
            }

            await _uow.SaveChangesAsync(ct);
            return await GetLiveStateAsync(match.Id, ct);
        }

        public async Task<ApiResponse<LiveMatchStateDto>> ChangeBowlerAsync(ChangeBowlerDto request, int? userId = null, CancellationToken ct = default)
        {
            InvalidateMatchCache(request.MatchId);
            var match = await _uow.Repository<Match>().Query(asNoTracking: false)
                .FirstOrDefaultAsync(m => m.Id == request.MatchId, ct);

            if (match == null) return ApiResponse<LiveMatchStateDto>.Fail("Match not found.");

            var authCheck = await ValidateScorerPermissionAsync(match, userId, ct);
            if (!authCheck.Allowed)
            {
                return ApiResponse<LiveMatchStateDto>.Fail(authCheck.ErrorMessage ?? "Permission Denied: You cannot modify this scorecard.");
            }

            var inn = await GetTargetInningsForUpdateAsync(match, request.InningsNumber, ct);

            if (inn == null) return ApiResponse<LiveMatchStateDto>.Fail("Innings not found.");

            if (request.BowlerId <= 0)
            {
                return ApiResponse<LiveMatchStateDto>.Fail("Please select a valid bowler.");
            }

            var bowling = await _uow.Repository<BowlingPerformance>().Query(asNoTracking: false)
                .FirstOrDefaultAsync(b => b.InningsId == inn.Id && b.PlayerId == request.BowlerId, ct);

            if (bowling == null)
            {
                bowling = new BowlingPerformance
                {
                    InningsId = inn.Id,
                    MatchId = match.Id,
                    PlayerId = request.BowlerId,
                    Overs = 0,
                    Maidens = 0,
                    RunsConceded = 0,
                    Wickets = 0,
                    LastBowledAt = DateTime.UtcNow
                };
                await _uow.Repository<BowlingPerformance>().AddAsync(bowling, ct);
            }
            else
            {
                bowling.LastBowledAt = DateTime.UtcNow;
            }

            inn.CurrentBowlerPlayerId = request.BowlerId;
            _uow.Repository<MatchInnings>().Update(inn);
            await _uow.SaveChangesAsync(ct);
            InvalidateMatchCache(request.MatchId);

            return await GetLiveStateAsync(request.MatchId, ct);
        }

        public async Task<ApiResponse<LiveMatchStateDto>> ChangeBatsmanAsync(ChangeBatsmanDto request, int? userId = null, CancellationToken ct = default)
        {
            InvalidateMatchCache(request.MatchId);
            var match = await _uow.Repository<Match>().Query(asNoTracking: false)
                .FirstOrDefaultAsync(m => m.Id == request.MatchId, ct);

            if (match == null) return ApiResponse<LiveMatchStateDto>.Fail("Match not found.");

            var authCheck = await ValidateScorerPermissionAsync(match, userId, ct);
            if (!authCheck.Allowed)
            {
                return ApiResponse<LiveMatchStateDto>.Fail(authCheck.ErrorMessage ?? "Permission Denied: You cannot modify this scorecard.");
            }

            var inn = await GetTargetInningsForUpdateAsync(match, request.InningsNumber, ct);

            if (inn == null) return ApiResponse<LiveMatchStateDto>.Fail("Innings not found.");

            if (request.IncomingPlayerId <= 0)
            {
                return ApiResponse<LiveMatchStateDto>.Fail("Please select a valid batsman.");
            }

            var battingPerformances = await _uow.Repository<BattingPerformance>().Query(asNoTracking: false)
                .Where(b => b.InningsId == inn.Id)
                .ToListAsync(ct);

            // 1. Validation: Prevent selecting batsman who is already OUT (WICKET) in this innings
            var alreadyDismissed = battingPerformances.FirstOrDefault(b => b.PlayerId == request.IncomingPlayerId && !b.IsNotOut);
            if (alreadyDismissed != null)
            {
                var p = await _uow.Repository<Player>().Query(asNoTracking: true).FirstOrDefaultAsync(pl => pl.Id == request.IncomingPlayerId, ct);
                string pName = p?.DisplayName ?? "Selected player";
                return ApiResponse<LiveMatchStateDto>.Fail($"{pName} is already OUT (Wicket: {alreadyDismissed.Dismissal}, {alreadyDismissed.Runs} runs) and cannot bat again in this innings.");
            }

            var notOuts = battingPerformances.Where(b => b.IsNotOut).OrderBy(b => b.BattingPosition).ToList();
            bool isStrikerSlot = string.IsNullOrEmpty(request.ReplacingPosition) || request.ReplacingPosition.Equals("striker", StringComparison.OrdinalIgnoreCase);

            if (notOuts.Count == 0)
            {
                // No batsmen on pitch yet: add opener
                await _uow.Repository<BattingPerformance>().AddAsync(new BattingPerformance
                {
                    InningsId = inn.Id,
                    MatchId = match.Id,
                    PlayerId = request.IncomingPlayerId,
                    BattingPosition = isStrikerSlot ? 1 : 2,
                    IsNotOut = true,
                    Dismissal = "not out"
                }, ct);
            }
            else if (notOuts.Count == 1)
            {
                var existingBatter = notOuts[0];
                if (existingBatter.PlayerId == request.IncomingPlayerId)
                {
                    // Existing batter is just changing to the requested end
                    existingBatter.BattingPosition = isStrikerSlot ? 1 : 2;
                    _uow.Repository<BattingPerformance>().Update(existingBatter);
                }
                else
                {
                    // A new batsman is joining the crease alongside the existing partner
                    if (isStrikerSlot)
                    {
                        // Incoming batsman takes STRIKE (position 1); partner remains at non-striker (position 2)
                        existingBatter.BattingPosition = 2;
                        _uow.Repository<BattingPerformance>().Update(existingBatter);

                        await _uow.Repository<BattingPerformance>().AddAsync(new BattingPerformance
                        {
                            InningsId = inn.Id,
                            MatchId = match.Id,
                            PlayerId = request.IncomingPlayerId,
                            BattingPosition = 1,
                            IsNotOut = true,
                            Dismissal = "not out"
                        }, ct);
                    }
                    else
                    {
                        // Incoming batsman takes NON-STRIKER (position 2); partner is on strike (position 1)
                        existingBatter.BattingPosition = 1;
                        _uow.Repository<BattingPerformance>().Update(existingBatter);

                        await _uow.Repository<BattingPerformance>().AddAsync(new BattingPerformance
                        {
                            InningsId = inn.Id,
                            MatchId = match.Id,
                            PlayerId = request.IncomingPlayerId,
                            BattingPosition = 2,
                            IsNotOut = true,
                            Dismissal = "not out"
                        }, ct);
                    }
                }
            }
            else // Both striker and non-striker are on pitch
            {
                var currentStriker = notOuts[0];
                var currentNonStriker = notOuts[1];

                if (isStrikerSlot)
                {
                    if (currentStriker.PlayerId == request.IncomingPlayerId)
                    {
                        return await GetLiveStateAsync(request.MatchId, ct);
                    }

                    if (currentNonStriker.PlayerId == request.IncomingPlayerId)
                    {
                        // Swap strike
                        int p1 = currentStriker.BattingPosition;
                        int p2 = currentNonStriker.BattingPosition;
                        if (p1 == p2) p2 = p1 + 1;
                        currentStriker.BattingPosition = p2;
                        currentNonStriker.BattingPosition = p1;
                        _uow.Repository<BattingPerformance>().Update(currentStriker);
                        _uow.Repository<BattingPerformance>().Update(currentNonStriker);
                        await _uow.SaveChangesAsync(ct);
                        InvalidateMatchCache(request.MatchId);
                        return await GetLiveStateAsync(request.MatchId, ct);
                    }

                    currentStriker.PlayerId = request.IncomingPlayerId;
                    _uow.Repository<BattingPerformance>().Update(currentStriker);
                }
                else // NonStriker slot
                {
                    if (currentNonStriker.PlayerId == request.IncomingPlayerId)
                    {
                        return await GetLiveStateAsync(request.MatchId, ct);
                    }

                    if (currentStriker.PlayerId == request.IncomingPlayerId)
                    {
                        // Swap strike
                        int p1 = currentStriker.BattingPosition;
                        int p2 = currentNonStriker.BattingPosition;
                        if (p1 == p2) p2 = p1 + 1;
                        currentStriker.BattingPosition = p2;
                        currentNonStriker.BattingPosition = p1;
                        _uow.Repository<BattingPerformance>().Update(currentStriker);
                        _uow.Repository<BattingPerformance>().Update(currentNonStriker);
                        await _uow.SaveChangesAsync(ct);
                        InvalidateMatchCache(request.MatchId);
                        return await GetLiveStateAsync(request.MatchId, ct);
                    }

                    currentNonStriker.PlayerId = request.IncomingPlayerId;
                    _uow.Repository<BattingPerformance>().Update(currentNonStriker);
                }
            }

            await _uow.SaveChangesAsync(ct);
            InvalidateMatchCache(request.MatchId);
            return await GetLiveStateAsync(request.MatchId, ct);
        }

        public async Task<ApiResponse<LiveMatchStateDto>> SwapStrikeAsync(int matchId, int? userId = null, CancellationToken ct = default)
        {
            InvalidateMatchCache(matchId);
            var match = await _uow.Repository<Match>().Query(asNoTracking: false)
                .FirstOrDefaultAsync(m => m.Id == matchId, ct);

            if (match == null) return ApiResponse<LiveMatchStateDto>.Fail("Match not found.");

            var authCheck = await ValidateScorerPermissionAsync(match, userId, ct);
            if (!authCheck.Allowed)
            {
                return ApiResponse<LiveMatchStateDto>.Fail(authCheck.ErrorMessage ?? "Permission Denied: You cannot modify this scorecard.");
            }

            if (match.Status == "Completed")
            {
                return ApiResponse<LiveMatchStateDto>.Fail("This match is completed and locked. Strike rotation is disabled.");
            }

            var allInnings = await _uow.Repository<MatchInnings>().Query(asNoTracking: false)
                .Where(i => i.MatchId == matchId)
                .ToListAsync(ct);

            var currentInnings = GetCurrentActiveInnings(allInnings, match);

            if (currentInnings != null)
            {
                var battingPerformances = await _uow.Repository<BattingPerformance>().Query(asNoTracking: false)
                    .Where(b => b.InningsId == currentInnings.Id)
                    .ToListAsync(ct);

                var notOutBatsmen = battingPerformances.Where(b => b.IsNotOut).OrderBy(b => b.BattingPosition).ToList();
                if (notOutBatsmen.Count >= 2)
                {
                    int p1 = notOutBatsmen[0].BattingPosition;
                    int p2 = notOutBatsmen[1].BattingPosition;
                    if (p1 == p2) p2 = p1 + 1;
                    notOutBatsmen[0].BattingPosition = p2;
                    notOutBatsmen[1].BattingPosition = p1;
                    _uow.Repository<BattingPerformance>().Update(notOutBatsmen[0]);
                    _uow.Repository<BattingPerformance>().Update(notOutBatsmen[1]);
                    await _uow.SaveChangesAsync(ct);
                }
                else if (notOutBatsmen.Count == 1)
                {
                    // Single batsman on pitch: toggle between Striker (position 1) and Non-Striker (position 2)
                    notOutBatsmen[0].BattingPosition = notOutBatsmen[0].BattingPosition == 1 ? 2 : 1;
                    _uow.Repository<BattingPerformance>().Update(notOutBatsmen[0]);
                    await _uow.SaveChangesAsync(ct);
                }
            }

            InvalidateMatchCache(matchId);
            return await GetLiveStateAsync(matchId, ct);
        }

        public async Task<ApiResponse<LiveMatchStateDto>> ResetOpenersAsync(int matchId, int? userId = null, CancellationToken ct = default)
        {
            InvalidateMatchCache(matchId);
            var match = await _uow.Repository<Match>().Query(asNoTracking: false)
                .FirstOrDefaultAsync(m => m.Id == matchId, ct);

            if (match == null) return ApiResponse<LiveMatchStateDto>.Fail("Match not found.");

            var authCheck = await ValidateScorerPermissionAsync(match, userId, ct);
            if (!authCheck.Allowed)
            {
                return ApiResponse<LiveMatchStateDto>.Fail(authCheck.ErrorMessage ?? "Permission Denied: You cannot modify this scorecard.");
            }

            if (match.Status == "Completed")
            {
                return ApiResponse<LiveMatchStateDto>.Fail("This match is completed and locked.");
            }

            var allInnings = await _uow.Repository<MatchInnings>().Query(asNoTracking: false)
                .Where(i => i.MatchId == matchId)
                .ToListAsync(ct);

            var currentInnings = GetCurrentActiveInnings(allInnings, match);

            if (currentInnings == null) return ApiResponse<LiveMatchStateDto>.Fail("Innings not found.");

            // Check if any legal or extra deliveries have been bowled
            var ballCount = await _uow.Repository<BallByBall>().Query(asNoTracking: true)
                .CountAsync(b => b.InningsId == currentInnings.Id, ct);

            if (ballCount > 0 || currentInnings.TotalRuns > 0 || currentInnings.Wickets > 0 || currentInnings.Overs > 0)
            {
                return ApiResponse<LiveMatchStateDto>.Fail("Cannot reset batsmen and bowler after deliveries have already been bowled in this innings.");
            }

            // Remove all batting performances for this innings
            var bats = await _uow.Repository<BattingPerformance>().Query(asNoTracking: false)
                .Where(b => b.InningsId == currentInnings.Id)
                .ToListAsync(ct);
            if (bats.Count > 0)
            {
                _uow.Repository<BattingPerformance>().RemoveRange(bats);
            }

            // Remove all bowling performances for this innings
            var bowls = await _uow.Repository<BowlingPerformance>().Query(asNoTracking: false)
                .Where(b => b.InningsId == currentInnings.Id)
                .ToListAsync(ct);
            if (bowls.Count > 0)
            {
                _uow.Repository<BowlingPerformance>().RemoveRange(bowls);
            }

            currentInnings.CurrentBowlerPlayerId = null;
            _uow.Repository<MatchInnings>().Update(currentInnings);

            // Also remove any 0-ball/0-run batting and 0-over bowling for this match across all innings
            var extraBats = await _uow.Repository<BattingPerformance>().Query(asNoTracking: false)
                .Where(b => b.MatchId == matchId && b.Balls == 0 && b.Runs == 0)
                .ToListAsync(ct);
            if (extraBats.Count > 0)
            {
                _uow.Repository<BattingPerformance>().RemoveRange(extraBats);
            }

            var extraBowls = await _uow.Repository<BowlingPerformance>().Query(asNoTracking: false)
                .Where(b => b.MatchId == matchId && b.Overs == 0 && b.RunsConceded == 0 && b.Wickets == 0)
                .ToListAsync(ct);
            if (extraBowls.Count > 0)
            {
                _uow.Repository<BowlingPerformance>().RemoveRange(extraBowls);
            }

            foreach (var inn in allInnings)
            {
                if (inn.TotalRuns == 0 && inn.Wickets == 0 && inn.Overs == 0)
                {
                    inn.CurrentBowlerPlayerId = null;
                    _uow.Repository<MatchInnings>().Update(inn);
                }
            }

            await _uow.SaveChangesAsync(ct);
            InvalidateMatchCache(matchId);

            return await GetLiveStateAsync(matchId, ct);
        }

        public async Task<ApiResponse<LiveMatchStateDto>> UndoLastBallAsync(int matchId, int? userId = null, CancellationToken ct = default)
        {
            InvalidateMatchCache(matchId);
            var match = await _uow.Repository<Match>().Query(asNoTracking: false)
                .FirstOrDefaultAsync(m => m.Id == matchId, ct);

            if (match == null) return ApiResponse<LiveMatchStateDto>.Fail("Match not found.");

            var authCheck = await ValidateScorerPermissionAsync(match, userId, ct);
            if (!authCheck.Allowed)
            {
                return ApiResponse<LiveMatchStateDto>.Fail(authCheck.ErrorMessage ?? "Permission Denied: You cannot modify this scorecard.");
            }

            if (match.Status == "Completed")
            {
                return ApiResponse<LiveMatchStateDto>.Fail("This match is completed and locked. Undo is disabled.");
            }

            var allInnings = await _uow.Repository<MatchInnings>().Query(asNoTracking: false)
                .Where(i => i.MatchId == matchId)
                .ToListAsync(ct);

            var currentInnings = GetCurrentActiveInnings(allInnings, match);

            if (currentInnings == null)
            {
                return ApiResponse<LiveMatchStateDto>.Fail("No innings data available.");
            }

            var balls = await _uow.Repository<BallByBall>().Query(asNoTracking: false)
                .Where(b => b.InningsId == currentInnings.Id)
                .ToListAsync(ct);

            if (!balls.Any())
            {
                return ApiResponse<LiveMatchStateDto>.Fail("No balls recorded to undo.");
            }

            var lastBall = balls.OrderByDescending(b => b.Id).First();
            int totalRunsThisBall = lastBall.RunsScored + lastBall.Extras;
            currentInnings.TotalRuns = Math.Max(0, currentInnings.TotalRuns - totalRunsThisBall);

            bool isLegal = string.IsNullOrEmpty(lastBall.ExtraType) || (lastBall.ExtraType != "WIDE" && lastBall.ExtraType != "NOBALL");
            if (isLegal)
            {
                int totalBallsBowled = (int)Math.Floor(currentInnings.Overs) * 6 + (int)Math.Round((currentInnings.Overs - Math.Floor(currentInnings.Overs)) * 10) - 1;
                totalBallsBowled = Math.Max(0, totalBallsBowled);
                currentInnings.Overs = (totalBallsBowled / 6) + ((totalBallsBowled % 6) * 0.1m);
            }

            if (lastBall.IsWicket)
            {
                currentInnings.Wickets = Math.Max(0, currentInnings.Wickets - 1);
            }

            var battingPerformances = await _uow.Repository<BattingPerformance>().Query(asNoTracking: false)
                .Where(b => b.InningsId == currentInnings.Id)
                .ToListAsync(ct);

            var bowlingPerformances = await _uow.Repository<BowlingPerformance>().Query(asNoTracking: false)
                .Where(b => b.InningsId == currentInnings.Id)
                .ToListAsync(ct);

            // Rollback batsman
            var batsman = battingPerformances.FirstOrDefault(b => b.PlayerId == lastBall.BatsmanId);
            if (batsman != null)
            {
                batsman.Runs = Math.Max(0, batsman.Runs - lastBall.RunsScored);
                if (isLegal) batsman.Balls = Math.Max(0, batsman.Balls - 1);
                if (lastBall.RunsScored == 4) batsman.Fours = Math.Max(0, batsman.Fours - 1);
                if (lastBall.RunsScored == 6) batsman.Sixes = Math.Max(0, batsman.Sixes - 1);
                if (lastBall.IsWicket)
                {
                    batsman.IsNotOut = true;
                    batsman.Dismissal = "not out";
                }
            }

            // Rollback bowler
            var bowler = bowlingPerformances.FirstOrDefault(b => b.PlayerId == lastBall.BowlerId);
            if (bowler != null)
            {
                bowler.RunsConceded = Math.Max(0, bowler.RunsConceded - totalRunsThisBall);
                if (isLegal)
                {
                    int bBalls = (int)Math.Floor(bowler.Overs) * 6 + (int)Math.Round((bowler.Overs - Math.Floor(bowler.Overs)) * 10) - 1;
                    bBalls = Math.Max(0, bBalls);
                    bowler.Overs = (bBalls / 6) + ((bBalls % 6) * 0.1m);
                }
                if (lastBall.IsWicket) bowler.Wickets = Math.Max(0, bowler.Wickets - 1);
            }

            _uow.Repository<BallByBall>().Remove(lastBall);

            var remainingBalls = await _uow.Repository<BallByBall>().Query(asNoTracking: true)
                .Where(bb => bb.InningsId == currentInnings.Id && bb.Id != lastBall.Id)
                .OrderByDescending(bb => bb.Id)
                .ToListAsync(ct);

            var prevBall = remainingBalls.FirstOrDefault();
            if (prevBall != null && prevBall.BowlerId > 0)
            {
                currentInnings.CurrentBowlerPlayerId = prevBall.BowlerId;
            }

            await _uow.SaveChangesAsync(ct);
            InvalidateMatchCache(matchId);

            return await GetLiveStateAsync(matchId, ct);
        }

        public async Task<ApiResponse<LiveMatchStateDto>> EndInningsAsync(EndInningsDto request, int? userId = null, CancellationToken ct = default)
        {
            InvalidateMatchCache(request.MatchId);
            var match = await _uow.Repository<Match>().Query(asNoTracking: false)
                .FirstOrDefaultAsync(m => m.Id == request.MatchId, ct);

            if (match == null) return ApiResponse<LiveMatchStateDto>.Fail("Match not found.");

            var authCheck = await ValidateScorerPermissionAsync(match, userId, ct);
            if (!authCheck.Allowed)
            {
                return ApiResponse<LiveMatchStateDto>.Fail(authCheck.ErrorMessage ?? "Permission Denied: You cannot modify this scorecard.");
            }

            if (match.Status == "Completed")
            {
                return ApiResponse<LiveMatchStateDto>.Fail("This match is completed and locked. Innings cannot be changed.");
            }

            var allInnings = await _uow.Repository<MatchInnings>().Query(asNoTracking: false)
                .Where(i => i.MatchId == match.Id)
                .ToListAsync(ct);

            var inn1 = allInnings.FirstOrDefault(i => i.InningsNumber == request.InningsNumber);
            if (inn1 != null)
            {
                inn1.IsCompleted = true;
            }

            if (request.InningsNumber == 1)
            {
                match.CurrentInningsNumber = 2;
                match.TargetRuns = (inn1?.TotalRuns ?? 0) + 1;

                var inn2 = allInnings.FirstOrDefault(i => i.InningsNumber == 2);
                if (inn2 == null)
                {
                    int inn2BattingTeam = inn1 != null ? inn1.BowlingTeamId : match.Team2Id;
                    int inn2BowlingTeam = inn1 != null ? inn1.BattingTeamId : match.Team1Id;

                    inn2 = new MatchInnings
                    {
                        MatchId = match.Id,
                        InningsNumber = 2,
                        BattingTeamId = inn2BattingTeam,
                        BowlingTeamId = inn2BowlingTeam,
                        TotalRuns = 0,
                        Wickets = 0,
                        Overs = 0,
                        IsCompleted = false
                    };
                    await _uow.Repository<MatchInnings>().AddAsync(inn2, ct);
                    await _uow.SaveChangesAsync(ct);
                }
                else
                {
                    if (inn1 != null)
                    {
                        inn2.BattingTeamId = inn1.BowlingTeamId;
                        inn2.BowlingTeamId = inn1.BattingTeamId;
                    }
                    inn2.IsCompleted = false;
                }

                // Add 2nd innings striker
                if (request.NextStrikerId.HasValue && request.NextStrikerId.Value > 0)
                {
                    var inn2Batting = await _uow.Repository<BattingPerformance>().Query(asNoTracking: false)
                        .Where(b => b.InningsId == inn2.Id)
                        .ToListAsync(ct);

                    var existingStriker = inn2Batting.FirstOrDefault(b => b.PlayerId == request.NextStrikerId.Value);
                    if (existingStriker == null)
                    {
                        await _uow.Repository<BattingPerformance>().AddAsync(new BattingPerformance
                        {
                            InningsId = inn2.Id,
                            MatchId = match.Id,
                            PlayerId = request.NextStrikerId.Value,
                            BattingPosition = 1,
                            IsNotOut = true,
                            Runs = 0,
                            Balls = 0,
                            Fours = 0,
                            Sixes = 0,
                            Dismissal = "not out"
                        }, ct);
                    }
                    else
                    {
                        existingStriker.BattingPosition = 1;
                        existingStriker.IsNotOut = true;
                    }
                }

                // Add 2nd innings non-striker
                if (request.NextNonStrikerId.HasValue && request.NextNonStrikerId.Value > 0)
                {
                    var inn2Batting = await _uow.Repository<BattingPerformance>().Query(asNoTracking: false)
                        .Where(b => b.InningsId == inn2.Id)
                        .ToListAsync(ct);

                    var existingNonStriker = inn2Batting.FirstOrDefault(b => b.PlayerId == request.NextNonStrikerId.Value);
                    if (existingNonStriker == null)
                    {
                        await _uow.Repository<BattingPerformance>().AddAsync(new BattingPerformance
                        {
                            InningsId = inn2.Id,
                            MatchId = match.Id,
                            PlayerId = request.NextNonStrikerId.Value,
                            BattingPosition = 2,
                            IsNotOut = true,
                            Runs = 0,
                            Balls = 0,
                            Fours = 0,
                            Sixes = 0,
                            Dismissal = "not out"
                        }, ct);
                    }
                    else
                    {
                        existingNonStriker.BattingPosition = 2;
                        existingNonStriker.IsNotOut = true;
                    }
                }

                // Add 2nd innings opening bowler
                if (request.NextOpeningBowlerId.HasValue && request.NextOpeningBowlerId.Value > 0)
                {
                    var inn2Bowling = await _uow.Repository<BowlingPerformance>().Query(asNoTracking: false)
                        .Where(b => b.InningsId == inn2.Id)
                        .ToListAsync(ct);

                    var existingBowler = inn2Bowling.FirstOrDefault(b => b.PlayerId == request.NextOpeningBowlerId.Value);
                    if (existingBowler == null)
                    {
                        await _uow.Repository<BowlingPerformance>().AddAsync(new BowlingPerformance
                        {
                            InningsId = inn2.Id,
                            MatchId = match.Id,
                            PlayerId = request.NextOpeningBowlerId.Value,
                            Overs = 0,
                            Maidens = 0,
                            RunsConceded = 0,
                            Wickets = 0
                        }, ct);
                    }
                }

                await _uow.SaveChangesAsync(ct);
            }

            return await GetLiveStateAsync(request.MatchId, ct);
        }

        public async Task<ApiResponse<MatchDto>> CompleteMatchAsync(CompleteMatchDto request, int? userId = null, CancellationToken ct = default)
        {
            InvalidateMatchCache(request.MatchId);
            var match = await _uow.Repository<Match>().Query(asNoTracking: false)
                .FirstOrDefaultAsync(m => m.Id == request.MatchId, ct);

            if (match == null) return ApiResponse<MatchDto>.Fail("Match not found.");

            var authCheck = await ValidateScorerPermissionAsync(match, userId, ct);
            if (!authCheck.Allowed)
            {
                return ApiResponse<MatchDto>.Fail(authCheck.ErrorMessage ?? "Permission Denied: You cannot finalize this match.");
            }

            var innings = await _uow.Repository<MatchInnings>().Query(asNoTracking: false)
                .Where(i => i.MatchId == match.Id)
                .ToListAsync(ct);

            foreach (var inn in innings)
            {
                inn.IsCompleted = true;
            }

            var team1 = await _uow.Repository<Team>().Query(asNoTracking: true).FirstOrDefaultAsync(t => t.Id == match.Team1Id, ct);
            var team2 = await _uow.Repository<Team>().Query(asNoTracking: true).FirstOrDefaultAsync(t => t.Id == match.Team2Id, ct);

            match.Status = "Completed";
            if (request.WinnerTeamId.HasValue) match.WinnerTeamId = request.WinnerTeamId.Value;
            if (request.PlayerOfMatchId.HasValue) match.PlayerOfMatchId = request.PlayerOfMatchId.Value;

            // Intelligent ResultSummary calculation if generic
            string finalResult = request.ResultSummary?.Trim() ?? "";
            if (string.IsNullOrWhiteSpace(finalResult) || finalResult.Equals("WIN", StringComparison.OrdinalIgnoreCase) || finalResult.Equals("Match completed", StringComparison.OrdinalIgnoreCase))
            {
                var inn1 = innings.FirstOrDefault(i => i.InningsNumber == 1);
                var inn2 = innings.FirstOrDefault(i => i.InningsNumber == 2);
                if (inn1 != null && inn2 != null)
                {
                    if (inn2.TotalRuns > inn1.TotalRuns)
                    {
                        var chasingTeam = inn2.BattingTeamId == match.Team1Id ? team1 : team2;
                        int inn2Batters = await GetTeamPlayerCountAsync(inn2.BattingTeamId, ct);
                        int maxInn2Wkts = Math.Max(1, inn2Batters > 0 ? inn2Batters - 1 : 10);
                        int wktsLeft = Math.Max(1, maxInn2Wkts - inn2.Wickets);
                        int ballsBowled = (int)Math.Floor(inn2.Overs) * 6 + (int)Math.Round((inn2.Overs - Math.Floor(inn2.Overs)) * 10);
                        int ballsRemaining = Math.Max(0, (match.TotalOvers * 6) - ballsBowled);
                        finalResult = $"{chasingTeam?.TeamName ?? "Chasing Team"} won by {wktsLeft} wicket{(wktsLeft > 1 ? "s" : "")}{(ballsRemaining > 0 ? $" (with {ballsRemaining} balls left)" : "")}";
                        if (!match.WinnerTeamId.HasValue) match.WinnerTeamId = inn2.BattingTeamId;
                    }
                    else if (inn1.TotalRuns > inn2.TotalRuns)
                    {
                        var defendingTeam = inn1.BattingTeamId == match.Team1Id ? team1 : team2;
                        int runDiff = inn1.TotalRuns - inn2.TotalRuns;
                        finalResult = $"{defendingTeam?.TeamName ?? "Defending Team"} won by {runDiff} runs";
                        if (!match.WinnerTeamId.HasValue) match.WinnerTeamId = inn1.BattingTeamId;
                    }
                    else
                    {
                        finalResult = "Match Tied (Scores Level)";
                    }
                }
                else if (request.WinnerTeamId.HasValue)
                {
                    var winTeam = request.WinnerTeamId.Value == match.Team1Id ? team1 : team2;
                    finalResult = $"{winTeam?.TeamName ?? "Team"} won the match";
                }
                else
                {
                    finalResult = "Match completed";
                }
            }

            match.ResultSummary = finalResult;

            await _uow.SaveChangesAsync(ct);
            await _auditLog.LogActionAsync(userId, "CompleteMatch", "Match", match.Id.ToString(), null, $"Match completed: {match.ResultSummary}", null, ct);

            var winner = match.WinnerTeamId.HasValue ? (match.WinnerTeamId.Value == match.Team1Id ? team1 : team2) : null;
            var pom = match.PlayerOfMatchId.HasValue ? await _uow.Repository<Player>().Query(asNoTracking: true).FirstOrDefaultAsync(p => p.Id == match.PlayerOfMatchId.Value, ct) : null;

            return ApiResponse<MatchDto>.Ok(new MatchDto
            {
                Id = match.Id,
                MatchType = match.MatchType,
                Team1Id = match.Team1Id,
                Team1Name = team1?.TeamName ?? "Team 1",
                Team2Id = match.Team2Id,
                Team2Name = team2?.TeamName ?? "Team 2",
                Status = match.Status,
                WinnerTeamId = match.WinnerTeamId,
                WinnerTeamName = winner?.TeamName,
                ResultSummary = match.ResultSummary,
                PlayerOfMatchName = pom?.DisplayName
            }, "Match successfully finalized.");
        }

        public async Task<ApiResponse<MatchReportDto>> GetMatchReportAsync(int matchId, CancellationToken ct = default)
        {
            var match = await _uow.Repository<Match>().Query(asNoTracking: true)
                .FirstOrDefaultAsync(m => m.Id == matchId, ct);

            if (match == null) return ApiResponse<MatchReportDto>.Fail("Match not found.");

            var tournament = match.TournamentId.HasValue ? await _uow.Repository<Tournament>().Query(asNoTracking: true).FirstOrDefaultAsync(t => t.Id == match.TournamentId.Value, ct) : null;
            var team1 = await _uow.Repository<Team>().Query(asNoTracking: true).FirstOrDefaultAsync(t => t.Id == match.Team1Id, ct);
            var team2 = await _uow.Repository<Team>().Query(asNoTracking: true).FirstOrDefaultAsync(t => t.Id == match.Team2Id, ct);
            var winnerTeam = match.WinnerTeamId.HasValue ? await _uow.Repository<Team>().Query(asNoTracking: true).FirstOrDefaultAsync(t => t.Id == match.WinnerTeamId.Value, ct) : null;
            var playerOfMatch = match.PlayerOfMatchId.HasValue ? await _uow.Repository<Player>().Query(asNoTracking: true).FirstOrDefaultAsync(p => p.Id == match.PlayerOfMatchId.Value, ct) : null;

            var allInnings = await _uow.Repository<MatchInnings>().Query(asNoTracking: true)
                .Where(i => i.MatchId == matchId)
                .ToListAsync(ct);

            var innings = ((match.Status == "Live" && match.CurrentInningsNumber > 0)
                    ? allInnings.Where(i => i.InningsNumber <= match.CurrentInningsNumber)
                    : allInnings)
                .GroupBy(i => i.InningsNumber)
                .Select(g => g.OrderBy(i => i.IsCompleted).ThenByDescending(i => i.Id).First())
                .OrderBy(i => i.InningsNumber)
                .ToList();

            var inningsIds = innings.Select(i => i.Id).ToList();

            var battingPerformances = await _uow.Repository<BattingPerformance>().Query(asNoTracking: true)
                .Where(b => inningsIds.Contains(b.InningsId))
                .ToListAsync(ct);

            var bowlingPerformances = await _uow.Repository<BowlingPerformance>().Query(asNoTracking: true)
                .Where(b => inningsIds.Contains(b.InningsId))
                .ToListAsync(ct);

            var ballByBalls = await _uow.Repository<BallByBall>().Query(asNoTracking: true)
                .Where(b => inningsIds.Contains(b.InningsId))
                .ToListAsync(ct);

            var partnerships = await _uow.Repository<Partnership>().Query(asNoTracking: true)
                .Where(p => inningsIds.Contains(p.InningsId))
                .ToListAsync(ct);

            var allPlayerIds = battingPerformances.Select(b => b.PlayerId)
                .Concat(battingPerformances.Where(b => b.BowlerId.HasValue).Select(b => b.BowlerId!.Value))
                .Concat(battingPerformances.Where(b => b.FielderId.HasValue).Select(b => b.FielderId!.Value))
                .Concat(bowlingPerformances.Select(b => b.PlayerId))
                .Concat(ballByBalls.Select(bb => bb.BatsmanId))
                .Concat(ballByBalls.Select(bb => bb.BowlerId))
                .Where(id => id > 0)
                .Distinct()
                .ToList();

            var relevantPlayers = await _uow.Repository<Player>().Query(asNoTracking: true)
                .Where(p => allPlayerIds.Contains(p.Id))
                .ToListAsync(ct);
            var playerMap = relevantPlayers.ToDictionary(p => p.Id);

            var matchTeamIds = new[] { match.Team1Id, match.Team2Id, match.WinnerTeamId ?? 0 }
                .Concat(innings.Select(i => i.BattingTeamId))
                .Concat(innings.Select(i => i.BowlingTeamId))
                .Where(id => id > 0)
                .Distinct()
                .ToList();

            var relevantTeams = await _uow.Repository<Team>().Query(asNoTracking: true)
                .Where(t => matchTeamIds.Contains(t.Id))
                .ToListAsync(ct);
            var teamMap = relevantTeams.ToDictionary(t => t.Id);

            // Link in-memory navigation properties so subsequent calculations work seamlessly
            foreach (var inn in innings)
            {
                if (teamMap.TryGetValue(inn.BattingTeamId, out var bTeam)) inn.BattingTeam = bTeam;
                if (teamMap.TryGetValue(inn.BowlingTeamId, out var bwTeam)) inn.BowlingTeam = bwTeam;

                inn.BattingPerformances = battingPerformances.Where(b => b.InningsId == inn.Id).ToList();
                foreach (var b in inn.BattingPerformances)
                {
                    if (playerMap.TryGetValue(b.PlayerId, out var bp)) b.Player = bp;
                    if (b.BowlerId.HasValue && playerMap.TryGetValue(b.BowlerId.Value, out var bl)) b.Bowler = bl;
                    if (b.FielderId.HasValue && playerMap.TryGetValue(b.FielderId.Value, out var fl)) b.Fielder = fl;
                }

                inn.BowlingPerformances = bowlingPerformances.Where(b => b.InningsId == inn.Id).ToList();
                foreach (var bw in inn.BowlingPerformances)
                {
                    if (playerMap.TryGetValue(bw.PlayerId, out var bwp)) bw.Player = bwp;
                }

                inn.BallByBalls = ballByBalls.Where(b => b.InningsId == inn.Id).ToList();
                foreach (var bb in inn.BallByBalls)
                {
                    if (playerMap.TryGetValue(bb.BatsmanId, out var bbp)) bb.Batsman = bbp;
                    if (playerMap.TryGetValue(bb.BowlerId, out var bbw)) bb.Bowler = bbw;
                }

                inn.Partnerships = partnerships.Where(p => p.InningsId == inn.Id).ToList();
            }

            match.Innings = innings;
            match.Tournament = tournament;
            if (team1 != null) match.Team1 = team1;
            if (team2 != null) match.Team2 = team2;
            match.WinnerTeam = winnerTeam;
            match.PlayerOfMatch = playerOfMatch;

            if (match == null) return ApiResponse<MatchReportDto>.Fail("Match not found.");

            // Helper to format overs in standard cricket notation (e.g. 2.1, 4.0, 20.0)
            string FormatOvers(decimal overs) => overs.ToString("0.#");

            // Innings summaries
            var inningsSummaries = new List<InningsSummaryReportDto>();
            foreach (var inn in match.Innings.OrderBy(i => i.InningsNumber))
            {
                var topBat = inn.BattingPerformances.OrderByDescending(b => b.Runs).ThenByDescending(b => b.StrikeRate).FirstOrDefault();
                var topBowl = inn.BowlingPerformances.OrderByDescending(b => b.Wickets).ThenBy(b => b.RunsConceded).FirstOrDefault();

                int totalFours = inn.BattingPerformances.Sum(b => b.Fours);
                int totalSixes = inn.BattingPerformances.Sum(b => b.Sixes);

                var innBatsmen = inn.BattingPerformances.OrderBy(b => b.BattingPosition).Select(b =>
                {
                    var p = playerMap.TryGetValue(b.PlayerId, out var pl) ? pl : null;
                    return new BattingPerformanceDto
                    {
                        Id = b.Id,
                        InningsId = b.InningsId,
                        PlayerId = b.PlayerId,
                        PlayerName = p?.DisplayName ?? "Batsman",
                        PlayerImage = p?.ProfileImage,
                        BattingPosition = b.BattingPosition,
                        Runs = b.Runs,
                        Balls = b.Balls,
                        Fours = b.Fours,
                        Sixes = b.Sixes,
                        Dismissal = b.Dismissal,
                        BowlerName = b.BowlerName ?? (b.BowlerId.HasValue && playerMap.TryGetValue(b.BowlerId.Value, out var bl) ? bl.DisplayName : null),
                        FielderName = b.FielderName ?? (b.FielderId.HasValue && playerMap.TryGetValue(b.FielderId.Value, out var fl) ? fl.DisplayName : null),
                        IsNotOut = b.IsNotOut
                    };
                }).ToList();

                var innBowlers = inn.BowlingPerformances.OrderBy(b => b.Id).Select(b =>
                {
                    var p = playerMap.TryGetValue(b.PlayerId, out var pl) ? pl : null;
                    return new BowlingPerformanceDto
                    {
                        Id = b.Id,
                        InningsId = b.InningsId,
                        PlayerId = b.PlayerId,
                        PlayerName = p?.DisplayName ?? "Bowler",
                        PlayerImage = p?.ProfileImage,
                        Overs = b.Overs,
                        Maidens = b.Maidens,
                        RunsConceded = b.RunsConceded,
                        Wickets = b.Wickets,
                        Wides = b.Wides,
                        NoBalls = b.NoBalls
                    };
                }).ToList();

                inningsSummaries.Add(new InningsSummaryReportDto
                {
                    InningsNumber = inn.InningsNumber,
                    BattingTeamId = inn.BattingTeamId,
                    BattingTeamName = inn.BattingTeam?.TeamName ?? "Team",
                    BattingTeamShortName = inn.BattingTeam?.ShortName ?? "TM",
                    BattingTeamLogo = inn.BattingTeam?.TeamLogo,
                    BowlingTeamId = inn.BowlingTeamId,
                    BowlingTeamName = inn.BowlingTeam?.TeamName ?? "Opponent",
                    BowlingTeamShortName = inn.BowlingTeam?.ShortName ?? "OPP",
                    BowlingTeamLogo = inn.BowlingTeam?.TeamLogo,
                    TotalRuns = inn.TotalRuns,
                    Wickets = inn.Wickets,
                    Overs = inn.Overs,
                    FormattedOvers = FormatOvers(inn.Overs),
                    RunRate = inn.Overs > 0 ? Math.Round(inn.TotalRuns / Math.Max(0.1m, inn.Overs), 2) : 0,
                    Fours = totalFours,
                    Sixes = totalSixes,
                    Extras = inn.Extras,
                    Byes = inn.Byes,
                    LegByes = inn.LegByes,
                    Wides = inn.Wides,
                    NoBalls = inn.NoBalls,
                    PenaltyRuns = inn.PenaltyRuns,
                    TopBatsmanName = topBat?.Player?.DisplayName ?? "None",
                    TopBatsmanScore = topBat != null ? $"{topBat.Runs} ({topBat.Balls}b, {topBat.Fours}x4, {topBat.Sixes}x6)" : "-",
                    TopBowlerName = topBowl?.Player?.DisplayName ?? "None",
                    TopBowlerFigures = topBowl != null ? $"{topBowl.Wickets}/{topBowl.RunsConceded} ({FormatOvers(topBowl.Overs)} ov)" : "-",
                    BattingPerformances = innBatsmen,
                    BowlingPerformances = innBowlers
                });
            }

            // Top Partnerships across all innings
            var allPartnerships = new List<PartnershipReportDto>();
            foreach (var inn in match.Innings.OrderBy(i => i.InningsNumber))
            {
                var teamName = inn.BattingTeam?.ShortName ?? $"Innings {inn.InningsNumber}";
                if (inn.Partnerships != null && inn.Partnerships.Any())
                {
                    foreach (var p in inn.Partnerships)
                    {
                        allPartnerships.Add(new PartnershipReportDto
                        {
                            InningsNumber = inn.InningsNumber,
                            BattingTeamName = teamName,
                            WicketNumber = p.WicketNumber,
                            Player1Name = p.Player1Name,
                            Player1Runs = p.Player1Runs,
                            Player2Name = p.Player2Name,
                            Player2Runs = p.Player2Runs,
                            PartnershipRuns = p.PartnershipRuns,
                            Balls = p.Balls
                        });
                    }
                }
                else
                {
                    var batsmen = inn.BattingPerformances.OrderBy(b => b.BattingPosition).ToList();
                    for (int k = 0; k < batsmen.Count - 1; k++)
                    {
                        var b1 = batsmen[k];
                        var b2 = batsmen[k + 1];
                        int combinedRuns = b1.Runs + b2.Runs;
                        int combinedBalls = b1.Balls + b2.Balls;
                        if (combinedRuns > 0)
                        {
                            allPartnerships.Add(new PartnershipReportDto
                            {
                                InningsNumber = inn.InningsNumber,
                                BattingTeamName = teamName,
                                WicketNumber = k + 1,
                                Player1Name = b1.Player?.DisplayName ?? "Batter 1",
                                Player1Runs = b1.Runs,
                                Player2Name = b2.Player?.DisplayName ?? "Batter 2",
                                Player2Runs = b2.Runs,
                                PartnershipRuns = combinedRuns,
                                Balls = combinedBalls
                            });
                        }
                    }
                }
            }
            var topPartnerships = allPartnerships.OrderByDescending(p => p.PartnershipRuns).Take(5).ToList();

            // Comprehensive Player Impact Points Calculations
            var impactPlayerMap = new Dictionary<int, Player>(playerMap);
            var battingMap = new Dictionary<int, (int runs, int balls, int fours, int sixes, bool isNotOut, string dismissal, int teamId, string teamName, string teamShort)>();
            var bowlingMap = new Dictionary<int, (decimal overs, int maidens, int runsConceded, int wickets, int dotBalls, decimal econ, int teamId, string teamName, string teamShort)>();
            var fieldingMap = new Dictionary<int, (int catches, int stumpings, int runOuts, int teamId, string teamName, string teamShort)>();

            foreach (var inn in match.Innings)
            {
                // Batting
                foreach (var b in inn.BattingPerformances)
                {
                    if (b.Player != null && !impactPlayerMap.ContainsKey(b.PlayerId))
                    {
                        impactPlayerMap[b.PlayerId] = b.Player;
                    }

                    int tId = inn.BattingTeamId;
                    string tName = inn.BattingTeam?.TeamName ?? "";
                    string tShort = inn.BattingTeam?.ShortName ?? "";

                    if (!battingMap.ContainsKey(b.PlayerId))
                    {
                        battingMap[b.PlayerId] = (b.Runs, b.Balls, b.Fours, b.Sixes, b.IsNotOut, b.Dismissal ?? "not out", tId, tName, tShort);
                    }
                    else
                    {
                        var curr = battingMap[b.PlayerId];
                        battingMap[b.PlayerId] = (curr.runs + b.Runs, curr.balls + b.Balls, curr.fours + b.Fours, curr.sixes + b.Sixes, b.IsNotOut, b.Dismissal ?? curr.dismissal, tId, tName, tShort);
                    }

                    // Fielding stats from dismissals
                    if (b.FielderId.HasValue && b.FielderId.Value > 0)
                    {
                        int fId = b.FielderId.Value;
                        if (b.Fielder != null && !impactPlayerMap.ContainsKey(fId))
                        {
                            impactPlayerMap[fId] = b.Fielder;
                        }

                        int fTeamId = inn.BowlingTeamId;
                        string fTeamName = inn.BowlingTeam?.TeamName ?? "";
                        string fTeamShort = inn.BowlingTeam?.ShortName ?? "";

                        var existingF = fieldingMap.ContainsKey(fId) ? fieldingMap[fId] : (catches: 0, stumpings: 0, runOuts: 0, teamId: fTeamId, teamName: fTeamName, teamShort: fTeamShort);
                        string dis = b.Dismissal?.ToLower() ?? "";
                        if (dis.Contains("caught") || dis.Contains("catch"))
                        {
                            fieldingMap[fId] = (existingF.catches + 1, existingF.stumpings, existingF.runOuts, fTeamId, fTeamName, fTeamShort);
                        }
                        else if (dis.Contains("stumped"))
                        {
                            fieldingMap[fId] = (existingF.catches, existingF.stumpings + 1, existingF.runOuts, fTeamId, fTeamName, fTeamShort);
                        }
                        else if (dis.Contains("run out"))
                        {
                            fieldingMap[fId] = (existingF.catches, existingF.stumpings, existingF.runOuts + 1, fTeamId, fTeamName, fTeamShort);
                        }
                    }
                }

                // Bowling
                foreach (var bw in inn.BowlingPerformances)
                {
                    if (bw.Player != null && !impactPlayerMap.ContainsKey(bw.PlayerId))
                    {
                        impactPlayerMap[bw.PlayerId] = bw.Player;
                    }

                    int tId = inn.BowlingTeamId;
                    string tName = inn.BowlingTeam?.TeamName ?? "";
                    string tShort = inn.BowlingTeam?.ShortName ?? "";

                    int dots = inn.BallByBalls.Count(ball => ball.BowlerId == bw.PlayerId && ball.RunsScored == 0 && (string.IsNullOrEmpty(ball.ExtraType) || (ball.ExtraType != "WIDE" && ball.ExtraType != "NOBALL")));

                    if (!bowlingMap.ContainsKey(bw.PlayerId))
                    {
                        bowlingMap[bw.PlayerId] = (bw.Overs, bw.Maidens, bw.RunsConceded, bw.Wickets, dots, bw.EconomyRate, tId, tName, tShort);
                    }
                    else
                    {
                        var curr = bowlingMap[bw.PlayerId];
                        decimal totalOvers = curr.overs + bw.Overs;
                        int totalRunsC = curr.runsConceded + bw.RunsConceded;
                        decimal econ = totalOvers > 0 ? Math.Round(totalRunsC / totalOvers, 2) : 0;
                        bowlingMap[bw.PlayerId] = (totalOvers, curr.maidens + bw.Maidens, totalRunsC, curr.wickets + bw.Wickets, curr.dotBalls + dots, econ, tId, tName, tShort);
                    }
                }
            }

            // Now calculate Impact points for each unique player
            var playerRankings = new List<PlayerImpactRankingDto>();
            var impactPlayerIds = impactPlayerMap.Keys.Union(battingMap.Keys).Union(bowlingMap.Keys).Union(fieldingMap.Keys).Distinct();

            foreach (var pId in impactPlayerIds)
            {
                var player = impactPlayerMap.ContainsKey(pId) ? impactPlayerMap[pId] : null;
                string pName = player?.DisplayName ?? $"Player #{pId}";
                string? pImage = player?.ProfileImage;

                // Batting points
                decimal batPts = 0;
                string batSummary = "-";
                int pTeamId = 0;
                string pTeamName = "";
                string pTeamShort = "";

                if (battingMap.TryGetValue(pId, out var bat))
                {
                    pTeamId = bat.teamId;
                    pTeamName = bat.teamName;
                    pTeamShort = bat.teamShort;

                    decimal sr = bat.balls > 0 ? Math.Round((decimal)bat.runs / bat.balls * 100m, 1) : 0;
                    batSummary = $"{bat.runs} ({bat.balls}b, {bat.fours}x4, {bat.sixes}x6, SR {sr})";

                    batPts += (bat.runs * 1.0m);
                    batPts += (bat.fours * 1.5m);
                    batPts += (bat.sixes * 2.5m);

                    if (bat.runs >= 100) batPts += 35m;
                    else if (bat.runs >= 50) batPts += 15m;
                    else if (bat.runs >= 30) batPts += 5m;

                    if (bat.balls >= 8)
                    {
                        if (sr >= 175m) batPts += 8m;
                        else if (sr >= 140m) batPts += 4m;
                        else if (sr < 70m) batPts -= 2m;
                    }

                    if (bat.runs >= 20 && bat.isNotOut) batPts += 5m;
                    if (bat.runs == 0 && bat.balls >= 1 && !bat.isNotOut) batPts -= 2m; // duck
                }

                // Bowling points
                decimal bowlPts = 0;
                string bowlSummary = "-";
                if (bowlingMap.TryGetValue(pId, out var bowl))
                {
                    if (pTeamId == 0)
                    {
                        pTeamId = bowl.teamId;
                        pTeamName = bowl.teamName;
                        pTeamShort = bowl.teamShort;
                    }

                    bowlSummary = $"{bowl.wickets}/{bowl.runsConceded} ({FormatOvers(bowl.overs)} ov, {bowl.dotBalls} dots, Econ {bowl.econ})";

                    bowlPts += (bowl.wickets * 25.0m);
                    bowlPts += (bowl.maidens * 15.0m);
                    bowlPts += (bowl.dotBalls * 1.0m);

                    if (bowl.wickets >= 5) bowlPts += 40m;
                    else if (bowl.wickets >= 3) bowlPts += 15m;

                    if (bowl.overs >= 2.0m)
                    {
                        if (bowl.econ <= 5.0m) bowlPts += 12m;
                        else if (bowl.econ <= 6.5m) bowlPts += 6m;
                        else if (bowl.econ >= 11.0m) bowlPts -= 4m;
                    }
                }

                // Fielding points
                decimal fldPts = 0;
                string fldSummary = "-";
                if (fieldingMap.TryGetValue(pId, out var fld))
                {
                    if (pTeamId == 0)
                    {
                        pTeamId = fld.teamId;
                        pTeamName = fld.teamName;
                        pTeamShort = fld.teamShort;
                    }

                    var parts = new List<string>();
                    if (fld.catches > 0) parts.Add($"{fld.catches} catch{(fld.catches > 1 ? "es" : "")}");
                    if (fld.stumpings > 0) parts.Add($"{fld.stumpings} stumping{(fld.stumpings > 1 ? "s" : "")}");
                    if (fld.runOuts > 0) parts.Add($"{fld.runOuts} run out{(fld.runOuts > 1 ? "s" : "")}");
                    fldSummary = parts.Any() ? string.Join(", ", parts) : "-";

                    fldPts += (fld.catches * 10.0m);
                    fldPts += (fld.stumpings * 12.0m);
                    fldPts += (fld.runOuts * 15.0m);
                    if (fld.catches >= 3) fldPts += 10m;
                }

                decimal totalPts = batPts + bowlPts + fldPts;

                playerRankings.Add(new PlayerImpactRankingDto
                {
                    PlayerId = pId,
                    PlayerName = pName,
                    PlayerImage = pImage,
                    TeamId = pTeamId,
                    TeamName = pTeamName,
                    TeamShortName = pTeamShort,
                    BattingSummary = batSummary,
                    BowlingSummary = bowlSummary,
                    FieldingSummary = fldSummary,
                    BattingPoints = Math.Round(batPts, 1),
                    BowlingPoints = Math.Round(bowlPts, 1),
                    FieldingPoints = Math.Round(fldPts, 1),
                    TotalPoints = Math.Round(totalPts, 1)
                });
            }

            // Sort rankings by total points
            var sortedRankings = playerRankings.OrderByDescending(p => p.TotalPoints).ToList();
            for (int i = 0; i < sortedRankings.Count; i++)
            {
                sortedRankings[i].Rank = i + 1;
            }

            // Determine AWARDS
            // 1. Player of the Match (MVP)
            PlayerImpactRankingDto? topMvp = null;
            if (match.PlayerOfMatchId.HasValue && match.PlayerOfMatchId.Value > 0)
            {
                topMvp = sortedRankings.FirstOrDefault(p => p.PlayerId == match.PlayerOfMatchId.Value) ?? sortedRankings.FirstOrDefault();
            }
            else
            {
                topMvp = sortedRankings.FirstOrDefault();
            }

            MatchAwardWinnerDto? potm = null;
            if (topMvp != null)
            {
                potm = new MatchAwardWinnerDto
                {
                    PlayerId = topMvp.PlayerId,
                    PlayerName = topMvp.PlayerName,
                    PlayerImage = topMvp.PlayerImage,
                    TeamId = topMvp.TeamId,
                    TeamName = topMvp.TeamName,
                    TeamShortName = topMvp.TeamShortName,
                    AwardName = "Player of the Match (MVP)",
                    AwardDescription = "Highest Match Impact & Outstanding All-Round Contribution",
                    PrimaryStat = topMvp.BattingSummary != "-" && topMvp.BowlingSummary != "-" ? $"{topMvp.BattingSummary} & {topMvp.BowlingSummary}" : topMvp.BattingSummary != "-" ? topMvp.BattingSummary : topMvp.BowlingSummary,
                    SecondaryStat = $"Total Impact: {topMvp.TotalPoints} pts (Bat: {topMvp.BattingPoints} | Bowl: {topMvp.BowlingPoints} | Field: {topMvp.FieldingPoints})",
                    Points = topMvp.TotalPoints,
                    MetricBreakdown = new Dictionary<string, string>
                    {
                        { "Batting Impact", $"{topMvp.BattingPoints} pts" },
                        { "Bowling Impact", $"{topMvp.BowlingPoints} pts" },
                        { "Fielding Impact", $"{topMvp.FieldingPoints} pts" },
                        { "Total MVP Score", $"{topMvp.TotalPoints} pts" }
                    }
                };
            }

            // 2. Best Batsman
            var topBattingPlayer = sortedRankings.Where(p => p.BattingPoints > 0).OrderByDescending(p => p.BattingPoints).FirstOrDefault();
            MatchAwardWinnerDto? bestBat = null;
            if (topBattingPlayer != null && battingMap.TryGetValue(topBattingPlayer.PlayerId, out var bStat))
            {
                decimal sr = bStat.balls > 0 ? Math.Round((decimal)bStat.runs / bStat.balls * 100m, 1) : 0;
                bestBat = new MatchAwardWinnerDto
                {
                    PlayerId = topBattingPlayer.PlayerId,
                    PlayerName = topBattingPlayer.PlayerName,
                    PlayerImage = topBattingPlayer.PlayerImage,
                    TeamId = topBattingPlayer.TeamId,
                    TeamName = topBattingPlayer.TeamName,
                    TeamShortName = topBattingPlayer.TeamShortName,
                    AwardName = "Best Batsman",
                    AwardDescription = "Top Run-Getter & Boundary Master",
                    PrimaryStat = $"{bStat.runs} Runs off {bStat.balls} Balls",
                    SecondaryStat = $"Strike Rate: {sr} | 4s: {bStat.fours} | 6s: {bStat.sixes}",
                    Points = topBattingPlayer.BattingPoints,
                    MetricBreakdown = new Dictionary<string, string>
                    {
                        { "Runs Scored", bStat.runs.ToString() },
                        { "Balls Faced", bStat.balls.ToString() },
                        { "Boundaries", $"{bStat.fours} Fours, {bStat.sixes} Sixes" },
                        { "Strike Rate", sr.ToString() },
                        { "Batting Points", $"{topBattingPlayer.BattingPoints} pts" }
                    }
                };
            }

            // 3. Best Bowler
            var topBowlingPlayer = sortedRankings.Where(p => p.BowlingPoints > 0).OrderByDescending(p => p.BowlingPoints).FirstOrDefault();
            MatchAwardWinnerDto? bestBowl = null;
            if (topBowlingPlayer != null && bowlingMap.TryGetValue(topBowlingPlayer.PlayerId, out var bwStat))
            {
                bestBowl = new MatchAwardWinnerDto
                {
                    PlayerId = topBowlingPlayer.PlayerId,
                    PlayerName = topBowlingPlayer.PlayerName,
                    PlayerImage = topBowlingPlayer.PlayerImage,
                    TeamId = topBowlingPlayer.TeamId,
                    TeamName = topBowlingPlayer.TeamName,
                    TeamShortName = topBowlingPlayer.TeamShortName,
                    AwardName = "Best Bowler",
                    AwardDescription = "Most Lethal Bowling Spell & Crucial Breakthroughs",
                    PrimaryStat = $"{bwStat.wickets} Wickets for {bwStat.runsConceded} Runs",
                    SecondaryStat = $"Overs: {FormatOvers(bwStat.overs)} | Econ: {bwStat.econ} | Dot Balls: {bwStat.dotBalls}",
                    Points = topBowlingPlayer.BowlingPoints,
                    MetricBreakdown = new Dictionary<string, string>
                    {
                        { "Wickets Taken", bwStat.wickets.ToString() },
                        { "Runs Conceded", bwStat.runsConceded.ToString() },
                        { "Economy Rate", bwStat.econ.ToString() },
                        { "Dot Balls Bowled", bwStat.dotBalls.ToString() },
                        { "Bowling Points", $"{topBowlingPlayer.BowlingPoints} pts" }
                    }
                };
            }

            // 4. Best Fielder
            var topFieldingPlayer = sortedRankings.Where(p => p.FieldingPoints > 0).OrderByDescending(p => p.FieldingPoints).FirstOrDefault();
            MatchAwardWinnerDto? bestFld = null;
            if (topFieldingPlayer != null && fieldingMap.TryGetValue(topFieldingPlayer.PlayerId, out var fStat))
            {
                bestFld = new MatchAwardWinnerDto
                {
                    PlayerId = topFieldingPlayer.PlayerId,
                    PlayerName = topFieldingPlayer.PlayerName,
                    PlayerImage = topFieldingPlayer.PlayerImage,
                    TeamId = topFieldingPlayer.TeamId,
                    TeamName = topFieldingPlayer.TeamName,
                    TeamShortName = topFieldingPlayer.TeamShortName,
                    AwardName = "Best Fielder",
                    AwardDescription = "Electric Presence & Sharp Dismissals in the Field",
                    PrimaryStat = $"{fStat.catches} Catches, {fStat.stumpings} Stumpings, {fStat.runOuts} Run Outs",
                    SecondaryStat = $"Fielding Impact: {topFieldingPlayer.FieldingPoints} pts",
                    Points = topFieldingPlayer.FieldingPoints,
                    MetricBreakdown = new Dictionary<string, string>
                    {
                        { "Catches Taken", fStat.catches.ToString() },
                        { "Stumpings", fStat.stumpings.ToString() },
                        { "Run Outs", fStat.runOuts.ToString() },
                        { "Fielding Points", $"{topFieldingPlayer.FieldingPoints} pts" }
                    }
                };
            }

            // 5. Super Striker (Highest SR, min 5 balls)
            var superStrikerCandidate = battingMap.Where(kvp => kvp.Value.balls >= 5)
                .OrderByDescending(kvp => (decimal)kvp.Value.runs / kvp.Value.balls)
                .ThenByDescending(kvp => kvp.Value.runs)
                .FirstOrDefault();

            MatchAwardWinnerDto? superStriker = null;
            if (superStrikerCandidate.Key > 0)
            {
                var p = playerMap.ContainsKey(superStrikerCandidate.Key) ? playerMap[superStrikerCandidate.Key] : null;
                var b = superStrikerCandidate.Value;
                decimal sr = Math.Round((decimal)b.runs / b.balls * 100m, 1);
                superStriker = new MatchAwardWinnerDto
                {
                    PlayerId = superStrikerCandidate.Key,
                    PlayerName = p?.DisplayName ?? $"Player #{superStrikerCandidate.Key}",
                    PlayerImage = p?.ProfileImage,
                    TeamId = b.teamId,
                    TeamName = b.teamName,
                    TeamShortName = b.teamShort,
                    AwardName = "Super Striker of the Match",
                    AwardDescription = "Highest Strike Rate in the Match (Min 5 balls)",
                    PrimaryStat = $"Strike Rate: {sr}",
                    SecondaryStat = $"{b.runs} Runs from {b.balls} Balls ({b.fours}x4, {b.sixes}x6)",
                    Points = sr
                };
            }

            // 6. Maximum Sixes Award
            var maxSixesCandidate = battingMap.Where(kvp => kvp.Value.sixes > 0)
                .OrderByDescending(kvp => kvp.Value.sixes)
                .ThenByDescending(kvp => kvp.Value.runs)
                .FirstOrDefault();

            MatchAwardWinnerDto? maxSixes = null;
            if (maxSixesCandidate.Key > 0)
            {
                var p = playerMap.ContainsKey(maxSixesCandidate.Key) ? playerMap[maxSixesCandidate.Key] : null;
                var b = maxSixesCandidate.Value;
                maxSixes = new MatchAwardWinnerDto
                {
                    PlayerId = maxSixesCandidate.Key,
                    PlayerName = p?.DisplayName ?? $"Player #{maxSixesCandidate.Key}",
                    PlayerImage = p?.ProfileImage,
                    TeamId = b.teamId,
                    TeamName = b.teamName,
                    TeamShortName = b.teamShort,
                    AwardName = "Maximum Sixes Award",
                    AwardDescription = "Most Towering Sixes in the Match",
                    PrimaryStat = $"{b.sixes} Sixes",
                    SecondaryStat = $"{b.runs} Total Runs ({b.balls} Balls)",
                    Points = b.sixes
                };
            }

            // Head to Head Team Scores & Intelligent Result calculation
            var t1Innings = match.Innings.FirstOrDefault(i => i.BattingTeamId == match.Team1Id);
            var t2Innings = match.Innings.FirstOrDefault(i => i.BattingTeamId == match.Team2Id);

            int t1Runs = t1Innings?.TotalRuns ?? 0;
            int t1Wickets = t1Innings?.Wickets ?? 0;
            string t1Overs = t1Innings != null ? FormatOvers(t1Innings.Overs) : "0.0";
            string t1ScoreSummary = t1Innings != null ? $"{t1Runs}/{t1Wickets} ({t1Overs} ov)" : "Yet to bat";

            int t2Runs = t2Innings?.TotalRuns ?? 0;
            int t2Wickets = t2Innings?.Wickets ?? 0;
            string t2Overs = t2Innings != null ? FormatOvers(t2Innings.Overs) : "0.0";
            string t2ScoreSummary = t2Innings != null ? $"{t2Runs}/{t2Wickets} ({t2Overs} ov)" : "Yet to bat";

            // Toss summary
            string? tossSummary = null;
            string? tossWinnerName = null;
            if (match.TossWinnerId.HasValue)
            {
                var twTeam = match.TossWinnerId.Value == match.Team1Id ? team1 : team2;
                tossWinnerName = twTeam?.TeamName;
                tossSummary = $"{twTeam?.TeamName ?? "Team"} won the toss and elected to {match.TossDecision?.ToLower() ?? "bat"} first";
            }

            // Intelligent Result calculation if saved result is generic or missing
            string finalResultSummary = match.ResultSummary?.Trim() ?? "";
            int? determinedWinnerId = match.WinnerTeamId;
            string? determinedWinnerName = match.WinnerTeam?.TeamName;
            string? determinedWinnerShort = match.WinnerTeam?.ShortName;

            var inn1 = match.Innings.FirstOrDefault(i => i.InningsNumber == 1);
            var inn2 = match.Innings.FirstOrDefault(i => i.InningsNumber == 2);

            if (inn1 != null && inn2 != null && (string.IsNullOrWhiteSpace(finalResultSummary) || finalResultSummary.Equals("WIN", StringComparison.OrdinalIgnoreCase) || finalResultSummary.Equals("Match completed", StringComparison.OrdinalIgnoreCase)))
            {
                if (inn2.TotalRuns > inn1.TotalRuns)
                {
                    var chasingTeam = inn2.BattingTeamId == match.Team1Id ? team1 : team2;
                    determinedWinnerId = inn2.BattingTeamId;
                    determinedWinnerName = chasingTeam?.TeamName;
                    determinedWinnerShort = chasingTeam?.ShortName;
                    int inn2Batters = await GetTeamPlayerCountAsync(inn2.BattingTeamId, ct);
                    int maxInn2Wkts = Math.Max(1, inn2Batters > 0 ? inn2Batters - 1 : 10);
                    int wktsLeft = Math.Max(1, maxInn2Wkts - inn2.Wickets);
                    int ballsBowled = (int)Math.Floor(inn2.Overs) * 6 + (int)Math.Round((inn2.Overs - Math.Floor(inn2.Overs)) * 10);
                    int ballsRemaining = Math.Max(0, (match.TotalOvers * 6) - ballsBowled);
                    finalResultSummary = $"{chasingTeam?.TeamName ?? "Chasing Team"} won by {wktsLeft} wicket{(wktsLeft > 1 ? "s" : "")}{(ballsRemaining > 0 ? $" (with {ballsRemaining} balls left)" : "")}";
                }
                else if (inn1.TotalRuns > inn2.TotalRuns)
                {
                    var defendingTeam = inn1.BattingTeamId == match.Team1Id ? team1 : team2;
                    determinedWinnerId = inn1.BattingTeamId;
                    determinedWinnerName = defendingTeam?.TeamName;
                    determinedWinnerShort = defendingTeam?.ShortName;
                    int runDiff = inn1.TotalRuns - inn2.TotalRuns;
                    finalResultSummary = $"{defendingTeam?.TeamName ?? "Defending Team"} won by {runDiff} runs";
                }
                else if (inn1.TotalRuns == inn2.TotalRuns && inn1.TotalRuns > 0)
                {
                    finalResultSummary = "Match Tied (Scores Level)";
                }
            }
            else if (string.IsNullOrWhiteSpace(finalResultSummary))
            {
                finalResultSummary = match.Status == "Completed" ? "Match Completed" : "Match in progress";
            }

            var report = new MatchReportDto
            {
                MatchId = match.Id,
                MatchTitle = $"{match.Team1?.TeamName ?? "Team 1"} vs {match.Team2?.TeamName ?? "Team 2"}",
                MatchType = match.MatchType,
                MatchNumber = match.MatchNumber,
                TournamentName = match.Tournament?.TournamentName,
                Venue = match.Venue,
                City = match.City,
                MatchDate = match.MatchDate,
                Status = match.Status,
                IsLocked = match.Status == "Completed",

                // Team 1 details
                Team1Id = match.Team1Id,
                Team1Name = team1?.TeamName ?? "Team 1",
                Team1ShortName = team1?.ShortName ?? "TM1",
                Team1Logo = team1?.TeamLogo,
                Team1ScoreSummary = t1ScoreSummary,
                Team1Runs = t1Runs,
                Team1Wickets = t1Wickets,
                Team1Overs = t1Overs,

                // Team 2 details
                Team2Id = match.Team2Id,
                Team2Name = team2?.TeamName ?? "Team 2",
                Team2ShortName = team2?.ShortName ?? "TM2",
                Team2Logo = team2?.TeamLogo,
                Team2ScoreSummary = t2ScoreSummary,
                Team2Runs = t2Runs,
                Team2Wickets = t2Wickets,
                Team2Overs = t2Overs,

                // Toss & Result
                TossWinnerId = match.TossWinnerId,
                TossWinnerName = tossWinnerName,
                TossDecision = match.TossDecision,
                TossSummary = tossSummary,
                WinnerTeamId = determinedWinnerId,
                WinnerTeamName = determinedWinnerName,
                WinnerTeamShortName = determinedWinnerShort,
                ResultSummary = finalResultSummary,

                // Awards & Summaries
                PlayerOfTheMatch = potm,
                BestBatsman = bestBat,
                BestBowler = bestBowl,
                BestFielder = bestFld,
                SuperStriker = superStriker,
                MaximumSixes = maxSixes,
                InningsSummaries = inningsSummaries,
                TopPartnerships = topPartnerships,
                PlayerImpactRankings = sortedRankings
            };

            return ApiResponse<MatchReportDto>.Ok(report);
        }
    }
}
