using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using CricketAuction.Application.Common;
using CricketAuction.Application.DTOs.Bidding;
using CricketAuction.Application.DTOs.Team;
using CricketAuction.Application.Interfaces.Services;

namespace CricketAuction.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class BidsController : ControllerBase
    {
        private readonly IBiddingService _biddingService;

        public BidsController(IBiddingService biddingService)
        {
            _biddingService = biddingService;
        }

        [HttpGet("live/{auctionId}")]
        [HttpGet("live-state/{auctionId}")]
        [AllowAnonymous]
        public async Task<IActionResult> GetLiveAuctionState(int auctionId)
        {
            var result = await _biddingService.GetLiveAuctionStateAsync(auctionId);
            if (!result.Success) return NotFound(result);
            return Ok(result);
        }

        [HttpPost("place")]
        [Authorize(Roles = "SuperAdmin,Admin,TeamManager,Auctioneer,MatchOrganizer,Viewer")]
        public async Task<IActionResult> PlaceBid([FromBody] PlaceBidRequestDto request)
        {
            var result = await _biddingService.PlaceBidAsync(request);
            if (!result.Success) return BadRequest(result);
            return Ok(result);
        }

        [HttpGet("history/{auctionId}")]
        [HttpGet("{auctionId}/history")]
        public async Task<IActionResult> GetBidHistory(int auctionId, [FromQuery] int? playerId = null)
        {
            var result = await _biddingService.GetBidHistoryAsync(auctionId, playerId);
            return Ok(result);
        }
    }

    [ApiController]
    [Route("api/[controller]")]
    public class TeamsController : ControllerBase
    {
        private readonly ITeamService _teamService;
        private readonly ISquadService _squadService;
        private readonly IPurseService _purseService;

        public TeamsController(ITeamService teamService, ISquadService squadService, IPurseService purseService)
        {
            _teamService = teamService;
            _squadService = squadService;
            _purseService = purseService;
        }

        [HttpGet]
        public async Task<IActionResult> GetTeams([FromQuery] PaginationParams pagination, [FromQuery] int? seasonId = null)
        {
            var result = await _teamService.GetTeamsAsync(pagination, seasonId);
            return Ok(result);
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetTeam(int id)
        {
            var result = await _teamService.GetTeamByIdAsync(id);
            if (!result.Success) return NotFound(result);
            return Ok(result);
        }

        [HttpPost]
        [Authorize(Roles = "SuperAdmin,Admin,Auctioneer,MatchOrganizer,TeamManager,Viewer")]
        public async Task<IActionResult> CreateTeam([FromBody] CreateTeamDto request)
        {
            var result = await _teamService.CreateTeamAsync(request);
            if (!result.Success) return BadRequest(result);
            return CreatedAtAction(nameof(GetTeam), new { id = result.Data!.Id }, result);
        }

        [HttpPut("{id}")]
        [Authorize(Roles = "SuperAdmin,Admin,Auctioneer,MatchOrganizer,TeamManager,Viewer")]
        public async Task<IActionResult> UpdateTeam(int id, [FromBody] UpdateTeamDto request)
        {
            var result = await _teamService.UpdateTeamAsync(id, request);
            if (!result.Success) return BadRequest(result);
            return Ok(result);
        }

        [HttpDelete("{id}")]
        [Authorize(Roles = "SuperAdmin,Admin,MatchOrganizer,TeamManager,Viewer")]
        public async Task<IActionResult> DeleteTeam(int id)
        {
            var result = await _teamService.DeleteTeamAsync(id);
            if (!result.Success) return BadRequest(result);
            return Ok(result);
        }

        [HttpPost("{id}/approve-franchise")]
        [Authorize(Roles = "SuperAdmin,Admin,MatchOrganizer,TeamManager,Viewer")]
        public async Task<IActionResult> ApproveFranchise(int id, [FromBody] ApproveFranchiseDto request)
        {
            var result = await _teamService.ApproveFranchiseAsync(id, request);
            if (!result.Success) return BadRequest(result);
            return Ok(result);
        }

        [HttpGet("{id}/dashboard")]
        [HttpGet("/api/analytics/team/{id}")]
        public async Task<IActionResult> GetTeamDashboard(int id, [FromQuery] int? seasonId = null)
        {
            var result = await _teamService.GetTeamDashboardAsync(id, seasonId);
            if (!result.Success) return NotFound(result);
            return Ok(result);
        }

        [HttpGet("{id}/squad")]
        [HttpGet("/api/team-squad/{id}")]
        public async Task<IActionResult> GetTeamSquad(int id, [FromQuery] int? seasonId = null)
        {
            var result = await _squadService.GetTeamSquadAsync(id, seasonId);
            return Ok(result);
        }

        [HttpPost("{id}/squad/assign-roles")]
        [HttpPost("{id}/squad/captaincy")]
        [HttpPost("/api/team-squad/{id}/captaincy")]
        [Authorize(Roles = "SuperAdmin,Admin,TeamManager")]
        public async Task<IActionResult> AssignSquadRoles(int id, [FromBody] AssignSquadRolesDto request)
        {
            request.TeamId = id;
            var result = await _squadService.AssignSquadRolesAsync(request);
            if (!result.Success) return BadRequest(result);
            return Ok(result);
        }

        [HttpPost("{id}/squad/direct-add")]
        [HttpPost("/api/team-squad/{id}/direct-add")]
        [Authorize(Roles = "SuperAdmin,Admin,TeamManager")]
        public async Task<IActionResult> DirectAddSquadPlayer(int id, [FromBody] DirectAddSquadPlayerDto request)
        {
            request.TeamId = id;
            var result = await _squadService.DirectAddPlayerToSquadAsync(request);
            if (!result.Success) return BadRequest(result);
            return Ok(result);
        }

        [HttpGet("{id}/available-players")]
        [HttpGet("/api/team-squad/{id}/available-players")]
        [Authorize(Roles = "SuperAdmin,Admin,TeamManager")]
        public async Task<IActionResult> GetAvailablePlayers(int id, [FromQuery] string? search = null)
        {
            var result = await _squadService.GetAvailablePlayersForTeamAsync(id, search);
            if (!result.Success) return BadRequest(result);
            return Ok(result);
        }

        [HttpDelete("squad/{squadId}")]
        [Authorize(Roles = "SuperAdmin,Admin,TeamManager")]
        public async Task<IActionResult> RemoveSquadMember(int squadId)
        {
            var result = await _squadService.RemoveSquadMemberAsync(squadId);
            if (!result.Success) return BadRequest(result);
            return Ok(result);
        }

        [HttpGet("{id}/purse/transactions")]
        [HttpGet("/api/purse/{id}/transactions")]
        public async Task<IActionResult> GetPurseTransactions(int id, [FromQuery] PaginationParams pagination, [FromQuery] int? auctionId = null)
        {
            var result = await _purseService.GetPurseTransactionsAsync(pagination, id, auctionId);
            return Ok(result);
        }

        [HttpPost("{id}/purse/adjust")]
        [HttpPost("/api/purse/{id}/adjust")]
        [Authorize(Roles = "SuperAdmin,Admin,MatchOrganizer,TeamManager,Viewer")]
        public async Task<IActionResult> AdjustPurse(int id, [FromBody] AdjustPurseDto request)
        {
            request.TeamId = id;
            var result = await _purseService.AdjustPurseAsync(request);
            if (!result.Success) return BadRequest(result);
            return Ok(result);
        }
    }
}
