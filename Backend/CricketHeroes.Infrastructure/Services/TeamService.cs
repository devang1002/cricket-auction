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
    public class TeamService : ITeamService
    {
        private readonly IUnitOfWork _uow;
        private readonly IAuditLogService _auditLog;

        public TeamService(IUnitOfWork uow, IAuditLogService auditLog)
        {
            _uow = uow;
            _auditLog = auditLog;
        }

        public async Task<ApiResponse<PagedResponse<TeamDto>>> GetTeamsAsync(PaginationParams pagination, string? teamType, int? countryId, int? tournamentId = null, CancellationToken ct = default)
        {
            var query = _uow.Repository<Team>().Query(asNoTracking: true)
                .Include(t => t.Country)
                .Include(t => t.PlayerTeams)
                .Include(t => t.MatchesAsTeam1)
                .Include(t => t.MatchesAsTeam2)
                .Where(t => t.IsActive);

            if (!string.IsNullOrWhiteSpace(pagination.Search))
            {
                var s = pagination.Search.Trim().ToLower();
                query = query.Where(t => t.TeamName.ToLower().Contains(s) || t.ShortName.ToLower().Contains(s));
            }

            if (!string.IsNullOrWhiteSpace(teamType) && teamType != "ALL")
            {
                query = query.Where(t => t.TeamType == teamType);
            }

            if (countryId.HasValue && countryId.Value > 0)
            {
                query = query.Where(t => t.CountryId == countryId.Value);
            }

            if (tournamentId.HasValue && tournamentId.Value > 0)
            {
                var tourneyTeams = await _uow.Repository<TournamentTeam>().Query(asNoTracking: true)
                    .Where(tt => tt.TournamentId == tournamentId.Value)
                    .Select(tt => tt.TeamId)
                    .ToListAsync(ct);
                query = query.Where(t => tourneyTeams.Contains(t.Id));
            }

            var totalCount = await query.CountAsync(ct);
            var teams = await query
                .OrderBy(t => t.TeamName)
                .Skip((pagination.PageNumber - 1) * pagination.PageSize)
                .Take(pagination.PageSize)
                .ToListAsync(ct);

            var pageTeamIds = teams.Select(t => t.Id).ToList();

            var playersByTeam = (await _uow.Repository<PlayerTeam>().Query(asNoTracking: true)
                .Where(pt => pageTeamIds.Contains(pt.TeamId))
                .ToListAsync(ct))
                .GroupBy(pt => pt.TeamId)
                .ToDictionary(g => g.Key, g => g.Count());

            var matchesCountByTeam = (await _uow.Repository<Match>().Query(asNoTracking: true)
                .Where(m => pageTeamIds.Contains(m.Team1Id) || pageTeamIds.Contains(m.Team2Id))
                .ToListAsync(ct))
                .SelectMany(m => new[] { m.Team1Id, m.Team2Id })
                .Where(tid => pageTeamIds.Contains(tid))
                .GroupBy(tid => tid)
                .ToDictionary(g => g.Key, g => g.Count());

            var dtos = teams.Select(t =>
            {
                var pCount = playersByTeam.TryGetValue(t.Id, out var count) ? count : 0;
                return new TeamDto
                {
                    Id = t.Id,
                    TeamName = t.TeamName,
                    ShortName = t.ShortName,
                    CountryId = t.CountryId,
                    CountryName = t.Country?.Name,
                    CountryFlagImage = t.Country?.FlagImage,
                    TeamLogo = t.TeamLogo,
                    BannerImage = t.BannerImage,
                    TeamType = t.TeamType,
                    FoundedYear = t.FoundedYear,
                    Captain = pCount > 0 ? t.Captain : null,
                    Coach = t.Coach,
                    HomeGround = t.HomeGround,
                    Description = t.Description,
                    IsActive = t.IsActive,
                    PlayersCount = pCount,
                    MatchesCount = matchesCountByTeam.TryGetValue(t.Id, out var mCount) ? mCount : 0,
                    Playing11Ids = pCount > 0 ? (t.Playing11PlayerIds ?? new List<int>()) : new List<int>()
                };
            }).ToList();

            return ApiResponse<PagedResponse<TeamDto>>.Ok(
                new PagedResponse<TeamDto>(dtos, totalCount, pagination.PageNumber, pagination.PageSize)
            );
        }

        public async Task<ApiResponse<TeamDetailDto>> GetTeamByIdAsync(int id, CancellationToken ct = default)
        {
            var team = await _uow.Repository<Team>().Query(asNoTracking: true)
                .Include(t => t.Country)
                .FirstOrDefaultAsync(t => t.Id == id, ct);

            if (team == null)
            {
                return ApiResponse<TeamDetailDto>.Fail("Team not found.");
            }

            var playerIdsInTeam = await _uow.Repository<PlayerTeam>().Query(asNoTracking: true)
                .Where(pt => pt.TeamId == id)
                .Select(pt => pt.PlayerId)
                .ToListAsync(ct);

            var players = await _uow.Repository<Player>().Query(asNoTracking: true)
                .Include(p => p.Country)
                .Include(p => p.HeroScore)
                .Include(p => p.CareerStats)
                .Where(p => p.IsActive && (p.CurrentTeamId == id || playerIdsInTeam.Contains(p.Id)))
                .ToListAsync(ct);

            var squad = players.Select(p => new PlayerDto
            {
                Id = p.Id,
                FullName = p.FullName,
                ShortName = p.ShortName,
                DisplayName = p.DisplayName,
                CountryId = p.CountryId,
                CountryName = p.Country?.Name,
                CountryFlagImage = p.Country?.FlagImage,
                Nationality = p.Nationality,
                ProfileImage = p.ProfileImage,
                BannerImage = p.BannerImage,
                PlayingRole = p.PlayingRole,
                BattingStyle = p.BattingStyle,
                BowlingStyle = p.BowlingStyle,
                JerseyNumber = p.JerseyNumber,
                DateOfBirth = p.DateOfBirth,
                IsActive = p.IsActive,
                IsRetired = p.IsRetired,
                Biography = p.Biography,
                TotalMatches = p.CareerStats.Sum(s => s.Matches),
                TotalRuns = p.CareerStats.Sum(s => s.Runs),
                TotalWickets = p.CareerStats.Sum(s => s.Wickets),
                TotalHundreds = p.CareerStats.Sum(s => s.Hundreds),
                TotalFifties = p.CareerStats.Sum(s => s.Fifties),
                HeroScore = p.HeroScore?.TotalScore ?? 50.0m,
                PerformanceLevel = p.HeroScore?.PerformanceLevel ?? "Standard",
                RecentForm = p.HeroScore?.RecentForm ?? "Steady",
                CurrentTeamId = p.CurrentTeamId,
                CurrentTeamName = team.TeamName,
                TeamIds = new List<int> { id },
                IsPlaying11 = team.Playing11PlayerIds != null && team.Playing11PlayerIds.Contains(p.Id)
            }).ToList();

            var matches = await _uow.Repository<Match>().Query(asNoTracking: true)
                .Include(m => m.Team1)
                .Include(m => m.Team2)
                .Include(m => m.Tournament)
                .Where(m => m.Team1Id == id || m.Team2Id == id)
                .OrderByDescending(m => m.MatchDate)
                .Take(10)
                .ToListAsync(ct);

            var recentMatches = matches.Where(m => m.Status == "Completed").Select(m => new MatchDto
            {
                Id = m.Id,
                TournamentName = m.Tournament?.TournamentName,
                MatchType = m.MatchType,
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
                WinnerTeamId = m.WinnerTeamId
            }).ToList();

            var upcomingMatches = matches.Where(m => m.Status == "Upcoming").Select(m => new MatchDto
            {
                Id = m.Id,
                TournamentName = m.Tournament?.TournamentName,
                MatchType = m.MatchType,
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
                StartTime = m.StartTime,
                Status = m.Status
            }).ToList();

            var detail = new TeamDetailDto
            {
                Id = team.Id,
                TeamName = team.TeamName,
                ShortName = team.ShortName,
                CountryId = team.CountryId,
                CountryName = team.Country?.Name,
                CountryFlagImage = team.Country?.FlagImage,
                TeamLogo = team.TeamLogo,
                BannerImage = team.BannerImage,
                TeamType = team.TeamType,
                FoundedYear = team.FoundedYear,
                Captain = squad.Count > 0 ? team.Captain : null,
                Coach = team.Coach,
                HomeGround = team.HomeGround,
                Description = team.Description,
                IsActive = team.IsActive,
                PlayersCount = squad.Count,
                MatchesCount = recentMatches.Count + upcomingMatches.Count,
                WinsCount = recentMatches.Count(m => m.WinnerTeamId == id),
                Squad = squad,
                Playing11Ids = squad.Count > 0
                    ? (team.Playing11PlayerIds ?? new List<int>()).Where(pid => squad.Any(s => s.Id == pid)).ToList()
                    : new List<int>(),
                RecentMatches = recentMatches,
                UpcomingMatches = upcomingMatches
            };

            return ApiResponse<TeamDetailDto>.Ok(detail);
        }

        public async Task<ApiResponse<TeamDto>> CreateTeamAsync(CreateTeamDto request, int? userId = null, CancellationToken ct = default)
        {
            var team = new Team
            {
                TeamName = request.TeamName.Trim(),
                ShortName = request.ShortName.Trim().ToUpper(),
                CountryId = request.CountryId,
                TeamLogo = request.TeamLogo,
                BannerImage = request.BannerImage,
                TeamType = request.TeamType,
                FoundedYear = request.FoundedYear,
                Captain = request.Captain,
                Coach = request.Coach,
                HomeGround = request.HomeGround,
                Description = request.Description,
                IsActive = request.IsActive,
                CreatedAt = DateTime.UtcNow
            };

            await _uow.Repository<Team>().AddAsync(team, ct);
            await _uow.SaveChangesAsync(ct);

            await _auditLog.LogActionAsync(userId, "Create", "Team", team.Id.ToString(), null, $"Created team {team.TeamName}", null, ct);

            return ApiResponse<TeamDto>.Ok(new TeamDto
            {
                Id = team.Id,
                TeamName = team.TeamName,
                ShortName = team.ShortName,
                TeamType = team.TeamType,
                IsActive = team.IsActive
            }, "Team created successfully");
        }

        public async Task<ApiResponse<TeamDto>> UpdateTeamAsync(int id, UpdateTeamDto request, int? userId = null, CancellationToken ct = default)
        {
            var team = await _uow.Repository<Team>().Query(asNoTracking: false).FirstOrDefaultAsync(t => t.Id == id, ct);
            if (team == null)
            {
                return ApiResponse<TeamDto>.Fail("Team not found.");
            }

            team.TeamName = request.TeamName.Trim();
            team.ShortName = request.ShortName.Trim().ToUpper();
            team.CountryId = request.CountryId;
            team.TeamLogo = request.TeamLogo;
            team.BannerImage = request.BannerImage;
            team.TeamType = request.TeamType;
            team.FoundedYear = request.FoundedYear;
            team.Captain = request.Captain;
            team.Coach = request.Coach;
            team.HomeGround = request.HomeGround;
            team.Description = request.Description;
            team.IsActive = request.IsActive;
            team.UpdatedAt = DateTime.UtcNow;

            await _uow.SaveChangesAsync(ct);

            await _auditLog.LogActionAsync(userId, "Update", "Team", team.Id.ToString(), null, $"Updated team {team.TeamName}", null, ct);

            return ApiResponse<TeamDto>.Ok(new TeamDto
            {
                Id = team.Id,
                TeamName = team.TeamName,
                ShortName = team.ShortName,
                TeamType = team.TeamType,
                IsActive = team.IsActive
            }, "Team updated successfully");
        }

        public async Task<ApiResponse<bool>> DeleteTeamAsync(int id, int? userId = null, CancellationToken ct = default)
        {
            var team = await _uow.Repository<Team>().Query(asNoTracking: false).FirstOrDefaultAsync(t => t.Id == id, ct);
            if (team == null)
            {
                return ApiResponse<bool>.Fail("Team not found.");
            }

            _uow.Repository<Team>().Remove(team);
            await _uow.SaveChangesAsync(ct);

            await _auditLog.LogActionAsync(userId, "Delete", "Team", id.ToString(), null, $"Deleted team {team.TeamName}", null, ct);

            return ApiResponse<bool>.Ok(true, "Team deleted successfully.");
        }

        public async Task<ApiResponse<bool>> AddPlayerToTeamAsync(int teamId, int playerId, CancellationToken ct = default)
        {
            var existing = await _uow.Repository<PlayerTeam>().Query(asNoTracking: false)
                .FirstOrDefaultAsync(pt => pt.TeamId == teamId && pt.PlayerId == playerId, ct);

            if (existing != null)
            {
                return ApiResponse<bool>.Ok(true, "Player is already in team.");
            }

            var playerTeam = new PlayerTeam
            {
                TeamId = teamId,
                PlayerId = playerId,
                StartDate = DateTime.UtcNow,
                IsCurrentTeam = true
            };

            await _uow.Repository<PlayerTeam>().AddAsync(playerTeam, ct);

            var player = await _uow.Repository<Player>().Query(asNoTracking: false)
                .FirstOrDefaultAsync(p => p.Id == playerId, ct);
            if (player != null)
            {
                player.CurrentTeamId = teamId;
                _uow.Repository<Player>().Update(player);
            }

            await _uow.SaveChangesAsync(ct);

            return ApiResponse<bool>.Ok(true, "Player added to team successfully.");
        }

        public async Task<ApiResponse<bool>> RemovePlayerFromTeamAsync(int teamId, int playerId, CancellationToken ct = default)
        {
            var existing = await _uow.Repository<PlayerTeam>().Query(asNoTracking: false)
                .FirstOrDefaultAsync(pt => pt.TeamId == teamId && pt.PlayerId == playerId, ct);

            if (existing != null)
            {
                _uow.Repository<PlayerTeam>().Remove(existing);

                var player = await _uow.Repository<Player>().Query(asNoTracking: false)
                    .FirstOrDefaultAsync(p => p.Id == playerId, ct);
                if (player != null && player.CurrentTeamId == teamId)
                {
                    player.CurrentTeamId = null;
                    _uow.Repository<Player>().Update(player);
                }

                await _uow.SaveChangesAsync(ct);
            }

            return ApiResponse<bool>.Ok(true, "Player removed from team successfully.");
        }

        public async Task<ApiResponse<List<int>>> SetPlaying11Async(int teamId, List<int> playerIds, CancellationToken ct = default)
        {
            var team = await _uow.Repository<Team>().Query(asNoTracking: false).FirstOrDefaultAsync(t => t.Id == teamId, ct);
            if (team == null)
            {
                return ApiResponse<List<int>>.Fail("Team not found.");
            }

            var cleanIds = playerIds.Distinct().ToList();
            team.Playing11PlayerIds = cleanIds;
            team.UpdatedAt = DateTime.UtcNow;

            var playerTeams = await _uow.Repository<PlayerTeam>().Query(asNoTracking: false)
                .Where(pt => pt.TeamId == teamId)
                .ToListAsync(ct);

            foreach (var pt in playerTeams)
            {
                pt.IsPlaying11 = cleanIds.Contains(pt.PlayerId);
            }

            await _uow.SaveChangesAsync(ct);
            return ApiResponse<List<int>>.Ok(cleanIds, "Playing 11 updated successfully.");
        }
    }
}
