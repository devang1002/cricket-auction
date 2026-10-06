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
    public class MatchService : IMatchService
    {
        private readonly IUnitOfWork _uow;
        private readonly IAuditLogService _auditLog;

        public MatchService(IUnitOfWork uow, IAuditLogService auditLog)
        {
            _uow = uow;
            _auditLog = auditLog;
        }

        public async Task<ApiResponse<PagedResponse<MatchDto>>> GetMatchesAsync(PaginationParams pagination, int? tournamentId, int? teamId, string? status, string? matchType, CancellationToken ct = default)
        {
            IQueryable<Match> query = _uow.Repository<Match>().Query(asNoTracking: true)
                .Include(m => m.Tournament)
                .Include(m => m.Team1)
                .Include(m => m.Team2)
                .Include(m => m.WinnerTeam)
                .Include(m => m.PlayerOfMatch)
                .Include(m => m.Innings);

            if (!string.IsNullOrWhiteSpace(pagination.Search))
            {
                var s = pagination.Search.Trim().ToLower();
                query = query.Where(m => m.Venue.ToLower().Contains(s) || m.Team1.TeamName.ToLower().Contains(s) || m.Team2.TeamName.ToLower().Contains(s));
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

            var allMatches = await query
                .OrderByDescending(m => m.MatchDate)
                .ToListAsync(ct);
            var totalCount = allMatches.Count;
            var matches = allMatches
                .Skip((pagination.PageNumber - 1) * pagination.PageSize)
                .Take(pagination.PageSize)
                .ToList();

            var dtos = matches.Select(m =>
            {
                var inn1 = m.Innings.FirstOrDefault(i => i.InningsNumber == 1);
                var inn2 = m.Innings.FirstOrDefault(i => i.InningsNumber == 2);

                string? s1 = inn1 != null ? $"{inn1.TotalRuns}/{inn1.Wickets} ({inn1.Overs:0.1} ov)" : null;
                string? s2 = inn2 != null ? $"{inn2.TotalRuns}/{inn2.Wickets} ({inn2.Overs:0.1} ov)" : null;

                return new MatchDto
                {
                    Id = m.Id,
                    TournamentId = m.TournamentId,
                    TournamentName = m.Tournament?.TournamentName,
                    MatchType = m.MatchType,
                    MatchNumber = m.MatchNumber,
                    Season = m.Season,
                    Team1Id = m.Team1Id,
                    Team1Name = m.Team1.TeamName,
                    Team1ShortName = m.Team1.ShortName,
                    Team1Logo = m.Team1.TeamLogo,
                    Team2Id = m.Team2Id,
                    Team2Name = m.Team2.TeamName,
                    Team2ShortName = m.Team2.ShortName,
                    Team2Logo = m.Team2.TeamLogo,
                    Venue = m.Venue,
                    City = m.City,
                    MatchDate = m.MatchDate,
                    StartTime = m.StartTime,
                    Status = m.Status,
                    TossWinnerId = m.TossWinnerId,
                    TossDecision = m.TossDecision,
                    WinnerTeamId = m.WinnerTeamId,
                    WinnerTeamName = m.WinnerTeam?.TeamName,
                    ResultSummary = m.ResultSummary,
                    PlayerOfMatchId = m.PlayerOfMatchId,
                    PlayerOfMatchName = m.PlayerOfMatch?.FullName,
                    Team1ScoreSummary = s1,
                    Team2ScoreSummary = s2
                };
            }).ToList();

            return ApiResponse<PagedResponse<MatchDto>>.Ok(
                new PagedResponse<MatchDto>(dtos, totalCount, pagination.PageNumber, pagination.PageSize)
            );
        }

        public async Task<ApiResponse<ScorecardDetailDto>> GetMatchScorecardAsync(int id, CancellationToken ct = default)
        {
            var match = await _uow.Repository<Match>().Query(asNoTracking: true)
                .Include(m => m.Tournament)
                .Include(m => m.Team1)
                .Include(m => m.Team2)
                .Include(m => m.WinnerTeam)
                .Include(m => m.PlayerOfMatch)
                .Include(m => m.Innings).ThenInclude(i => i.BattingTeam)
                .Include(m => m.Innings).ThenInclude(i => i.BowlingTeam)
                .Include(m => m.Innings).ThenInclude(i => i.BattingPerformances).ThenInclude(b => b.Player)
                .Include(m => m.Innings).ThenInclude(i => i.BowlingPerformances).ThenInclude(b => b.Player)
                .Include(m => m.Innings).ThenInclude(i => i.BallByBalls).ThenInclude(bb => bb.Batsman)
                .Include(m => m.Innings).ThenInclude(i => i.BallByBalls).ThenInclude(bb => bb.Bowler)
                .Include(m => m.Innings).ThenInclude(i => i.Partnerships)
                .FirstOrDefaultAsync(m => m.Id == id, ct);

            if (match == null)
            {
                return ApiResponse<ScorecardDetailDto>.Fail("Match not found.");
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
                Team1Name = match.Team1.TeamName,
                Team1ShortName = match.Team1.ShortName,
                Team1Logo = match.Team1.TeamLogo,
                Team2Id = match.Team2Id,
                Team2Name = match.Team2.TeamName,
                Team2ShortName = match.Team2.ShortName,
                Team2Logo = match.Team2.TeamLogo,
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
                PlayerOfMatchName = match.PlayerOfMatch?.FullName
            };

            var inningsDtos = match.Innings.OrderBy(i => i.InningsNumber).Select(i => new MatchInningsDto
            {
                Id = i.Id,
                MatchId = i.MatchId,
                InningsNumber = i.InningsNumber,
                BattingTeamId = i.BattingTeamId,
                BattingTeamName = i.BattingTeam.TeamName,
                BattingTeamLogo = i.BattingTeam.TeamLogo,
                BowlingTeamId = i.BowlingTeamId,
                BowlingTeamName = i.BowlingTeam.TeamName,
                BowlingTeamLogo = i.BowlingTeam.TeamLogo,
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

                BattingPerformances = i.BattingPerformances.OrderBy(b => b.BattingPosition).Select(b => new BattingPerformanceDto
                {
                    Id = b.Id,
                    InningsId = b.InningsId,
                    PlayerId = b.PlayerId,
                    PlayerName = b.Player.DisplayName,
                    PlayerImage = b.Player.ProfileImage,
                    BattingPosition = b.BattingPosition,
                    Runs = b.Runs,
                    Balls = b.Balls,
                    Fours = b.Fours,
                    Sixes = b.Sixes,
                    Dismissal = b.Dismissal,
                    BowlerName = b.BowlerName,
                    FielderName = b.FielderName,
                    IsNotOut = b.IsNotOut
                }).ToList(),

                BowlingPerformances = i.BowlingPerformances.OrderBy(b => b.Id).Select(b => new BowlingPerformanceDto
                {
                    Id = b.Id,
                    InningsId = b.InningsId,
                    PlayerId = b.PlayerId,
                    PlayerName = b.Player.DisplayName,
                    PlayerImage = b.Player.ProfileImage,
                    Overs = b.Overs,
                    Maidens = b.Maidens,
                    RunsConceded = b.RunsConceded,
                    Wickets = b.Wickets,
                    Wides = b.Wides,
                    NoBalls = b.NoBalls
                }).ToList(),

                RecentBalls = i.BallByBalls.OrderByDescending(bb => bb.Id).Take(24).Select(bb => new BallByBallDto
                {
                    Id = bb.Id,
                    InningsId = bb.InningsId,
                    OverNumber = bb.OverNumber,
                    BallNumber = bb.BallNumber,
                    BatsmanId = bb.BatsmanId,
                    BatsmanName = bb.Batsman.DisplayName,
                    BowlerId = bb.BowlerId,
                    BowlerName = bb.Bowler.DisplayName,
                    RunsScored = bb.RunsScored,
                    Extras = bb.Extras,
                    ExtraType = bb.ExtraType,
                    IsWicket = bb.IsWicket,
                    DismissalType = bb.DismissalType,
                    BallDisplay = bb.BallDisplay,
                    Commentary = bb.Commentary,
                    Timestamp = bb.Timestamp
                }).ToList(),

                Partnerships = i.Partnerships.OrderBy(p => p.WicketNumber).Select(p => new PartnershipDto
                {
                    InningsId = p.InningsId,
                    WicketNumber = p.WicketNumber,
                    Player1Name = p.Player1Name,
                    Player1Runs = p.Player1Runs,
                    Player2Name = p.Player2Name,
                    Player2Runs = p.Player2Runs,
                    PartnershipRuns = p.PartnershipRuns,
                    Balls = p.Balls
                }).ToList()
            }).ToList();

            var result = new ScorecardDetailDto
            {
                Match = matchDto,
                Innings = inningsDtos
            };

            return ApiResponse<ScorecardDetailDto>.Ok(result);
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

            await _uow.SaveChangesAsync(ct);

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

    public class LiveMatchService : ILiveMatchService
    {
        private readonly IUnitOfWork _uow;
        private readonly IAuditLogService _auditLog;

        public LiveMatchService(IUnitOfWork uow, IAuditLogService auditLog)
        {
            _uow = uow;
            _auditLog = auditLog;
        }

        public async Task<ApiResponse<List<MatchDto>>> GetLiveMatchesAsync(CancellationToken ct = default)
        {
            var matches = await _uow.Repository<Match>().Query(asNoTracking: true)
                .Include(m => m.Tournament)
                .Include(m => m.Team1)
                .Include(m => m.Team2)
                .Include(m => m.Innings)
                .Where(m => m.Status == "Live")
                .ToListAsync(ct);

            var dtos = matches.Select(m =>
            {
                var inn1 = m.Innings.FirstOrDefault(i => i.InningsNumber == 1);
                var inn2 = m.Innings.FirstOrDefault(i => i.InningsNumber == 2);

                string? s1 = inn1 != null ? $"{inn1.TotalRuns}/{inn1.Wickets} ({inn1.Overs:0.1} ov)" : null;
                string? s2 = inn2 != null ? $"{inn2.TotalRuns}/{inn2.Wickets} ({inn2.Overs:0.1} ov)" : null;

                return new MatchDto
                {
                    Id = m.Id,
                    TournamentName = m.Tournament?.TournamentName,
                    MatchType = m.MatchType,
                    MatchNumber = m.MatchNumber,
                    Team1Id = m.Team1Id,
                    Team1Name = m.Team1.TeamName,
                    Team1ShortName = m.Team1.ShortName,
                    Team1Logo = m.Team1.TeamLogo,
                    Team2Id = m.Team2Id,
                    Team2Name = m.Team2.TeamName,
                    Team2ShortName = m.Team2.ShortName,
                    Team2Logo = m.Team2.TeamLogo,
                    Venue = m.Venue,
                    MatchDate = m.MatchDate,
                    Status = m.Status,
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
            var team1 = await _uow.Repository<Team>().Query(asNoTracking: true).FirstOrDefaultAsync(t => t.Id == request.Team1Id, ct);
            var team2 = await _uow.Repository<Team>().Query(asNoTracking: true).FirstOrDefaultAsync(t => t.Id == request.Team2Id, ct);

            if (team1 == null || team2 == null)
            {
                return ApiResponse<MatchDto>.Fail("Selected teams are invalid.");
            }

            // Determine Batting and Bowling Teams based on Toss
            int battingTeamId, bowlingTeamId;
            if (request.TossWinnerTeamId == request.Team1Id)
            {
                if (request.TossDecision?.ToLower() == "bowling")
                {
                    battingTeamId = request.Team2Id;
                    bowlingTeamId = request.Team1Id;
                }
                else
                {
                    battingTeamId = request.Team1Id;
                    bowlingTeamId = request.Team2Id;
                }
            }
            else
            {
                if (request.TossDecision?.ToLower() == "bowling")
                {
                    battingTeamId = request.Team1Id;
                    bowlingTeamId = request.Team2Id;
                }
                else
                {
                    battingTeamId = request.Team2Id;
                    bowlingTeamId = request.Team1Id;
                }
            }

            var match = new Match
            {
                TournamentId = request.TournamentId,
                MatchType = request.MatchType,
                MatchNumber = "M-" + (new Random().Next(100, 999)),
                Season = DateTime.UtcNow.Year.ToString(),
                Team1Id = request.Team1Id,
                Team2Id = request.Team2Id,
                Venue = string.IsNullOrWhiteSpace(request.Venue) ? "Local Cricket Ground" : request.Venue.Trim(),
                City = string.IsNullOrWhiteSpace(request.City) ? "City Arena" : request.City.Trim(),
                MatchDate = request.MatchDate,
                StartTime = DateTime.UtcNow.TimeOfDay,
                Status = "Live",
                TossWinnerId = request.TossWinnerTeamId,
                TossDecision = request.TossDecision ?? "Batting",
                CreatedAt = DateTime.UtcNow
            };

            await _uow.Repository<Match>().AddAsync(match, ct);
            await _uow.SaveChangesAsync(ct);

            // Create 1st Innings
            var innings1 = new MatchInnings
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

            // Create initial striker & non-striker
            if (request.StrikerPlayerId > 0)
            {
                await _uow.Repository<BattingPerformance>().AddAsync(new BattingPerformance
                {
                    InningsId = innings1.Id,
                    MatchId = match.Id,
                    PlayerId = request.StrikerPlayerId,
                    BattingPosition = 1,
                    Runs = 0,
                    Balls = 0,
                    Fours = 0,
                    Sixes = 0,
                    IsNotOut = true,
                    Dismissal = "not out"
                }, ct);
            }

            if (request.NonStrikerPlayerId > 0 && request.NonStrikerPlayerId != request.StrikerPlayerId)
            {
                await _uow.Repository<BattingPerformance>().AddAsync(new BattingPerformance
                {
                    InningsId = innings1.Id,
                    MatchId = match.Id,
                    PlayerId = request.NonStrikerPlayerId,
                    BattingPosition = 2,
                    Runs = 0,
                    Balls = 0,
                    Fours = 0,
                    Sixes = 0,
                    IsNotOut = true,
                    Dismissal = "not out"
                }, ct);
            }

            // Create opening bowler
            if (request.OpeningBowlerPlayerId > 0)
            {
                await _uow.Repository<BowlingPerformance>().AddAsync(new BowlingPerformance
                {
                    InningsId = innings1.Id,
                    MatchId = match.Id,
                    PlayerId = request.OpeningBowlerPlayerId,
                    Overs = 0,
                    Maidens = 0,
                    RunsConceded = 0,
                    Wickets = 0
                }, ct);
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

        public async Task<ApiResponse<LiveMatchStateDto>> GetLiveStateAsync(int matchId, CancellationToken ct = default)
        {
            var match = await _uow.Repository<Match>().Query(asNoTracking: true)
                .Include(m => m.Innings).ThenInclude(i => i.BattingTeam)
                .Include(m => m.Innings).ThenInclude(i => i.BowlingTeam)
                .Include(m => m.Innings).ThenInclude(i => i.BattingPerformances).ThenInclude(b => b.Player)
                .Include(m => m.Innings).ThenInclude(i => i.BowlingPerformances).ThenInclude(b => b.Player)
                .Include(m => m.Innings).ThenInclude(i => i.BallByBalls).ThenInclude(bb => bb.Batsman)
                .Include(m => m.Innings).ThenInclude(i => i.BallByBalls).ThenInclude(bb => bb.Bowler)
                .FirstOrDefaultAsync(m => m.Id == matchId, ct);

            if (match == null)
            {
                return ApiResponse<LiveMatchStateDto>.Fail("Match not found.");
            }

            var currentInnings = match.Innings.OrderBy(i => i.InningsNumber).LastOrDefault(i => !i.IsCompleted) 
                ?? match.Innings.OrderBy(i => i.InningsNumber).LastOrDefault();

            if (currentInnings == null)
            {
                return ApiResponse<LiveMatchStateDto>.Fail("No innings data available for this match.");
            }

            var firstInnings = match.Innings.FirstOrDefault(i => i.InningsNumber == 1);
            int? target = currentInnings.InningsNumber == 2 && firstInnings != null ? firstInnings.TotalRuns + 1 : null;
            int? runsNeeded = target.HasValue ? Math.Max(0, target.Value - currentInnings.TotalRuns) : null;

            int maxOvers = 20;
            if (int.TryParse(match.MatchType.Replace("Overs", "").Replace("T", "").Trim(), out int parsedOvers))
            {
                maxOvers = parsedOvers;
            }
            else if (match.MatchType == "ODI") maxOvers = 50;

            int totalBalls = maxOvers * 6;
            int ballsBowled = (int)Math.Floor(currentInnings.Overs) * 6 + (int)Math.Round((currentInnings.Overs - Math.Floor(currentInnings.Overs)) * 10);
            int ballsRemaining = Math.Max(0, totalBalls - ballsBowled);

            decimal? rrr = (target.HasValue && ballsRemaining > 0) ? Math.Round((decimal)runsNeeded!.Value / ballsRemaining * 6m, 2) : null;

            var notOutBatsmen = currentInnings.BattingPerformances.Where(b => b.IsNotOut).OrderBy(b => b.BattingPosition).ToList();
            var striker = notOutBatsmen.FirstOrDefault();
            var nonStriker = notOutBatsmen.Skip(1).FirstOrDefault();

            var currentBowler = currentInnings.BowlingPerformances.OrderByDescending(b => b.Id).FirstOrDefault();

            var recentBalls = currentInnings.BallByBalls.OrderByDescending(b => b.Id).Take(12).Select(bb => new BallByBallDto
            {
                Id = bb.Id,
                InningsId = bb.InningsId,
                OverNumber = bb.OverNumber,
                BallNumber = bb.BallNumber,
                BatsmanName = bb.Batsman?.DisplayName ?? "Batsman",
                BowlerName = bb.Bowler?.DisplayName ?? "Bowler",
                RunsScored = bb.RunsScored,
                Extras = bb.Extras,
                ExtraType = bb.ExtraType,
                IsWicket = bb.IsWicket,
                BallDisplay = bb.BallDisplay,
                Commentary = bb.Commentary
            }).ToList();

            var allBatsmen = currentInnings.BattingPerformances.OrderBy(b => b.BattingPosition).Select(b => new BattingPerformanceDto
            {
                Id = b.Id,
                InningsId = b.InningsId,
                PlayerId = b.PlayerId,
                PlayerName = b.Player?.DisplayName ?? "Batsman",
                PlayerImage = b.Player?.ProfileImage,
                BattingPosition = b.BattingPosition,
                Runs = b.Runs,
                Balls = b.Balls,
                Fours = b.Fours,
                Sixes = b.Sixes,
                Dismissal = b.Dismissal ?? "not out",
                IsNotOut = b.IsNotOut,
                BowlerName = b.Bowler?.DisplayName,
                FielderName = b.Fielder?.DisplayName
            }).ToList();

            var allBowlers = currentInnings.BowlingPerformances.OrderByDescending(b => b.Id).Select(b => new BowlingPerformanceDto
            {
                Id = b.Id,
                InningsId = b.InningsId,
                PlayerId = b.PlayerId,
                PlayerName = b.Player?.DisplayName ?? "Bowler",
                PlayerImage = b.Player?.ProfileImage,
                Overs = b.Overs,
                Maidens = b.Maidens,
                RunsConceded = b.RunsConceded,
                Wickets = b.Wickets,
                Wides = b.Wides,
                NoBalls = b.NoBalls
            }).ToList();

            var state = new LiveMatchStateDto
            {
                MatchId = match.Id,
                CurrentInningsNumber = currentInnings.InningsNumber,
                BattingTeamId = currentInnings.BattingTeamId,
                BattingTeamName = currentInnings.BattingTeam.TeamName,
                BowlingTeamId = currentInnings.BowlingTeamId,
                BowlingTeamName = currentInnings.BowlingTeam.TeamName,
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
                    PlayerName = striker.Player?.DisplayName ?? "Striker",
                    PlayerImage = striker.Player?.ProfileImage,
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
                    PlayerName = nonStriker.Player?.DisplayName ?? "Non-Striker",
                    PlayerImage = nonStriker.Player?.ProfileImage,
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
                    PlayerName = currentBowler.Player?.DisplayName ?? "Bowler",
                    PlayerImage = currentBowler.Player?.ProfileImage,
                    Overs = currentBowler.Overs,
                    Maidens = currentBowler.Maidens,
                    RunsConceded = currentBowler.RunsConceded,
                    Wickets = currentBowler.Wickets,
                    Wides = currentBowler.Wides,
                    NoBalls = currentBowler.NoBalls
                },
                RecentOverBalls = recentBalls,
                InningsBatsmen = allBatsmen,
                InningsBowlers = allBowlers,
                StatusSummary = target.HasValue 
                    ? $"{currentInnings.BattingTeam.ShortName} need {runsNeeded} runs from {ballsRemaining} balls" 
                    : $"{currentInnings.BattingTeam.ShortName} chose to bat"
            };

            return ApiResponse<LiveMatchStateDto>.Ok(state);
        }

        public async Task<ApiResponse<LiveMatchStateDto>> UpdateLiveBallAsync(UpdateLiveScoreDto request, int? userId = null, CancellationToken ct = default)
        {
            var match = await _uow.Repository<Match>().Query(asNoTracking: false)
                .Include(m => m.Innings).ThenInclude(i => i.BattingPerformances)
                .Include(m => m.Innings).ThenInclude(i => i.BowlingPerformances)
                .Include(m => m.Innings).ThenInclude(i => i.BattingTeam)
                .Include(m => m.Innings).ThenInclude(i => i.BowlingTeam)
                .FirstOrDefaultAsync(m => m.Id == request.MatchId, ct);

            if (match == null) return ApiResponse<LiveMatchStateDto>.Fail("Match not found.");

            if (match.Status == "Completed")
            {
                return ApiResponse<LiveMatchStateDto>.Fail("This match is completed and locked. Score changes are disabled.");
            }

            var inn = match.Innings.FirstOrDefault(i => i.InningsNumber == request.InningsNumber);
            if (inn == null) return ApiResponse<LiveMatchStateDto>.Fail("Innings not found.");

            // Calculate over and ball
            int totalBallsBowled = (int)Math.Floor(inn.Overs) * 6 + (int)Math.Round((inn.Overs - Math.Floor(inn.Overs)) * 10);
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

            // Update Batting Performance
            var batting = inn.BattingPerformances.FirstOrDefault(b => b.PlayerId == request.BatsmanId);
            if (batting == null)
            {
                batting = new BattingPerformance
                {
                    InningsId = inn.Id,
                    MatchId = match.Id,
                    PlayerId = request.BatsmanId,
                    BattingPosition = inn.BattingPerformances.Count + 1,
                    IsNotOut = true
                };
                await _uow.Repository<BattingPerformance>().AddAsync(batting, ct);
            }

            batting.Runs += request.RunsScored;
            if (isLegalBall) batting.Balls += 1;
            if (request.RunsScored == 4) batting.Fours += 1;
            if (request.RunsScored == 6) batting.Sixes += 1;

            if (request.IsWicket)
            {
                int dismissedId = request.DismissedBatsmanId ?? request.BatsmanId;
                var dismissedBatting = inn.BattingPerformances.FirstOrDefault(b => b.PlayerId == dismissedId) ?? batting;
                dismissedBatting.IsNotOut = false;
                dismissedBatting.Dismissal = request.DismissalType ?? "Caught";
                dismissedBatting.BowlerId = request.BowlerId;
                dismissedBatting.FielderId = request.FielderId;

                // Add incoming batsman if specified
                if (request.NewBatsmanId.HasValue && request.NewBatsmanId.Value > 0)
                {
                    var newBatting = new BattingPerformance
                    {
                        InningsId = inn.Id,
                        MatchId = match.Id,
                        PlayerId = request.NewBatsmanId.Value,
                        BattingPosition = inn.BattingPerformances.Count + 1,
                        Runs = 0,
                        Balls = 0,
                        Fours = 0,
                        Sixes = 0,
                        IsNotOut = true,
                        Dismissal = "not out"
                    };
                    await _uow.Repository<BattingPerformance>().AddAsync(newBatting, ct);
                }
            }

            // Update Bowling Performance
            var bowling = inn.BowlingPerformances.FirstOrDefault(b => b.PlayerId == request.BowlerId);
            if (bowling == null)
            {
                bowling = new BowlingPerformance
                {
                    InningsId = inn.Id,
                    MatchId = match.Id,
                    PlayerId = request.BowlerId
                };
                await _uow.Repository<BowlingPerformance>().AddAsync(bowling, ct);
            }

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
                OverNumber = overNum,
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

            if (shouldRotateStrike)
            {
                var notOutBatsmen = inn.BattingPerformances.Where(b => b.IsNotOut).OrderBy(b => b.BattingPosition).ToList();
                if (notOutBatsmen.Count >= 2)
                {
                    int p1 = notOutBatsmen[0].BattingPosition;
                    int p2 = notOutBatsmen[1].BattingPosition;
                    if (p1 == p2) p2 = p1 + 1;
                    notOutBatsmen[0].BattingPosition = p2;
                    notOutBatsmen[1].BattingPosition = p1;
                }
            }

            // Check if 2nd Innings Target reached
            if (inn.InningsNumber == 2)
            {
                var inn1 = match.Innings.FirstOrDefault(i => i.InningsNumber == 1);
                if (inn1 != null && inn.TotalRuns > inn1.TotalRuns)
                {
                    match.Status = "Completed";
                    match.WinnerTeamId = inn.BattingTeamId;
                    int wktsRemaining = 10 - inn.Wickets;
                    match.ResultSummary = $"{inn.BattingTeam.ShortName} won by {wktsRemaining} wickets!";
                    inn.IsCompleted = true;
                }
            }

            await _uow.SaveChangesAsync(ct);
            return await GetLiveStateAsync(match.Id, ct);
        }

        public async Task<ApiResponse<LiveMatchStateDto>> ChangeBowlerAsync(ChangeBowlerDto request, int? userId = null, CancellationToken ct = default)
        {
            var match = await _uow.Repository<Match>().Query(asNoTracking: false)
                .Include(m => m.Innings).ThenInclude(i => i.BowlingPerformances)
                .FirstOrDefaultAsync(m => m.Id == request.MatchId, ct);

            if (match == null) return ApiResponse<LiveMatchStateDto>.Fail("Match not found.");

            if (match.Status == "Completed")
            {
                return ApiResponse<LiveMatchStateDto>.Fail("This match is completed and locked. Bowler changes are disabled.");
            }

            var inn = match.Innings.FirstOrDefault(i => i.InningsNumber == request.InningsNumber);
            if (inn == null) return ApiResponse<LiveMatchStateDto>.Fail("Innings not found.");

            var bowling = inn.BowlingPerformances.FirstOrDefault(b => b.PlayerId == request.BowlerId);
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
                    Wickets = 0
                };
                await _uow.Repository<BowlingPerformance>().AddAsync(bowling, ct);
                await _uow.SaveChangesAsync(ct);
            }

            return await GetLiveStateAsync(request.MatchId, ct);
        }

        public async Task<ApiResponse<LiveMatchStateDto>> ChangeBatsmanAsync(ChangeBatsmanDto request, int? userId = null, CancellationToken ct = default)
        {
            var match = await _uow.Repository<Match>().Query(asNoTracking: false)
                .Include(m => m.Innings).ThenInclude(i => i.BattingPerformances)
                .FirstOrDefaultAsync(m => m.Id == request.MatchId, ct);

            if (match == null) return ApiResponse<LiveMatchStateDto>.Fail("Match not found.");

            if (match.Status == "Completed")
            {
                return ApiResponse<LiveMatchStateDto>.Fail("This match is completed and locked. Batsman changes are disabled.");
            }

            var inn = match.Innings.FirstOrDefault(i => i.InningsNumber == request.InningsNumber);
            if (inn == null) return ApiResponse<LiveMatchStateDto>.Fail("Innings not found.");

            // 1. Validation: Prevent selecting batsman who is already OUT (WICKET) in this innings
            var alreadyDismissed = inn.BattingPerformances.FirstOrDefault(b => b.PlayerId == request.IncomingPlayerId && !b.IsNotOut);
            if (alreadyDismissed != null)
            {
                var p = await _uow.Repository<Player>().Query(asNoTracking: true).FirstOrDefaultAsync(pl => pl.Id == request.IncomingPlayerId, ct);
                string pName = p?.DisplayName ?? "Selected player";
                return ApiResponse<LiveMatchStateDto>.Fail($"{pName} is already OUT (Wicket: {alreadyDismissed.Dismissal}, {alreadyDismissed.Runs} runs) and cannot bat again in this innings.");
            }

            var notOuts = inn.BattingPerformances.Where(b => b.IsNotOut).OrderBy(b => b.BattingPosition).ToList();
            bool isStrikerSlot = request.ReplacingPosition?.ToLower() == "striker";

            // 2. Validation: Prevent selecting batsman who is already active at the other position
            var otherActive = isStrikerSlot ? notOuts.Skip(1).FirstOrDefault() : notOuts.FirstOrDefault();
            if (otherActive != null && otherActive.PlayerId == request.IncomingPlayerId)
            {
                var p = await _uow.Repository<Player>().Query(asNoTracking: true).FirstOrDefaultAsync(pl => pl.Id == request.IncomingPlayerId, ct);
                string pName = p?.DisplayName ?? "Selected player";
                return ApiResponse<LiveMatchStateDto>.Fail($"{pName} is already batting on the pitch as {(isStrikerSlot ? "Non-Striker" : "Striker")}.");
            }
            
            if (isStrikerSlot)
            {
                var currentStriker = notOuts.FirstOrDefault();
                if (currentStriker != null)
                {
                    currentStriker.PlayerId = request.IncomingPlayerId;
                }
                else
                {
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
            }
            else // NonStriker
            {
                var currentNonStriker = notOuts.Skip(1).FirstOrDefault();
                if (currentNonStriker != null)
                {
                    currentNonStriker.PlayerId = request.IncomingPlayerId;
                }
                else
                {
                    int nextPos = (notOuts.FirstOrDefault()?.BattingPosition ?? 0) + 1;
                    if (nextPos <= 1) nextPos = 2;
                    await _uow.Repository<BattingPerformance>().AddAsync(new BattingPerformance
                    {
                        InningsId = inn.Id,
                        MatchId = match.Id,
                        PlayerId = request.IncomingPlayerId,
                        BattingPosition = nextPos,
                        IsNotOut = true,
                        Dismissal = "not out"
                    }, ct);
                }
            }

            await _uow.SaveChangesAsync(ct);
            return await GetLiveStateAsync(request.MatchId, ct);
        }

        public async Task<ApiResponse<LiveMatchStateDto>> SwapStrikeAsync(int matchId, int? userId = null, CancellationToken ct = default)
        {
            var match = await _uow.Repository<Match>().Query(asNoTracking: false)
                .Include(m => m.Innings).ThenInclude(i => i.BattingPerformances)
                .FirstOrDefaultAsync(m => m.Id == matchId, ct);

            if (match == null) return ApiResponse<LiveMatchStateDto>.Fail("Match not found.");

            if (match.Status == "Completed")
            {
                return ApiResponse<LiveMatchStateDto>.Fail("This match is completed and locked. Strike rotation is disabled.");
            }

            var currentInnings = match.Innings.OrderBy(i => i.InningsNumber).LastOrDefault(i => !i.IsCompleted) 
                ?? match.Innings.OrderBy(i => i.InningsNumber).LastOrDefault();

            if (currentInnings != null)
            {
                var notOutBatsmen = currentInnings.BattingPerformances.Where(b => b.IsNotOut).OrderBy(b => b.BattingPosition).ToList();
                if (notOutBatsmen.Count >= 2)
                {
                    int p1 = notOutBatsmen[0].BattingPosition;
                    int p2 = notOutBatsmen[1].BattingPosition;
                    if (p1 == p2) p2 = p1 + 1;
                    notOutBatsmen[0].BattingPosition = p2;
                    notOutBatsmen[1].BattingPosition = p1;
                    await _uow.SaveChangesAsync(ct);
                }
            }

            return await GetLiveStateAsync(matchId, ct);
        }

        public async Task<ApiResponse<LiveMatchStateDto>> UndoLastBallAsync(int matchId, int? userId = null, CancellationToken ct = default)
        {
            var match = await _uow.Repository<Match>().Query(asNoTracking: false)
                .Include(m => m.Innings).ThenInclude(i => i.BallByBalls)
                .Include(m => m.Innings).ThenInclude(i => i.BattingPerformances)
                .Include(m => m.Innings).ThenInclude(i => i.BowlingPerformances)
                .FirstOrDefaultAsync(m => m.Id == matchId, ct);

            if (match == null) return ApiResponse<LiveMatchStateDto>.Fail("Match not found.");

            if (match.Status == "Completed")
            {
                return ApiResponse<LiveMatchStateDto>.Fail("This match is completed and locked. Undo is disabled.");
            }

            var currentInnings = match.Innings.OrderBy(i => i.InningsNumber).LastOrDefault(i => !i.IsCompleted) 
                ?? match.Innings.OrderBy(i => i.InningsNumber).LastOrDefault();

            if (currentInnings == null || !currentInnings.BallByBalls.Any())
            {
                return ApiResponse<LiveMatchStateDto>.Fail("No balls recorded to undo.");
            }

            var lastBall = currentInnings.BallByBalls.OrderByDescending(b => b.Id).First();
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

            // Rollback batsman
            var batsman = currentInnings.BattingPerformances.FirstOrDefault(b => b.PlayerId == lastBall.BatsmanId);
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
            var bowler = currentInnings.BowlingPerformances.FirstOrDefault(b => b.PlayerId == lastBall.BowlerId);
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
            await _uow.SaveChangesAsync(ct);

            return await GetLiveStateAsync(matchId, ct);
        }

        public async Task<ApiResponse<LiveMatchStateDto>> EndInningsAsync(EndInningsDto request, int? userId = null, CancellationToken ct = default)
        {
            var match = await _uow.Repository<Match>().Query(asNoTracking: false)
                .Include(m => m.Innings).ThenInclude(i => i.BattingPerformances)
                .Include(m => m.Innings).ThenInclude(i => i.BowlingPerformances)
                .Include(m => m.Team1)
                .Include(m => m.Team2)
                .FirstOrDefaultAsync(m => m.Id == request.MatchId, ct);

            if (match == null) return ApiResponse<LiveMatchStateDto>.Fail("Match not found.");

            if (match.Status == "Completed")
            {
                return ApiResponse<LiveMatchStateDto>.Fail("This match is completed and locked. Innings cannot be changed.");
            }

            var inn1 = match.Innings.FirstOrDefault(i => i.InningsNumber == request.InningsNumber);
            if (inn1 != null)
            {
                inn1.IsCompleted = true;
            }

            if (request.InningsNumber == 1)
            {
                match.CurrentInningsNumber = 2;
                match.TargetRuns = (inn1?.TotalRuns ?? 0) + 1;

                var inn2 = match.Innings.FirstOrDefault(i => i.InningsNumber == 2);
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
                    var existingStriker = inn2.BattingPerformances.FirstOrDefault(b => b.PlayerId == request.NextStrikerId.Value);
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
                    var existingNonStriker = inn2.BattingPerformances.FirstOrDefault(b => b.PlayerId == request.NextNonStrikerId.Value);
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
                    var existingBowler = inn2.BowlingPerformances.FirstOrDefault(b => b.PlayerId == request.NextOpeningBowlerId.Value);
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
            var match = await _uow.Repository<Match>().Query(asNoTracking: false)
                .Include(m => m.Innings)
                .Include(m => m.Team1)
                .Include(m => m.Team2)
                .Include(m => m.WinnerTeam)
                .Include(m => m.PlayerOfMatch)
                .FirstOrDefaultAsync(m => m.Id == request.MatchId, ct);

            if (match == null) return ApiResponse<MatchDto>.Fail("Match not found.");

            match.Status = "Completed";
            if (request.WinnerTeamId.HasValue) match.WinnerTeamId = request.WinnerTeamId.Value;
            if (!string.IsNullOrWhiteSpace(request.ResultSummary)) match.ResultSummary = request.ResultSummary.Trim();
            if (request.PlayerOfMatchId.HasValue) match.PlayerOfMatchId = request.PlayerOfMatchId.Value;

            foreach (var inn in match.Innings)
            {
                inn.IsCompleted = true;
            }

            await _uow.SaveChangesAsync(ct);
            await _auditLog.LogActionAsync(userId, "CompleteMatch", "Match", match.Id.ToString(), null, $"Match completed: {match.ResultSummary}", null, ct);

            return ApiResponse<MatchDto>.Ok(new MatchDto
            {
                Id = match.Id,
                MatchType = match.MatchType,
                Team1Id = match.Team1Id,
                Team1Name = match.Team1.TeamName,
                Team2Id = match.Team2Id,
                Team2Name = match.Team2.TeamName,
                Status = match.Status,
                WinnerTeamId = match.WinnerTeamId,
                WinnerTeamName = match.WinnerTeam?.TeamName,
                ResultSummary = match.ResultSummary,
                PlayerOfMatchName = match.PlayerOfMatch?.DisplayName
            }, "Match successfully finalized.");
        }

        public async Task<ApiResponse<MatchReportDto>> GetMatchReportAsync(int matchId, CancellationToken ct = default)
        {
            var match = await _uow.Repository<Match>().Query(asNoTracking: true)
                .Include(m => m.Tournament)
                .Include(m => m.Team1)
                .Include(m => m.Team2)
                .Include(m => m.WinnerTeam)
                .Include(m => m.PlayerOfMatch)
                .Include(m => m.Innings).ThenInclude(i => i.BattingTeam)
                .Include(m => m.Innings).ThenInclude(i => i.BowlingTeam)
                .Include(m => m.Innings).ThenInclude(i => i.BattingPerformances).ThenInclude(b => b.Player)
                .Include(m => m.Innings).ThenInclude(i => i.BattingPerformances).ThenInclude(b => b.Bowler)
                .Include(m => m.Innings).ThenInclude(i => i.BattingPerformances).ThenInclude(b => b.Fielder)
                .Include(m => m.Innings).ThenInclude(i => i.BowlingPerformances).ThenInclude(b => b.Player)
                .Include(m => m.Innings).ThenInclude(i => i.BallByBalls).ThenInclude(bb => bb.Batsman)
                .Include(m => m.Innings).ThenInclude(i => i.BallByBalls).ThenInclude(bb => bb.Bowler)
                .Include(m => m.Innings).ThenInclude(i => i.Partnerships)
                .FirstOrDefaultAsync(m => m.Id == matchId, ct);

            if (match == null) return ApiResponse<MatchReportDto>.Fail("Match not found.");

            // Innings summaries
            var inningsSummaries = new List<InningsSummaryReportDto>();
            foreach (var inn in match.Innings.OrderBy(i => i.InningsNumber))
            {
                var topBat = inn.BattingPerformances.OrderByDescending(b => b.Runs).ThenByDescending(b => b.StrikeRate).FirstOrDefault();
                var topBowl = inn.BowlingPerformances.OrderByDescending(b => b.Wickets).ThenBy(b => b.RunsConceded).FirstOrDefault();

                int totalFours = inn.BattingPerformances.Sum(b => b.Fours);
                int totalSixes = inn.BattingPerformances.Sum(b => b.Sixes);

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
                    TotalRuns = inn.TotalRuns,
                    Wickets = inn.Wickets,
                    Overs = inn.Overs,
                    RunRate = inn.Overs > 0 ? Math.Round(inn.TotalRuns / Math.Max(0.1m, inn.Overs), 2) : 0,
                    Fours = totalFours,
                    Sixes = totalSixes,
                    Extras = inn.Extras,
                    TopBatsmanName = topBat?.Player?.DisplayName ?? "None",
                    TopBatsmanScore = topBat != null ? $"{topBat.Runs} ({topBat.Balls}b, {topBat.Fours}x4, {topBat.Sixes}x6)" : "-",
                    TopBowlerName = topBowl?.Player?.DisplayName ?? "None",
                    TopBowlerFigures = topBowl != null ? $"{topBowl.Wickets}/{topBowl.RunsConceded} ({topBowl.Overs:0.1} ov)" : "-"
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
            var playerMap = new Dictionary<int, Player>();
            var battingMap = new Dictionary<int, (int runs, int balls, int fours, int sixes, bool isNotOut, string dismissal, int teamId, string teamName, string teamShort)>();
            var bowlingMap = new Dictionary<int, (decimal overs, int maidens, int runsConceded, int wickets, int dotBalls, decimal econ, int teamId, string teamName, string teamShort)>();
            var fieldingMap = new Dictionary<int, (int catches, int stumpings, int runOuts, int teamId, string teamName, string teamShort)>();

            foreach (var inn in match.Innings)
            {
                // Batting
                foreach (var b in inn.BattingPerformances)
                {
                    if (b.Player != null && !playerMap.ContainsKey(b.PlayerId))
                    {
                        playerMap[b.PlayerId] = b.Player;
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
                        if (b.Fielder != null && !playerMap.ContainsKey(fId))
                        {
                            playerMap[fId] = b.Fielder;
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
                    if (bw.Player != null && !playerMap.ContainsKey(bw.PlayerId))
                    {
                        playerMap[bw.PlayerId] = bw.Player;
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
            var allPlayerIds = playerMap.Keys.Union(battingMap.Keys).Union(bowlingMap.Keys).Union(fieldingMap.Keys).Distinct();

            foreach (var pId in allPlayerIds)
            {
                var player = playerMap.ContainsKey(pId) ? playerMap[pId] : null;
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

                    bowlSummary = $"{bowl.wickets}/{bowl.runsConceded} ({bowl.overs:0.1} ov, {bowl.dotBalls} dots, Econ {bowl.econ})";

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
                    SecondaryStat = $"Overs: {bwStat.overs:0.1} | Econ: {bwStat.econ} | Dot Balls: {bwStat.dotBalls}",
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

            var report = new MatchReportDto
            {
                MatchId = match.Id,
                MatchTitle = $"{match.Team1?.ShortName ?? "Team 1"} vs {match.Team2?.ShortName ?? "Team 2"}",
                MatchType = match.MatchType,
                MatchNumber = match.MatchNumber,
                TournamentName = match.Tournament?.TournamentName,
                Venue = match.Venue,
                City = match.City,
                MatchDate = match.MatchDate,
                Status = match.Status,
                IsLocked = match.Status == "Completed",
                WinnerTeamId = match.WinnerTeamId,
                WinnerTeamName = match.WinnerTeam?.TeamName,
                ResultSummary = match.ResultSummary,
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
