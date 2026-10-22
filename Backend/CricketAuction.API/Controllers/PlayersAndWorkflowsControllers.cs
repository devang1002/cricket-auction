using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using CricketAuction.Application.Common;
using CricketAuction.Application.DTOs.Player;
using CricketAuction.Application.DTOs.RetentionAndRelease;
using CricketAuction.Application.Interfaces.Services;
using CricketAuction.Domain.Enums;

namespace CricketAuction.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class PlayersController : ControllerBase
    {
        private readonly IPlayerService _playerService;

        public PlayersController(IPlayerService playerService)
        {
            _playerService = playerService;
        }

        [HttpGet]
        public async Task<IActionResult> GetPlayers(
            [FromQuery] PaginationParams pagination,
            [FromQuery] PlayerType? playerType = null,
            [FromQuery] bool? isOverseas = null,
            [FromQuery] string? country = null)
        {
            var result = await _playerService.GetPlayersAsync(pagination, playerType, isOverseas, country);
            return Ok(result);
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetPlayer(int id)
        {
            var result = await _playerService.GetPlayerByIdAsync(id);
            if (!result.Success) return NotFound(result);
            return Ok(result);
        }

        [HttpPost]
        [Authorize(Roles = "SuperAdmin,Admin,MatchOrganizer,TeamManager,Viewer")]
        public async Task<IActionResult> CreatePlayer([FromBody] CreatePlayerDto request)
        {
            var result = await _playerService.CreatePlayerAsync(request);
            if (!result.Success) return BadRequest(result);
            return CreatedAtAction(nameof(GetPlayer), new { id = result.Data!.Id }, result);
        }

        [HttpPut("{id}")]
        [Authorize(Roles = "SuperAdmin,Admin,MatchOrganizer,TeamManager,Viewer")]
        public async Task<IActionResult> UpdatePlayer(int id, [FromBody] UpdatePlayerDto request)
        {
            var result = await _playerService.UpdatePlayerAsync(id, request);
            if (!result.Success) return BadRequest(result);
            return Ok(result);
        }

        [HttpDelete("{id}")]
        [Authorize(Roles = "SuperAdmin")]
        public async Task<IActionResult> DeletePlayer(int id)
        {
            var result = await _playerService.DeletePlayerAsync(id);
            if (!result.Success) return BadRequest(result);
            return Ok(result);
        }

        // Categories
        [HttpGet("categories")]
        [HttpGet("/api/player-categories")]
        public async Task<IActionResult> GetCategories()
        {
            var result = await _playerService.GetCategoriesAsync();
            return Ok(result);
        }

        [HttpPost("categories")]
        [HttpPost("/api/player-categories")]
        [Authorize(Roles = "SuperAdmin,Admin,MatchOrganizer,TeamManager,Viewer")]
        public async Task<IActionResult> CreateCategory([FromBody] CreatePlayerCategoryDto request)
        {
            var result = await _playerService.CreateCategoryAsync(request);
            if (!result.Success) return BadRequest(result);
            return Ok(result);
        }

        [HttpPut("categories/{id}")]
        [HttpPut("/api/player-categories/{id}")]
        [Authorize(Roles = "SuperAdmin,Admin,MatchOrganizer,TeamManager,Viewer")]
        public async Task<IActionResult> UpdateCategory(int id, [FromBody] UpdatePlayerCategoryDto request)
        {
            var result = await _playerService.UpdateCategoryAsync(id, request);
            if (!result.Success) return BadRequest(result);
            return Ok(result);
        }

        [HttpDelete("categories/{id}")]
        [HttpDelete("/api/player-categories/{id}")]
        [Authorize(Roles = "SuperAdmin")]
        public async Task<IActionResult> DeleteCategory(int id)
        {
            var result = await _playerService.DeleteCategoryAsync(id);
            if (!result.Success) return BadRequest(result);
            return Ok(result);
        }

        // Registrations
        [HttpGet("registrations")]
        [HttpGet("/api/player-registrations/{auctionId}")]
        public async Task<IActionResult> GetRegistrations([FromQuery] PaginationParams pagination, [FromQuery] int? auctionId = null, [FromQuery] RegistrationStatus? status = null)
        {
            var result = await _playerService.GetRegistrationsAsync(pagination, auctionId, status);
            return Ok(result);
        }

        [HttpPost("register")]
        [HttpPost("/api/player-registrations")]
        [Authorize(Roles = "SuperAdmin,Admin,MatchOrganizer,TeamManager,Viewer")]
        public async Task<IActionResult> RegisterPlayer([FromBody] RegisterPlayerDto request)
        {
            var result = await _playerService.RegisterPlayerAsync(request);
            if (!result.Success) return BadRequest(result);
            return Ok(result);
        }

        [HttpPost("register/bulk")]
        [HttpPost("/api/player-registrations/{auctionId}/bulk-register")]
        [Authorize(Roles = "SuperAdmin,Admin,MatchOrganizer,TeamManager,Viewer")]
        public async Task<IActionResult> BulkRegisterPlayers([FromBody] BulkRegisterPlayersDto request)
        {
            var result = await _playerService.BulkRegisterPlayersAsync(request);
            if (!result.Success) return BadRequest(result);
            return Ok(result);
        }

        [HttpPost("registrations/approve")]
        [HttpPost("/api/player-registrations/{id}/approve")]
        [Authorize(Roles = "SuperAdmin,Admin,MatchOrganizer,TeamManager,Viewer")]
        public async Task<IActionResult> ApproveRegistration([FromBody] ApproveRegistrationDto request, [FromRoute] int? id = null)
        {
            if (request.RegistrationId == 0 && id.HasValue) request.RegistrationId = id.Value;
            var result = await _playerService.ApproveRegistrationAsync(request);
            if (!result.Success) return BadRequest(result);
            return Ok(result);
        }

        [HttpPost("registrations/bulk-update")]
        [HttpPost("/api/player-registrations/bulk-update")]
        [Authorize(Roles = "SuperAdmin,Admin,MatchOrganizer,TeamManager,Viewer")]
        public async Task<IActionResult> BulkUpdateRegistrations([FromBody] BulkUpdateRegistrationsDto request)
        {
            var result = await _playerService.BulkUpdateRegistrationsAsync(request);
            if (!result.Success) return BadRequest(result);
            return Ok(result);
        }
    }

    [ApiController]
    [Route("api/[controller]")]
    public class RetentionsController : ControllerBase
    {
        private readonly IRetentionService _retentionService;

        public RetentionsController(IRetentionService retentionService)
        {
            _retentionService = retentionService;
        }

        [HttpGet]
        [HttpGet("{seasonId}")]
        public async Task<IActionResult> GetRetentions([FromQuery] int? seasonId = null, [FromQuery] int? teamId = null)
        {
            var result = await _retentionService.GetRetentionsAsync(seasonId, teamId);
            return Ok(result);
        }

        [HttpPost]
        [Authorize(Roles = "SuperAdmin,Admin,TeamManager")]
        public async Task<IActionResult> CreateRetention([FromBody] CreateRetentionDto request)
        {
            var result = await _retentionService.CreateRetentionAsync(request);
            if (!result.Success) return BadRequest(result);
            return Ok(result);
        }

        [HttpPost("approve")]
        [Authorize(Roles = "SuperAdmin,Admin")]
        public async Task<IActionResult> ApproveRetention([FromBody] ApproveRetentionDto request)
        {
            var result = await _retentionService.ApproveRetentionAsync(request);
            if (!result.Success) return BadRequest(result);
            return Ok(result);
        }
    }

    [ApiController]
    [Route("api/[controller]")]
    public class ReleasesController : ControllerBase
    {
        private readonly IRetentionService _retentionService;

        public ReleasesController(IRetentionService retentionService)
        {
            _retentionService = retentionService;
        }

        [HttpGet]
        [HttpGet("{seasonId}")]
        public async Task<IActionResult> GetReleases([FromQuery] int? seasonId = null, [FromQuery] int? teamId = null)
        {
            var result = await _retentionService.GetReleasesAsync(seasonId, teamId);
            return Ok(result);
        }

        [HttpPost]
        [Authorize(Roles = "SuperAdmin,Admin,TeamManager")]
        public async Task<IActionResult> CreateRelease([FromBody] CreateReleaseDto request)
        {
            var result = await _retentionService.CreateReleaseAsync(request);
            if (!result.Success) return BadRequest(result);
            return Ok(result);
        }

        [HttpPost("approve")]
        [Authorize(Roles = "SuperAdmin,Admin")]
        public async Task<IActionResult> ApproveRelease([FromBody] ApproveReleaseDto request)
        {
            var result = await _retentionService.ApproveReleaseAsync(request);
            if (!result.Success) return BadRequest(result);
            return Ok(result);
        }
    }
}
