using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using CricketHeroes.Domain.Entities;
using CricketHeroes.Infrastructure.Data;

namespace CricketHeroes.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [AllowAnonymous]
    public class SyncController : ControllerBase
    {
        private readonly CricketHeroesDbContext _context;

        public SyncController(CricketHeroesDbContext context)
        {
            _context = context;
        }

        [HttpPost("auction-squads")]
        public async Task<IActionResult> SyncAuctionSquads([FromBody] AuctionSyncPayload payload, CancellationToken ct)
        {
            if (payload == null || string.IsNullOrWhiteSpace(payload.TournamentName))
            {
                return BadRequest(new { success = false, message = "Invalid tournament payload" });
            }

            // 1. Find or create Tournament
            var tournament = await _context.Tournaments
                .Include(t => t.TournamentTeams)
                .FirstOrDefaultAsync(t => t.TournamentName.ToLower() == payload.TournamentName.ToLower(), ct);

            if (tournament == null)
            {
                tournament = new Tournament
                {
                    TournamentName = payload.TournamentName,
                    ShortName = string.IsNullOrWhiteSpace(payload.ShortName) ? "LEAGUE" : payload.ShortName,
                    TournamentType = string.IsNullOrWhiteSpace(payload.TournamentType) ? "Franchise" : payload.TournamentType,
                    Format = string.IsNullOrWhiteSpace(payload.Format) ? "T20" : payload.Format,
                    Season = string.IsNullOrWhiteSpace(payload.Season) ? DateTime.UtcNow.Year.ToString() : payload.Season,
                    StartDate = payload.StartDate ?? DateTime.UtcNow,
                    Description = payload.Description ?? "Tournament synced from Cricket Auction Hub",
                    IsActive = true
                };
                await _context.Tournaments.AddAsync(tournament, ct);
                await _context.SaveChangesAsync(ct);
            }

            int teamsSyncedCount = 0;
            int playersSyncedCount = 0;

            // Default India Country for local clubs
            var defaultCountry = await _context.Countries.FirstOrDefaultAsync(c => c.CountryName == "India", ct);
            if (defaultCountry == null)
            {
                defaultCountry = new Country { CountryName = "India", ShortCode = "IND" };
                await _context.Countries.AddAsync(defaultCountry, ct);
                await _context.SaveChangesAsync(ct);
            }

            foreach (var teamData in payload.Teams)
            {
                if (string.IsNullOrWhiteSpace(teamData.TeamName)) continue;

                // 2. Find or create Team
                var team = await _context.Teams
                    .FirstOrDefaultAsync(t => t.TeamName.ToLower() == teamData.TeamName.ToLower() ||
                                             (!string.IsNullOrEmpty(teamData.ShortName) && t.ShortName.ToLower() == teamData.ShortName.ToLower()), ct);

                if (team == null)
                {
                    team = new Team
                    {
                        TeamName = teamData.TeamName,
                        ShortName = string.IsNullOrWhiteSpace(teamData.ShortName) ? teamData.TeamName.Substring(0, Math.Min(3, teamData.TeamName.Length)).ToUpper() : teamData.ShortName,
                        TeamLogo = string.IsNullOrWhiteSpace(teamData.TeamLogo) ? "https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=150" : teamData.TeamLogo,
                        TeamType = string.IsNullOrWhiteSpace(teamData.TeamType) ? "Franchise" : teamData.TeamType,
                        HomeGround = teamData.HomeGround,
                        CountryId = defaultCountry.Id,
                        IsActive = true
                    };
                    await _context.Teams.AddAsync(team, ct);
                    await _context.SaveChangesAsync(ct);
                }

                // 3. Link Tournament to Team
                var tourneyTeamExists = await _context.TournamentTeams.AnyAsync(tt => tt.TournamentId == tournament.Id && tt.TeamId == team.Id, ct);
                if (!tourneyTeamExists)
                {
                    await _context.TournamentTeams.AddAsync(new TournamentTeam
                    {
                        TournamentId = tournament.Id,
                        TeamId = team.Id,
                        GroupName = "Group A",
                        Points = 0,
                        MatchesPlayed = 0,
                        Won = 0,
                        Lost = 0,
                        NetRunRate = 0.0m
                    }, ct);
                    await _context.SaveChangesAsync(ct);
                }

                teamsSyncedCount++;

                // 4. Create / Update Players and Squad links
                foreach (var playerData in teamData.Squad)
                {
                    if (string.IsNullOrWhiteSpace(playerData.DisplayName)) continue;

                    var player = await _context.Players
                        .FirstOrDefaultAsync(p => p.DisplayName.ToLower() == playerData.DisplayName.ToLower(), ct);

                    if (player == null)
                    {
                        player = new Player
                        {
                            FullName = string.IsNullOrWhiteSpace(playerData.FullName) ? playerData.DisplayName : playerData.FullName,
                            DisplayName = playerData.DisplayName,
                            ShortName = playerData.DisplayName,
                            PlayingRole = string.IsNullOrWhiteSpace(playerData.PlayingRole) ? "AllRounder" : playerData.PlayingRole,
                            BattingStyle = string.IsNullOrWhiteSpace(playerData.BattingStyle) ? "Right-arm Bat" : playerData.BattingStyle,
                            BowlingStyle = string.IsNullOrWhiteSpace(playerData.BowlingStyle) ? "Right-arm Medium" : playerData.BowlingStyle,
                            CountryId = defaultCountry.Id,
                            CurrentTeamId = team.Id,
                            JerseyNumber = playerData.JerseyNumber,
                            ProfileImage = string.IsNullOrWhiteSpace(playerData.ProfileImage) ? "https://images.unsplash.com/photo-1534447677768-be436bb09401?w=150" : playerData.ProfileImage,
                            IsActive = true
                        };
                        await _context.Players.AddAsync(player, ct);
                        await _context.SaveChangesAsync(ct);

                        // Initial HeroScore
                        await _context.HeroScores.AddAsync(new HeroScore
                        {
                            PlayerId = player.Id,
                            TotalScore = 75.0m,
                            PerformanceScore = 75.0m,
                            ConsistencyScore = 70.0m,
                            RecentFormScore = 75.0m,
                            MatchImpactScore = 72.0m,
                            AwardsScore = 70.0m,
                            BigMatchImpactScore = 75.0m,
                            PerformanceLevel = "Elite",
                            RecentForm = "Steady",
                            CareerImpact = "Key Performer",
                            LastCalculatedAt = DateTime.UtcNow
                        }, ct);
                        await _context.SaveChangesAsync(ct);
                    }
                    else
                    {
                        player.CurrentTeamId = team.Id;
                        if (playerData.JerseyNumber.HasValue) player.JerseyNumber = playerData.JerseyNumber;
                        _context.Players.Update(player);
                        await _context.SaveChangesAsync(ct);
                    }

                    // Link Player to Team
                    var playerTeamExists = await _context.PlayerTeams.AnyAsync(pt => pt.PlayerId == player.Id && pt.TeamId == team.Id, ct);
                    if (!playerTeamExists)
                    {
                        await _context.PlayerTeams.AddAsync(new PlayerTeam
                        {
                            PlayerId = player.Id,
                            TeamId = team.Id,
                            StartDate = DateTime.UtcNow,
                            IsCurrentTeam = true
                        }, ct);
                        await _context.SaveChangesAsync(ct);
                    }

                    playersSyncedCount++;
                }
            }

            return Ok(new
            {
                success = true,
                message = $"Successfully synchronized tournament '{tournament.TournamentName}' with {teamsSyncedCount} teams and {playersSyncedCount} players.",
                tournamentId = tournament.Id,
                teamsCount = teamsSyncedCount,
                playersCount = playersSyncedCount
            });
        }
    }

    public class AuctionSyncPayload
    {
        public string TournamentName { get; set; } = string.Empty;
        public string? ShortName { get; set; }
        public string? TournamentType { get; set; }
        public string? Format { get; set; }
        public string? Season { get; set; }
        public DateTime? StartDate { get; set; }
        public string? Description { get; set; }
        public List<SyncTeamItem> Teams { get; set; } = new List<SyncTeamItem>();
    }

    public class SyncTeamItem
    {
        public string TeamName { get; set; } = string.Empty;
        public string? ShortName { get; set; }
        public string? TeamLogo { get; set; }
        public string? OwnerName { get; set; }
        public string? HomeGround { get; set; }
        public string? TeamType { get; set; }
        public List<SyncSquadItem> Squad { get; set; } = new List<SyncSquadItem>();
    }

    public class SyncSquadItem
    {
        public string? FullName { get; set; }
        public string DisplayName { get; set; } = string.Empty;
        public string? PlayingRole { get; set; }
        public string? BattingStyle { get; set; }
        public string? BowlingStyle { get; set; }
        public string? Country { get; set; }
        public string? ProfileImage { get; set; }
        public int? JerseyNumber { get; set; }
        public decimal? BoughtPrice { get; set; }
    }
}
