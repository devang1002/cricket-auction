using System.Collections.Generic;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using CricketHeroes.Application.Common;
using CricketHeroes.Application.DTOs;
using CricketHeroes.Application.Interfaces;

namespace CricketHeroes.API.Controllers
{
    internal static class ControllerClaimsExtensions
    {
        public static (int? UserId, string? UserName) GetUserInfo(this ClaimsPrincipal user)
        {
            var userIdStr = user.FindFirstValue(ClaimTypes.NameIdentifier)
                ?? user.FindFirstValue(JwtRegisteredClaimNames.Sub)
                ?? user.FindFirstValue("sub")
                ?? user.FindFirstValue("id");

            int? userId = null;
            if (int.TryParse(userIdStr, out int uid))
            {
                userId = uid;
            }

            var userName = user.FindFirstValue(ClaimTypes.Name)
                ?? user.FindFirstValue(JwtRegisteredClaimNames.UniqueName)
                ?? user.Identity?.Name;

            return (userId, userName);
        }
    }
    [ApiController]
    [Route("api/heroes/auth")]
    public class AuthController : ControllerBase
    {
        private readonly IAuthService _authService;

        public AuthController(IAuthService authService)
        {
            _authService = authService;
        }

        [HttpPost("register")]
        public async Task<IActionResult> Register([FromBody] RegisterDto request, CancellationToken ct)
        {
            var res = await _authService.RegisterAsync(request, ct);
            return res.Success ? Ok(res) : BadRequest(res);
        }

        [HttpPost("login")]
        public async Task<IActionResult> Login([FromBody] LoginDto request, CancellationToken ct)
        {
            var ip = HttpContext.Connection.RemoteIpAddress?.ToString();
            var res = await _authService.LoginAsync(request, ip, ct);
            return res.Success ? Ok(res) : Unauthorized(res);
        }

        [HttpPost("refresh-token")]
        public async Task<IActionResult> RefreshToken([FromBody] RefreshTokenDto request, CancellationToken ct)
        {
            var ip = HttpContext.Connection.RemoteIpAddress?.ToString();
            var res = await _authService.RefreshTokenAsync(request, ip, ct);
            return res.Success ? Ok(res) : Unauthorized(res);
        }

        [HttpPost("revoke")]
        public async Task<IActionResult> RevokeToken([FromBody] string refreshToken, CancellationToken ct)
        {
            var res = await _authService.RevokeTokenAsync(refreshToken, ct);
            return Ok(res);
        }

        [Authorize]
        [HttpPost("change-password")]
        public async Task<IActionResult> ChangePassword([FromBody] ChangePasswordDto request, CancellationToken ct)
        {
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (!int.TryParse(userIdStr, out int userId)) return Unauthorized();

            var res = await _authService.ChangePasswordAsync(userId, request, ct);
            return res.Success ? Ok(res) : BadRequest(res);
        }

        [Authorize]
        [HttpGet("me")]
        public async Task<IActionResult> GetMe(CancellationToken ct)
        {
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (!int.TryParse(userIdStr, out int userId)) return Unauthorized();

            var res = await _authService.GetCurrentUserAsync(userId, ct);
            return res.Success ? Ok(res) : NotFound(res);
        }
    }

    [ApiController]
    [Route("api/heroes/players")]
    public class PlayersController : ControllerBase
    {
        private readonly IPlayerService _playerService;

        public PlayersController(IPlayerService playerService)
        {
            _playerService = playerService;
        }

        [HttpGet]
        public async Task<IActionResult> GetPlayers([FromQuery] PaginationParams pagination, [FromQuery] string? role, [FromQuery] int? countryId, [FromQuery] bool? isRetired, [FromQuery] int? teamId, [FromQuery] bool? isActive, CancellationToken ct)
        {
            int? userId = null;
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (int.TryParse(userIdStr, out int uid)) userId = uid;

            var res = await _playerService.GetPlayersAsync(pagination, role, countryId, isRetired, teamId, isActive, userId, ct);
            return Ok(res);
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetPlayerById(int id, CancellationToken ct)
        {
            int? userId = null;
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (int.TryParse(userIdStr, out int uid)) userId = uid;

            var res = await _playerService.GetPlayerByIdAsync(id, userId, ct);
            return res.Success ? Ok(res) : NotFound(res);
        }

        [HttpPost]
        [Authorize]
        public async Task<IActionResult> CreatePlayer([FromBody] CreatePlayerDto request, CancellationToken ct)
        {
            int? userId = null;
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (int.TryParse(userIdStr, out int uid)) userId = uid;

            var res = await _playerService.CreatePlayerAsync(request, userId, ct);
            return res.Success ? Ok(res) : BadRequest(res);
        }

        [HttpPost("bulk")]
        [Authorize]
        public async Task<IActionResult> BulkCreatePlayers([FromBody] BulkCreatePlayersDto request, CancellationToken ct)
        {
            int? userId = null;
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (int.TryParse(userIdStr, out int uid)) userId = uid;

            var res = await _playerService.BulkCreatePlayersAsync(request, userId, ct);
            return res.Success ? Ok(res) : BadRequest(res);
        }

        [HttpPost("sync-stats")]
        [Authorize]
        public async Task<IActionResult> SyncPlayerStats(CancellationToken ct)
        {
            var res = await _playerService.SyncAllPlayerStatsAsync(ct);
            return Ok(res);
        }

        [HttpPut("{id}")]
        [Authorize(Roles = "SuperAdmin,Admin,ContentManager,Auctioneer,MatchOrganizer")]
        public async Task<IActionResult> UpdatePlayer(int id, [FromBody] UpdatePlayerDto request, CancellationToken ct)
        {
            int? userId = null;
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (int.TryParse(userIdStr, out int uid)) userId = uid;

            var res = await _playerService.UpdatePlayerAsync(id, request, userId, ct);
            return res.Success ? Ok(res) : BadRequest(res);
        }

        [HttpPatch("{id}/toggle-status")]
        [HttpPut("{id}/toggle-status")]
        [Authorize]
        public async Task<IActionResult> TogglePlayerStatus(int id, CancellationToken ct)
        {
            int? userId = null;
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (int.TryParse(userIdStr, out int uid)) userId = uid;

            var res = await _playerService.TogglePlayerActiveStatusAsync(id, userId, ct);
            return res.Success ? Ok(res) : BadRequest(res);
        }

        [HttpDelete("{id}")]
        [Authorize(Roles = "SuperAdmin,Admin")]
        public async Task<IActionResult> DeletePlayer(int id, CancellationToken ct)
        {
            int? userId = null;
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (int.TryParse(userIdStr, out int uid)) userId = uid;

            var res = await _playerService.DeletePlayerAsync(id, userId, ct);
            return res.Success ? Ok(res) : BadRequest(res);
        }

        [HttpPost("compare")]
        public async Task<IActionResult> ComparePlayers([FromBody] List<int> playerIds, CancellationToken ct)
        {
            var res = await _playerService.ComparePlayersAsync(playerIds, ct);
            return res.Success ? Ok(res) : BadRequest(res);
        }

        [HttpGet("countries")]
        public async Task<IActionResult> GetCountries(CancellationToken ct)
        {
            var res = await _playerService.GetCountriesAsync(ct);
            return Ok(res);
        }
    }

    [ApiController]
    [Route("api/heroes/teams")]
    public class TeamsController : ControllerBase
    {
        private readonly ITeamService _teamService;

        public TeamsController(ITeamService teamService)
        {
            _teamService = teamService;
        }

        [HttpGet]
        public async Task<IActionResult> GetTeams([FromQuery] PaginationParams pagination, [FromQuery] string? teamType, [FromQuery] int? countryId, [FromQuery] int? tournamentId, CancellationToken ct)
        {
            var res = await _teamService.GetTeamsAsync(pagination, teamType, countryId, tournamentId, ct);
            return Ok(res);
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetTeamById(int id, CancellationToken ct)
        {
            var res = await _teamService.GetTeamByIdAsync(id, ct);
            return res.Success ? Ok(res) : NotFound(res);
        }

        [HttpPost]
        [Authorize]
        public async Task<IActionResult> CreateTeam([FromBody] CreateTeamDto request, CancellationToken ct)
        {
            int? userId = null;
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (int.TryParse(userIdStr, out int uid)) userId = uid;

            var res = await _teamService.CreateTeamAsync(request, userId, ct);
            return res.Success ? Ok(res) : BadRequest(res);
        }

        [HttpPut("{id}")]
        [Authorize(Roles = "SuperAdmin,Admin,ContentManager,Auctioneer,MatchOrganizer")]
        public async Task<IActionResult> UpdateTeam(int id, [FromBody] UpdateTeamDto request, CancellationToken ct)
        {
            int? userId = null;
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (int.TryParse(userIdStr, out int uid)) userId = uid;

            var res = await _teamService.UpdateTeamAsync(id, request, userId, ct);
            return res.Success ? Ok(res) : BadRequest(res);
        }

        [HttpDelete("{id}")]
        [Authorize(Roles = "SuperAdmin,Admin")]
        public async Task<IActionResult> DeleteTeam(int id, CancellationToken ct)
        {
            int? userId = null;
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (int.TryParse(userIdStr, out int uid)) userId = uid;

            var res = await _teamService.DeleteTeamAsync(id, userId, ct);
            return res.Success ? Ok(res) : BadRequest(res);
        }
        [HttpPost("{id}/players/{playerId}")]
        [Authorize]
        public async Task<IActionResult> AddPlayerToTeam(int id, int playerId, CancellationToken ct)
        {
            var res = await _teamService.AddPlayerToTeamAsync(id, playerId, ct);
            return res.Success ? Ok(res) : BadRequest(res);
        }

        [HttpDelete("{id}/players/{playerId}")]
        [Authorize]
        public async Task<IActionResult> RemovePlayerFromTeam(int id, int playerId, CancellationToken ct)
        {
            var res = await _teamService.RemovePlayerFromTeamAsync(id, playerId, ct);
            return res.Success ? Ok(res) : BadRequest(res);
        }

        [HttpPut("{id}/playing11")]
        [Authorize]
        public async Task<IActionResult> SetPlaying11(int id, [FromBody] List<int> playerIds, CancellationToken ct)
        {
            var res = await _teamService.SetPlaying11Async(id, playerIds, ct);
            return res.Success ? Ok(res) : BadRequest(res);
        }
    }

    [ApiController]
    [Route("api/[controller]")]
    public class TournamentsController : ControllerBase
    {
        private readonly ITournamentService _tournamentService;

        public TournamentsController(ITournamentService tournamentService)
        {
            _tournamentService = tournamentService;
        }

        [HttpGet]
        public async Task<IActionResult> GetTournaments([FromQuery] PaginationParams pagination, [FromQuery] string? type, CancellationToken ct)
        {
            var res = await _tournamentService.GetTournamentsAsync(pagination, type, ct);
            return Ok(res);
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetTournamentById(int id, CancellationToken ct)
        {
            var res = await _tournamentService.GetTournamentByIdAsync(id, ct);
            return res.Success ? Ok(res) : NotFound(res);
        }

        [HttpPost]
        [Authorize]
        public async Task<IActionResult> CreateTournament([FromBody] CreateTournamentDto request, CancellationToken ct)
        {
            int? userId = null;
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (int.TryParse(userIdStr, out int uid)) userId = uid;

            var res = await _tournamentService.CreateTournamentAsync(request, userId, ct);
            return res.Success ? Ok(res) : BadRequest(res);
        }

        [HttpPut("{id}")]
        [Authorize]
        public async Task<IActionResult> UpdateTournament(int id, [FromBody] UpdateTournamentDto request, CancellationToken ct)
        {
            int? userId = null;
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (int.TryParse(userIdStr, out int uid)) userId = uid;

            var res = await _tournamentService.UpdateTournamentAsync(id, request, userId, ct);
            return res.Success ? Ok(res) : BadRequest(res);
        }

        [HttpDelete("{id}")]
        [Authorize]
        public async Task<IActionResult> DeleteTournament(int id, CancellationToken ct)
        {
            int? userId = null;
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (int.TryParse(userIdStr, out int uid)) userId = uid;

            var res = await _tournamentService.DeleteTournamentAsync(id, userId, ct);
            return res.Success ? Ok(res) : BadRequest(res);
        }

        [HttpGet("{id}/points-table")]
        public async Task<IActionResult> GetPointsTable(int id, CancellationToken ct)
        {
            var res = await _tournamentService.GetPointsTableAsync(id, ct);
            return Ok(res);
        }

        [HttpGet("{id}/report")]
        public async Task<IActionResult> GetTournamentReport(int id, CancellationToken ct)
        {
            var res = await _tournamentService.GetTournamentReportAsync(id, ct);
            return res.Success ? Ok(res) : NotFound(res);
        }

        [HttpPost("{id}/teams/{teamId}")]
        [Authorize]
        public async Task<IActionResult> AddTeamToTournament(int id, int teamId, [FromQuery] string? groupName, CancellationToken ct)
        {
            var res = await _tournamentService.AddTeamToTournamentAsync(id, teamId, groupName, ct);
            return res.Success ? Ok(res) : BadRequest(res);
        }

        [HttpDelete("{id}/teams/{teamId}")]
        [Authorize]
        public async Task<IActionResult> RemoveTeamFromTournament(int id, int teamId, CancellationToken ct)
        {
            var res = await _tournamentService.RemoveTeamFromTournamentAsync(id, teamId, ct);
            return res.Success ? Ok(res) : BadRequest(res);
        }
    }

    [ApiController]
    [Route("api/[controller]")]
    public class MatchesController : ControllerBase
    {
        private readonly IMatchService _matchService;

        public MatchesController(IMatchService matchService)
        {
            _matchService = matchService;
        }

        [HttpGet]
        public async Task<IActionResult> GetMatches([FromQuery] PaginationParams pagination, [FromQuery] int? tournamentId, [FromQuery] int? teamId, [FromQuery] string? status, [FromQuery] string? matchType, CancellationToken ct)
        {
            var res = await _matchService.GetMatchesAsync(pagination, tournamentId, teamId, status, matchType, ct);
            return Ok(res);
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetMatchScorecard(int id, CancellationToken ct)
        {
            var res = await _matchService.GetMatchScorecardAsync(id, ct);
            return res.Success ? Ok(res) : NotFound(res);
        }

        [HttpPost("auto-start")]
        public async Task<IActionResult> AutoStartMatches(CancellationToken ct)
        {
            var count = await _matchService.AutoStartScheduledMatchesAsync(ct);
            return Ok(new { success = true, autoStartedCount = count });
        }

        [HttpPost]
        [Authorize]
        public async Task<IActionResult> CreateMatch([FromBody] CreateMatchDto request, CancellationToken ct)
        {
            var (userId, userName) = User.GetUserInfo();
            if (!userId.HasValue && request.CreatedByUserId.HasValue) userId = request.CreatedByUserId;
            if (string.IsNullOrEmpty(userName) && !string.IsNullOrEmpty(request.CreatedByUserName)) userName = request.CreatedByUserName;
            if (!request.CreatedByUserId.HasValue && userId.HasValue) request.CreatedByUserId = userId;
            if (string.IsNullOrEmpty(request.CreatedByUserName) && !string.IsNullOrEmpty(userName)) request.CreatedByUserName = userName;

            var res = await _matchService.CreateMatchAsync(request, userId, ct);
            return res.Success ? Ok(res) : BadRequest(res);
        }

        [HttpPut("{id}")]
        [Authorize]
        public async Task<IActionResult> UpdateMatch(int id, [FromBody] UpdateMatchDto request, CancellationToken ct)
        {
            int? userId = null;
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (int.TryParse(userIdStr, out int uid)) userId = uid;

            var res = await _matchService.UpdateMatchAsync(id, request, userId, ct);
            return res.Success ? Ok(res) : BadRequest(res);
        }

        [HttpDelete("{id}")]
        [Authorize]
        public async Task<IActionResult> DeleteMatch(int id, CancellationToken ct)
        {
            int? userId = null;
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (int.TryParse(userIdStr, out int uid)) userId = uid;

            var res = await _matchService.DeleteMatchAsync(id, userId, ct);
            return res.Success ? Ok(res) : BadRequest(res);
        }
    }

    [ApiController]
    [Route("api/live-matches")]
    public class LiveMatchesController : ControllerBase
    {
        private readonly ILiveMatchService _liveMatchService;

        public LiveMatchesController(ILiveMatchService liveMatchService)
        {
            _liveMatchService = liveMatchService;
        }

        [HttpGet]
        public async Task<IActionResult> GetLiveMatches(CancellationToken ct)
        {
            var res = await _liveMatchService.GetLiveMatchesAsync(ct);
            return Ok(res);
        }

        [HttpGet("{matchId}")]
        public async Task<IActionResult> GetLiveState(int matchId, CancellationToken ct)
        {
            var (userId, userName) = User.GetUserInfo();
            var res = await _liveMatchService.GetLiveStateAsync(matchId, userId, userName, ct);
            return res.Success ? Ok(res) : NotFound(res);
        }

        [HttpPost("start-match")]
        public async Task<IActionResult> StartMatch([FromBody] StartMatchRequestDto request, CancellationToken ct)
        {
            var (userId, userName) = User.GetUserInfo();
            if (!userId.HasValue && request.CreatedByUserId.HasValue) userId = request.CreatedByUserId;
            if (string.IsNullOrEmpty(userName) && !string.IsNullOrEmpty(request.CreatedByUserName)) userName = request.CreatedByUserName;
            if (!request.CreatedByUserId.HasValue && userId.HasValue) request.CreatedByUserId = userId;
            if (string.IsNullOrEmpty(request.CreatedByUserName) && !string.IsNullOrEmpty(userName)) request.CreatedByUserName = userName;

            var res = await _liveMatchService.StartMatchAsync(request, userId, ct);
            return res.Success ? Ok(res) : BadRequest(res);
        }

        [HttpPost("update-ball")]
        public async Task<IActionResult> UpdateLiveBall([FromBody] UpdateLiveScoreDto request, CancellationToken ct)
        {
            var (userId, _) = User.GetUserInfo();
            if (!userId.HasValue && request.ScorerUserId.HasValue) userId = request.ScorerUserId;
            var res = await _liveMatchService.UpdateLiveBallAsync(request, userId, ct);
            return res.Success ? Ok(res) : BadRequest(res);
        }

        [HttpPost("change-bowler")]
        public async Task<IActionResult> ChangeBowler([FromBody] ChangeBowlerDto request, CancellationToken ct)
        {
            var (userId, _) = User.GetUserInfo();
            if (!userId.HasValue && request.ScorerUserId.HasValue) userId = request.ScorerUserId;
            var res = await _liveMatchService.ChangeBowlerAsync(request, userId, ct);
            return res.Success ? Ok(res) : BadRequest(res);
        }

        [HttpPost("change-batsman")]
        public async Task<IActionResult> ChangeBatsman([FromBody] ChangeBatsmanDto request, CancellationToken ct)
        {
            var (userId, _) = User.GetUserInfo();
            if (!userId.HasValue && request.ScorerUserId.HasValue) userId = request.ScorerUserId;
            var res = await _liveMatchService.ChangeBatsmanAsync(request, userId, ct);
            return res.Success ? Ok(res) : BadRequest(res);
        }

        [HttpPost("{matchId}/swap-strike")]
        public async Task<IActionResult> SwapStrike(int matchId, CancellationToken ct)
        {
            var (userId, _) = User.GetUserInfo();
            var res = await _liveMatchService.SwapStrikeAsync(matchId, userId, ct);
            return res.Success ? Ok(res) : BadRequest(res);
        }

        [HttpPost("{matchId}/reset-openers")]
        public async Task<IActionResult> ResetOpeners(int matchId, CancellationToken ct)
        {
            var (userId, _) = User.GetUserInfo();
            var res = await _liveMatchService.ResetOpenersAsync(matchId, userId, ct);
            return res.Success ? Ok(res) : BadRequest(res);
        }

        [HttpPost("{matchId}/undo")]
        public async Task<IActionResult> UndoLastBall(int matchId, CancellationToken ct)
        {
            var (userId, _) = User.GetUserInfo();
            var res = await _liveMatchService.UndoLastBallAsync(matchId, userId, ct);
            return res.Success ? Ok(res) : BadRequest(res);
        }

        [HttpPost("end-innings")]
        public async Task<IActionResult> EndInnings([FromBody] EndInningsDto request, CancellationToken ct)
        {
            var (userId, _) = User.GetUserInfo();
            if (!userId.HasValue && request.ScorerUserId.HasValue) userId = request.ScorerUserId;
            var res = await _liveMatchService.EndInningsAsync(request, userId, ct);
            return res.Success ? Ok(res) : BadRequest(res);
        }

        [HttpPost("complete-match")]
        public async Task<IActionResult> CompleteMatch([FromBody] CompleteMatchDto request, CancellationToken ct)
        {
            var (userId, _) = User.GetUserInfo();
            if (!userId.HasValue && request.ScorerUserId.HasValue) userId = request.ScorerUserId;
            var res = await _liveMatchService.CompleteMatchAsync(request, userId, ct);
            return res.Success ? Ok(res) : BadRequest(res);
        }

        [HttpGet("{matchId}/report")]
        public async Task<IActionResult> GetMatchReport(int matchId, CancellationToken ct)
        {
            var res = await _liveMatchService.GetMatchReportAsync(matchId, ct);
            return res.Success ? Ok(res) : NotFound(res);
        }
    }
}
