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
    public class TournamentService : ITournamentService
    {
        private readonly IUnitOfWork _uow;
        private readonly IAuditLogService _auditLog;

        public TournamentService(IUnitOfWork uow, IAuditLogService auditLog)
        {
            _uow = uow;
            _auditLog = auditLog;
        }

        public async Task<ApiResponse<PagedResponse<TournamentDto>>> GetTournamentsAsync(PaginationParams pagination, string? type, CancellationToken ct = default)
        {
            var query = _uow.Repository<Tournament>().Query(asNoTracking: true)
                .Include(t => t.Country)
                .Include(t => t.TournamentTeams)
                .Include(t => t.Matches)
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

            var allTournaments = await query
                .OrderByDescending(t => t.StartDate)
                .ToListAsync(ct);
            var totalCount = allTournaments.Count;
            var tournaments = allTournaments
                .Skip((pagination.PageNumber - 1) * pagination.PageSize)
                .Take(pagination.PageSize)
                .ToList();

            var dtos = tournaments.Select(t => new TournamentDto
            {
                Id = t.Id,
                TournamentName = t.TournamentName,
                ShortName = t.ShortName,
                TournamentType = t.TournamentType,
                Format = t.Format,
                CountryId = t.CountryId,
                CountryName = t.Country?.Name,
                StartDate = t.StartDate,
                EndDate = t.EndDate,
                Logo = t.Logo,
                Description = t.Description,
                Season = t.Season,
                IsActive = t.IsActive,
                TeamsCount = t.TournamentTeams.Count,
                MatchesCount = t.Matches.Count,
                TeamIds = t.TournamentTeams.Select(tt => tt.TeamId).ToList()
            }).ToList();

            return ApiResponse<PagedResponse<TournamentDto>>.Ok(
                new PagedResponse<TournamentDto>(dtos, totalCount, pagination.PageNumber, pagination.PageSize)
            );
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

            return ApiResponse<List<PointsTableDto>>.Ok(sorted);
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
    }
}
