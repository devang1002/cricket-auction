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
    public class TournamentService : ITournamentService
    {
        private readonly IUnitOfWork _uow;
        private readonly IAuditLogService _auditLog;
        private readonly IMemoryCache? _cache;

        public TournamentService(IUnitOfWork uow, IAuditLogService auditLog, IMemoryCache? cache = null)
        {
            _uow = uow;
            _auditLog = auditLog;
            _cache = cache;
        }

        public async Task<ApiResponse<PagedResponse<TournamentDto>>> GetTournamentsAsync(PaginationParams pagination, string? type, CancellationToken ct = default)
        {
            string cacheKey = $"heroes_tournaments_{pagination.PageNumber}_{pagination.PageSize}_{pagination.Search}_{type}";
            if (_cache != null && _cache.TryGetValue(cacheKey, out ApiResponse<PagedResponse<TournamentDto>>? cachedRes) && cachedRes != null)
            {
                return cachedRes;
            }

            var query = _uow.Repository<Tournament>().Query(asNoTracking: true)
                .Where(t => t.IsActive);

            if (!string.IsNullOrWhiteSpace(pagination.Search))
            {
                var s = pagination.Search.Trim().ToLower();
                query = query.Where(t => t.TournamentName.ToLower().Contains(s) || t.ShortName.ToLower().Contains(s));
            }

            if (!string.IsNullOrWhiteSpace(type) && type != "ALL")
            {
                query = query.Where(t => t.TournamentType == type);
            }

            var pageNumber = pagination.PageNumber <= 0 ? 1 : pagination.PageNumber;
            var pageSize = pagination.PageSize <= 0 ? 20 : pagination.PageSize;

            var tournaments = await query
                .OrderByDescending(t => t.StartDate)
                .Skip((pageNumber - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync(ct);

            int totalCount;
            if (pageNumber == 1 && tournaments.Count < pageSize)
            {
                totalCount = tournaments.Count;
            }
            else
            {
                totalCount = await query.CountAsync(ct);
            }

            var tourneyIds = tournaments.Select(t => t.Id).ToList();

            // Fast batch lookups for Country and Counts
            var countryIds = tournaments.Where(t => t.CountryId.HasValue).Select(t => t.CountryId!.Value).Distinct().ToList();
            var countriesMap = countryIds.Count > 0
                ? (await _uow.Repository<Country>().Query(asNoTracking: true)
                    .Where(c => countryIds.Contains(c.Id))
                    .Select(c => new { c.Id, c.Name })
                    .ToListAsync(ct))
                    .ToDictionary(c => c.Id, c => c.Name)
                : new();

            var ttList = tourneyIds.Count > 0
                ? await _uow.Repository<TournamentTeam>().Query(asNoTracking: true)
                    .Where(tt => tourneyIds.Contains(tt.TournamentId))
                    .Select(tt => new { tt.TournamentId, tt.TeamId })
                    .ToListAsync(ct)
                : new();
            var ttByTourney = ttList.GroupBy(tt => tt.TournamentId).ToDictionary(g => g.Key, g => g.Select(x => x.TeamId).ToList());

            var matchesCountList = tourneyIds.Count > 0
                ? (await _uow.Repository<Match>().Query(asNoTracking: true)
                    .Where(m => m.TournamentId.HasValue && tourneyIds.Contains(m.TournamentId.Value))
                    .Select(m => m.TournamentId!.Value)
                    .ToListAsync(ct))
                    .GroupBy(id => id)
                    .ToDictionary(g => g.Key, g => g.Count())
                : new();

            var dtos = tournaments.Select(t =>
            {
                countriesMap.TryGetValue(t.CountryId ?? 0, out var cName);
                ttByTourney.TryGetValue(t.Id, out var teamIds);
                matchesCountList.TryGetValue(t.Id, out int matchCount);

                return new TournamentDto
                {
                    Id = t.Id,
                    TournamentName = t.TournamentName,
                    ShortName = t.ShortName,
                    TournamentType = t.TournamentType,
                    Format = t.Format,
                    CountryId = t.CountryId,
                    CountryName = cName,
                    StartDate = t.StartDate,
                    EndDate = t.EndDate,
                    Logo = t.Logo,
                    Description = t.Description,
                    Season = t.Season,
                    IsActive = t.IsActive,
                    TeamsCount = teamIds?.Count ?? 0,
                    MatchesCount = matchCount,
                    TeamIds = teamIds ?? new List<int>()
                };
            }).ToList();

            var response = ApiResponse<PagedResponse<TournamentDto>>.Ok(
                new PagedResponse<TournamentDto>(dtos, totalCount, pageNumber, pageSize)
            );

            _cache?.Set(cacheKey, response, TimeSpan.FromSeconds(30));
            return response;
        }

        public async Task<ApiResponse<TournamentDetailDto>> GetTournamentByIdAsync(int id, CancellationToken ct = default)
        {
            var tournament = await _uow.Repository<Tournament>().Query(asNoTracking: true)
                .Include(t => t.Country)
                .Include(t => t.TournamentTeams)
                .FirstOrDefaultAsync(t => t.Id == id, ct);

            if (tournament == null)
            {
                return ApiResponse<TournamentDetailDto>.Fail("Tournament not found.");
            }

            var teamIds = tournament.TournamentTeams.Select(tt => tt.TeamId).Distinct().ToList();
            var teamEntities = await _uow.Repository<Team>().Query(asNoTracking: true)
                .Include(t => t.Country)
                .Where(t => teamIds.Contains(t.Id))
                .ToListAsync(ct);

            var teams = teamEntities.Select(tm => new TeamDto
            {
                Id = tm.Id,
                TeamName = tm.TeamName,
                ShortName = tm.ShortName,
                TeamLogo = tm.TeamLogo,
                BannerImage = tm.BannerImage,
                TeamType = tm.TeamType,
                HomeGround = tm.HomeGround,
                CountryName = tm.Country?.Name
            }).ToList();

            var matchesEntities = await _uow.Repository<Match>().Query(asNoTracking: true)
                .Include(m => m.Innings)
                .Where(m => m.TournamentId == id)
                .OrderBy(m => m.MatchDate)
                .ToListAsync(ct);

            var matchTeamIds = matchesEntities.SelectMany(m => new[] { m.Team1Id, m.Team2Id }).Distinct().ToList();
            var matchTeams = await _uow.Repository<Team>().Query(asNoTracking: true)
                .Where(t => matchTeamIds.Contains(t.Id))
                .ToDictionaryAsync(t => t.Id, ct);

            var matches = matchesEntities.Select(m => {
                matchTeams.TryGetValue(m.Team1Id, out var t1);
                matchTeams.TryGetValue(m.Team2Id, out var t2);
                return new MatchDto
                {
                    Id = m.Id,
                    TournamentId = m.TournamentId,
                    TournamentName = tournament.TournamentName,
                    MatchType = m.MatchType,
                    MatchNumber = m.MatchNumber,
                    Team1Id = m.Team1Id,
                    Team1Name = m.Team1?.TeamName ?? t1?.TeamName ?? $"Team {m.Team1Id}",
                    Team1ShortName = m.Team1?.ShortName ?? t1?.ShortName ?? "T1",
                    Team1Logo = m.Team1?.TeamLogo ?? t1?.TeamLogo,
                    Team2Id = m.Team2Id,
                    Team2Name = m.Team2?.TeamName ?? t2?.TeamName ?? $"Team {m.Team2Id}",
                    Team2ShortName = m.Team2?.ShortName ?? t2?.ShortName ?? "T2",
                    Team2Logo = m.Team2?.TeamLogo ?? t2?.TeamLogo,
                    Venue = m.Venue,
                    MatchDate = m.MatchDate,
                    StartTime = m.StartTime,
                    Status = m.Status,
                    ResultSummary = m.ResultSummary,
                    WinnerTeamId = m.WinnerTeamId
                };
            }).ToList();

            var pointsTableRes = await GetPointsTableAsync(id, ct);
            var pointsTable = pointsTableRes.Data ?? new List<PointsTableDto>();

            var detail = new TournamentDetailDto
            {
                Id = tournament.Id,
                TournamentName = tournament.TournamentName,
                ShortName = tournament.ShortName,
                TournamentType = tournament.TournamentType,
                Format = tournament.Format,
                CountryId = tournament.CountryId,
                CountryName = tournament.Country?.Name,
                StartDate = tournament.StartDate,
                EndDate = tournament.EndDate,
                Logo = tournament.Logo,
                Description = tournament.Description,
                Season = tournament.Season,
                IsActive = tournament.IsActive,
                TeamsCount = teams.Count,
                MatchesCount = matches.Count,
                Teams = teams,
                Matches = matches,
                PointsTable = pointsTable
            };

            return ApiResponse<TournamentDetailDto>.Ok(detail);
        }

        public async Task<ApiResponse<TournamentDto>> CreateTournamentAsync(CreateTournamentDto request, int? userId = null, CancellationToken ct = default)
        {
            var tournament = new Tournament
            {
                TournamentName = request.TournamentName.Trim(),
                ShortName = request.ShortName.Trim(),
                TournamentType = request.TournamentType,
                Format = request.Format,
                CountryId = request.CountryId,
                StartDate = request.StartDate,
                EndDate = request.EndDate,
                Logo = request.Logo,
                Description = request.Description,
                Season = request.Season,
                IsActive = request.IsActive,
                CreatedAt = DateTime.UtcNow
            };

            if (request.TeamIds != null && request.TeamIds.Any())
            {
                foreach (var tid in request.TeamIds)
                {
                    tournament.TournamentTeams.Add(new TournamentTeam { TeamId = tid });
                }
            }

            await _uow.Repository<Tournament>().AddAsync(tournament, ct);
            await _uow.SaveChangesAsync(ct);

            await _auditLog.LogActionAsync(userId, "Create", "Tournament", tournament.Id.ToString(), null, $"Created tournament {tournament.TournamentName}", null, ct);

            return ApiResponse<TournamentDto>.Ok(new TournamentDto
            {
                Id = tournament.Id,
                TournamentName = tournament.TournamentName,
                ShortName = tournament.ShortName,
                TournamentType = tournament.TournamentType,
                IsActive = tournament.IsActive
            }, "Tournament created successfully");
        }

        public async Task<ApiResponse<TournamentDto>> UpdateTournamentAsync(int id, UpdateTournamentDto request, int? userId = null, CancellationToken ct = default)
        {
            var tournament = await _uow.Repository<Tournament>().Query(asNoTracking: false)
                .Include(t => t.TournamentTeams)
                .FirstOrDefaultAsync(t => t.Id == id, ct);

            if (tournament == null)
            {
                return ApiResponse<TournamentDto>.Fail("Tournament not found.");
            }

            tournament.TournamentName = request.TournamentName.Trim();
            tournament.ShortName = request.ShortName.Trim();
            tournament.TournamentType = request.TournamentType;
            tournament.Format = request.Format;
            tournament.CountryId = request.CountryId;
            tournament.StartDate = request.StartDate;
            tournament.EndDate = request.EndDate;
            tournament.Logo = request.Logo;
            tournament.Description = request.Description;
            tournament.Season = request.Season;
            tournament.IsActive = request.IsActive;
            tournament.UpdatedAt = DateTime.UtcNow;

            if (request.TeamIds != null)
            {
                tournament.TournamentTeams.Clear();
                foreach (var tid in request.TeamIds)
                {
                    tournament.TournamentTeams.Add(new TournamentTeam { TournamentId = id, TeamId = tid });
                }
            }

            await _uow.SaveChangesAsync(ct);

            await _auditLog.LogActionAsync(userId, "Update", "Tournament", tournament.Id.ToString(), null, $"Updated tournament {tournament.TournamentName}", null, ct);

            return ApiResponse<TournamentDto>.Ok(new TournamentDto
            {
                Id = tournament.Id,
                TournamentName = tournament.TournamentName,
                ShortName = tournament.ShortName,
                TournamentType = tournament.TournamentType,
                IsActive = tournament.IsActive
            }, "Tournament updated successfully");
        }

        public async Task<ApiResponse<bool>> DeleteTournamentAsync(int id, int? userId = null, CancellationToken ct = default)
        {
            var tournament = await _uow.Repository<Tournament>().Query(asNoTracking: false).FirstOrDefaultAsync(t => t.Id == id, ct);
            if (tournament == null)
            {
                return ApiResponse<bool>.Fail("Tournament not found.");
            }

            _uow.Repository<Tournament>().Remove(tournament);
            await _uow.SaveChangesAsync(ct);

            await _auditLog.LogActionAsync(userId, "Delete", "Tournament", id.ToString(), null, $"Deleted tournament {tournament.TournamentName}", null, ct);

            return ApiResponse<bool>.Ok(true, "Tournament deleted successfully.");
        }

        public async Task<ApiResponse<List<PointsTableDto>>> GetPointsTableAsync(int tournamentId, CancellationToken ct = default)
        {
            string cacheKey = $"heroes_points_table_{tournamentId}";
            if (_cache != null && _cache.TryGetValue(cacheKey, out ApiResponse<List<PointsTableDto>>? cached) && cached != null)
            {
                return cached;
            }

            var tournamentTeams = await _uow.Repository<TournamentTeam>().Query(asNoTracking: true)
                .Include(tt => tt.Team)
                .Where(tt => tt.TournamentId == tournamentId)
                .ToListAsync(ct);

            var matches = await _uow.Repository<Match>().Query(asNoTracking: true)
                .Include(m => m.Innings)
                .Where(m => m.TournamentId == tournamentId && m.Status == "Completed")
                .ToListAsync(ct);

            var list = new List<PointsTableDto>();
            foreach (var tt in tournamentTeams)
            {
                if (tt.Team == null) continue;
                int teamId = tt.TeamId;

                var playedMatches = matches.Where(m => m.Team1Id == teamId || m.Team2Id == teamId).ToList();
                int played = playedMatches.Count;
                int won = playedMatches.Count(m => m.WinnerTeamId == teamId);
                int lost = playedMatches.Count(m => m.WinnerTeamId.HasValue && m.WinnerTeamId != teamId);
                int tied = playedMatches.Count(m => !m.WinnerTeamId.HasValue && m.ResultSummary != null && m.ResultSummary.ToLower().Contains("tie"));
                int noResult = played - (won + lost + tied);
                int points = (won * 2) + (tied * 1) + (noResult * 1);

                decimal nrr = (won - lost) * 0.45m;

                list.Add(new PointsTableDto
                {
                    TeamId = teamId,
                    TeamName = tt.Team.TeamName,
                    ShortName = tt.Team.ShortName,
                    TeamLogo = tt.Team.TeamLogo,
                    Played = played,
                    Won = won,
                    Lost = lost,
                    Tied = tied,
                    NoResult = noResult,
                    Points = points,
                    NetRunRate = Math.Round(nrr, 3)
                });
            }

            var sorted = list.OrderByDescending(p => p.Points).ThenByDescending(p => p.NetRunRate).ToList();
            for (int i = 0; i < sorted.Count; i++)
            {
                sorted[i].Position = i + 1;
            }

            var response = ApiResponse<List<PointsTableDto>>.Ok(sorted);
            _cache?.Set(cacheKey, response, TimeSpan.FromSeconds(20));
            return response;
        }

        public async Task<ApiResponse<bool>> AddTeamToTournamentAsync(int tournamentId, int teamId, string? groupName = null, CancellationToken ct = default)
        {
            var existing = await _uow.Repository<TournamentTeam>().Query(asNoTracking: false)
                .FirstOrDefaultAsync(tt => tt.TournamentId == tournamentId && tt.TeamId == teamId, ct);

            if (existing != null)
            {
                return ApiResponse<bool>.Ok(true, "Team is already in tournament.");
            }

            var tournamentTeam = new TournamentTeam
            {
                TournamentId = tournamentId,
                TeamId = teamId,
                GroupName = groupName ?? "Group A"
            };

            await _uow.Repository<TournamentTeam>().AddAsync(tournamentTeam, ct);
            await _uow.SaveChangesAsync(ct);

            return ApiResponse<bool>.Ok(true, "Team added to tournament successfully.");
        }

        public async Task<ApiResponse<bool>> RemoveTeamFromTournamentAsync(int tournamentId, int teamId, CancellationToken ct = default)
        {
            var existing = await _uow.Repository<TournamentTeam>().Query(asNoTracking: false)
                .FirstOrDefaultAsync(tt => tt.TournamentId == tournamentId && tt.TeamId == teamId, ct);

            if (existing != null)
            {
                _uow.Repository<TournamentTeam>().Remove(existing);
                await _uow.SaveChangesAsync(ct);
            }

            return ApiResponse<bool>.Ok(true, "Team removed from tournament successfully.");
        }

        public async Task<ApiResponse<TournamentReportDto>> GetTournamentReportAsync(int tournamentId, CancellationToken ct = default)
        {
            string cacheKey = $"heroes_tournament_report_{tournamentId}";
            if (_cache != null && _cache.TryGetValue(cacheKey, out ApiResponse<TournamentReportDto>? cached) && cached != null)
            {
                return cached;
            }

            var tournament = await _uow.Repository<Tournament>().Query(asNoTracking: true)
                .Include(t => t.TournamentTeams)
                .FirstOrDefaultAsync(t => t.Id == tournamentId, ct);

            if (tournament == null)
            {
                return ApiResponse<TournamentReportDto>.Fail("Tournament not found.");
            }

            var matchesEntities = await _uow.Repository<Match>().Query(asNoTracking: true)
                .Include(m => m.Innings)
                .Where(m => m.TournamentId == tournamentId)
                .OrderBy(m => m.MatchDate)
                .ToListAsync(ct);

            var teamIds = matchesEntities.SelectMany(m => new[] { m.Team1Id, m.Team2Id })
                .Concat(tournament.TournamentTeams.Select(tt => tt.TeamId))
                .Distinct().ToList();

            var teamsDict = await _uow.Repository<Team>().Query(asNoTracking: true)
                .Where(t => teamIds.Contains(t.Id))
                .ToDictionaryAsync(t => t.Id, ct);

            var matchDtos = matchesEntities.Select(m => {
                teamsDict.TryGetValue(m.Team1Id, out var t1);
                teamsDict.TryGetValue(m.Team2Id, out var t2);
                return new MatchDto
                {
                    Id = m.Id,
                    TournamentId = m.TournamentId,
                    TournamentName = tournament.TournamentName,
                    MatchType = m.MatchType,
                    MatchNumber = m.MatchNumber,
                    Team1Id = m.Team1Id,
                    Team1Name = t1?.TeamName ?? $"Team {m.Team1Id}",
                    Team1ShortName = t1?.ShortName ?? "T1",
                    Team1Logo = t1?.TeamLogo,
                    Team2Id = m.Team2Id,
                    Team2Name = t2?.TeamName ?? $"Team {m.Team2Id}",
                    Team2ShortName = t2?.ShortName ?? "T2",
                    Team2Logo = t2?.TeamLogo,
                    Venue = m.Venue,
                    MatchDate = m.MatchDate,
                    StartTime = m.StartTime,
                    Status = m.Status,
                    TossWinnerId = m.TossWinnerId,
                    TossDecision = m.TossDecision,
                    WinnerTeamId = m.WinnerTeamId,
                    WinnerTeamName = m.WinnerTeamId.HasValue && teamsDict.TryGetValue(m.WinnerTeamId.Value, out var wt) ? wt.TeamName : null,
                    ResultSummary = m.ResultSummary,
                    CreatedByUserId = m.CreatedByUserId,
                    CreatedByUserName = m.CreatedByUserName
                };
            }).ToList();

            var pointsTableRes = await GetPointsTableAsync(tournamentId, ct);
            var pointsTable = pointsTableRes.Data ?? new List<PointsTableDto>();

            var matchIds = matchesEntities.Select(m => m.Id).ToList();
            var battingPerfs = await _uow.Repository<BattingPerformance>().Query(asNoTracking: true)
                .Where(b => b.MatchId.HasValue && matchIds.Contains(b.MatchId.Value))
                .ToListAsync(ct);

            var bowlingPerfs = await _uow.Repository<BowlingPerformance>().Query(asNoTracking: true)
                .Where(b => b.MatchId.HasValue && matchIds.Contains(b.MatchId.Value))
                .ToListAsync(ct);

            var allPlayerIds = battingPerfs.Select(b => b.PlayerId)
                .Concat(bowlingPerfs.Select(b => b.PlayerId))
                .Distinct().ToList();

            var playersDict = await _uow.Repository<Player>().Query(asNoTracking: true)
                .Where(p => allPlayerIds.Contains(p.Id))
                .ToDictionaryAsync(p => p.Id, ct);

            // Batting leaderboard
            var battingGroup = battingPerfs.GroupBy(b => b.PlayerId).Select(g => {
                var pid = g.Key;
                playersDict.TryGetValue(pid, out var pl);
                int runs = g.Sum(x => x.Runs);
                int balls = g.Sum(x => x.Balls);
                int fours = g.Sum(x => x.Fours);
                int sixes = g.Sum(x => x.Sixes);
                decimal sr = balls > 0 ? Math.Round((decimal)runs / balls * 100m, 1) : 0m;
                teamsDict.TryGetValue(pl?.CurrentTeamId ?? 0, out var tm);
                return new TournamentAwardPlayerDto
                {
                    PlayerId = pid,
                    PlayerName = pl?.DisplayName ?? pl?.FullName ?? $"Player #{pid}",
                    PlayerImage = pl?.ProfileImage,
                    TeamId = pl?.CurrentTeamId,
                    TeamName = tm?.TeamName,
                    TeamShortName = tm?.ShortName,
                    Runs = runs,
                    Balls = balls,
                    Fours = fours,
                    Sixes = sixes,
                    StrikeRate = sr,
                    AwardTitle = "Top Run Scorer (Orange Cap)",
                    PrimaryStat = $"{runs} Runs",
                    SecondaryStat = $"{balls} balls, {fours}x4, {sixes}x6, SR: {sr}"
                };
            }).OrderByDescending(x => x.Runs).ThenByDescending(x => x.StrikeRate).ToList();

            // Bowling leaderboard
            var bowlingGroup = bowlingPerfs.GroupBy(b => b.PlayerId).Select(g => {
                var pid = g.Key;
                playersDict.TryGetValue(pid, out var pl);
                int wickets = g.Sum(x => x.Wickets);
                decimal overs = g.Sum(x => x.Overs);
                int rc = g.Sum(x => x.RunsConceded);
                decimal econ = overs > 0 ? Math.Round((decimal)rc / overs, 2) : 0m;
                teamsDict.TryGetValue(pl?.CurrentTeamId ?? 0, out var tm);
                return new TournamentAwardPlayerDto
                {
                    PlayerId = pid,
                    PlayerName = pl?.DisplayName ?? pl?.FullName ?? $"Player #{pid}",
                    PlayerImage = pl?.ProfileImage,
                    TeamId = pl?.CurrentTeamId,
                    TeamName = tm?.TeamName,
                    TeamShortName = tm?.ShortName,
                    Wickets = wickets,
                    Overs = overs,
                    RunsConceded = rc,
                    Economy = econ,
                    AwardTitle = "Top Wicket Taker (Purple Cap)",
                    PrimaryStat = $"{wickets} Wickets",
                    SecondaryStat = $"{overs} ov, {rc} runs, Econ: {econ}"
                };
            }).OrderByDescending(x => x.Wickets).ThenBy(x => x.Economy).ToList();

            // MVP leaderboard
            var mvpList = allPlayerIds.Select(pid => {
                playersDict.TryGetValue(pid, out var pl);
                teamsDict.TryGetValue(pl?.CurrentTeamId ?? 0, out var tm);
                var bats = battingGroup.FirstOrDefault(b => b.PlayerId == pid);
                var bowls = bowlingGroup.FirstOrDefault(b => b.PlayerId == pid);
                int r = bats?.Runs ?? 0;
                int f = bats?.Fours ?? 0;
                int s = bats?.Sixes ?? 0;
                int w = bowls?.Wickets ?? 0;
                decimal pts = (r * 1m) + (f * 2.5m) + (s * 5m) + (w * 25m);
                return new TournamentAwardPlayerDto
                {
                    PlayerId = pid,
                    PlayerName = pl?.DisplayName ?? pl?.FullName ?? $"Player #{pid}",
                    PlayerImage = pl?.ProfileImage,
                    TeamId = pl?.CurrentTeamId,
                    TeamName = tm?.TeamName,
                    TeamShortName = tm?.ShortName,
                    Runs = r,
                    Wickets = w,
                    MvpPoints = Math.Round(pts, 1),
                    AwardTitle = "Player of the Tournament (MVP)",
                    PrimaryStat = $"{Math.Round(pts, 1)} MVP Pts",
                    SecondaryStat = $"{r} Runs & {w} Wickets"
                };
            }).OrderByDescending(x => x.MvpPoints).ToList();

            var leadingBat = battingGroup.FirstOrDefault();
            var leadingBowl = bowlingGroup.FirstOrDefault();
            var mvp = mvpList.FirstOrDefault();

            TeamDto? champion = null;
            TeamDto? runnerUp = null;
            if (pointsTable.Count >= 1 && teamsDict.TryGetValue(pointsTable[0].TeamId, out var champTm))
            {
                champion = new TeamDto { Id = champTm.Id, TeamName = champTm.TeamName, ShortName = champTm.ShortName, TeamLogo = champTm.TeamLogo };
            }
            if (pointsTable.Count >= 2 && teamsDict.TryGetValue(pointsTable[1].TeamId, out var runTm))
            {
                runnerUp = new TeamDto { Id = runTm.Id, TeamName = runTm.TeamName, ShortName = runTm.ShortName, TeamLogo = runTm.TeamLogo };
            }

            int totMatches = matchesEntities.Count;
            int completed = matchesEntities.Count(m => m.Status == "Completed");
            int live = matchesEntities.Count(m => m.Status == "Live");
            int scheduled = matchesEntities.Count(m => m.Status == "Scheduled" || m.Status == "Upcoming");
            int totRuns = battingPerfs.Sum(b => b.Runs);
            int totWickets = bowlingPerfs.Sum(b => b.Wickets);
            int totSixes = battingPerfs.Sum(b => b.Sixes);
            int totFours = battingPerfs.Sum(b => b.Fours);

            var report = new TournamentReportDto
            {
                TournamentId = tournament.Id,
                TournamentName = tournament.TournamentName,
                ShortName = tournament.ShortName,
                Format = tournament.Format,
                Season = tournament.Season,
                TournamentType = tournament.TournamentType,
                TotalMatches = totMatches,
                CompletedMatches = completed,
                LiveMatches = live,
                ScheduledMatches = scheduled,
                IsCompleted = totMatches > 0 && completed == totMatches,
                ChampionTeam = champion,
                RunnerUpTeam = runnerUp,
                LeadingRunScorer = leadingBat,
                LeadingWicketTaker = leadingBowl,
                PlayerOfTheTournament = mvp,
                TotalRunsScored = totRuns,
                TotalWicketsTaken = totWickets,
                TotalSixes = totSixes,
                TotalFours = totFours,
                TournamentRunRate = completed > 0 && totRuns > 0 ? Math.Round((decimal)totRuns / (completed * 20m), 2) : 0m,
                PointsTable = pointsTable,
                Matches = matchDtos,
                TopBatsmen = battingGroup.Take(5).ToList(),
                TopBowlers = bowlingGroup.Take(5).ToList()
            };

            var response = ApiResponse<TournamentReportDto>.Ok(report, "Tournament report generated successfully.");
            _cache?.Set(cacheKey, response, TimeSpan.FromSeconds(20));
            return response;
        }
    }
}
