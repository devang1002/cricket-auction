using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using CricketAuction.Application.Common;
using CricketAuction.Application.DTOs.Bidding;
using CricketAuction.Application.DTOs.SeasonAndAuction;
using CricketAuction.Application.Interfaces.Services;

namespace CricketAuction.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class SeasonsController : ControllerBase
    {
        private readonly ISeasonService _seasonService;

        public SeasonsController(ISeasonService seasonService)
        {
            _seasonService = seasonService;
        }

        [HttpGet]
        public async Task<IActionResult> GetSeasons([FromQuery] PaginationParams pagination)
        {
            var result = await _seasonService.GetSeasonsAsync(pagination);
            return Ok(result);
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetSeason(int id)
        {
            var result = await _seasonService.GetSeasonByIdAsync(id);
            if (!result.Success) return NotFound(result);
            return Ok(result);
        }

        [HttpPost]
        [Authorize(Roles = "SuperAdmin,Admin,MatchOrganizer,TeamManager,Viewer")]
        public async Task<IActionResult> CreateSeason([FromBody] CreateSeasonDto request)
        {
            if (string.IsNullOrEmpty(request.CreatedBy))
            {
                request.CreatedBy = User.Identity?.Name ?? User.FindFirst("name")?.Value ?? User.FindFirst(System.Security.Claims.ClaimTypes.Name)?.Value;
            }
            var result = await _seasonService.CreateSeasonAsync(request);
            if (!result.Success) return BadRequest(result);
            return CreatedAtAction(nameof(GetSeason), new { id = result.Data!.Id }, result);
        }

        [HttpPut("{id}")]
        [Authorize(Roles = "SuperAdmin,Admin,MatchOrganizer,TeamManager,Viewer")]
        public async Task<IActionResult> UpdateSeason(int id, [FromBody] UpdateSeasonDto request)
        {
            var result = await _seasonService.UpdateSeasonAsync(id, request);
            if (!result.Success) return BadRequest(result);
            return Ok(result);
        }

        [HttpDelete("{id}")]
        [Authorize(Roles = "SuperAdmin")]
        public async Task<IActionResult> DeleteSeason(int id)
        {
            var result = await _seasonService.DeleteSeasonAsync(id);
            if (!result.Success) return BadRequest(result);
            return Ok(result);
        }
    }

    [ApiController]
    [Route("api/[controller]")]
    public class AuctionsController : ControllerBase
    {
        private readonly IAuctionService _auctionService;
        private readonly IBiddingService _biddingService;

        public AuctionsController(IAuctionService auctionService, IBiddingService biddingService)
        {
            _auctionService = auctionService;
            _biddingService = biddingService;
        }

        [HttpGet]
        public async Task<IActionResult> GetAuctions([FromQuery] PaginationParams pagination, [FromQuery] int? seasonId = null)
        {
            var result = await _auctionService.GetAuctionsAsync(pagination, seasonId);
            return Ok(result);
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetAuction(int id)
        {
            var result = await _auctionService.GetAuctionByIdAsync(id);
            if (!result.Success) return NotFound(result);
            return Ok(result);
        }

        [HttpPost]
        [Authorize(Roles = "SuperAdmin,Admin,MatchOrganizer,TeamManager,Viewer")]
        public async Task<IActionResult> CreateAuction([FromBody] CreateAuctionDto request)
        {
            var result = await _auctionService.CreateAuctionAsync(request);
            if (!result.Success) return BadRequest(result);
            return CreatedAtAction(nameof(GetAuction), new { id = result.Data!.Id }, result);
        }

        [HttpPut("{id}")]
        [Authorize(Roles = "SuperAdmin,Admin,MatchOrganizer,TeamManager,Viewer")]
        public async Task<IActionResult> UpdateAuction(int id, [FromBody] UpdateAuctionDto request)
        {
            var result = await _auctionService.UpdateAuctionAsync(id, request);
            if (!result.Success) return BadRequest(result);
            return Ok(result);
        }

        [HttpDelete("{id}")]
        [Authorize(Roles = "SuperAdmin")]
        public async Task<IActionResult> DeleteAuction(int id)
        {
            var result = await _auctionService.DeleteAuctionAsync(id);
            if (!result.Success) return BadRequest(result);
            return Ok(result);
        }

        // Rules
        [HttpGet("{id}/rules")]
        [HttpGet("/api/auction-rules/{id}")]
        public async Task<IActionResult> GetAuctionRule(int id)
        {
            var result = await _auctionService.GetAuctionRuleAsync(id);
            if (!result.Success) return NotFound(result);
            return Ok(result);
        }

        [HttpPut("{id}/rules")]
        [HttpPost("/api/auction-rules")]
        [Authorize(Roles = "SuperAdmin,Admin")]
        public async Task<IActionResult> UpdateAuctionRule(int id, [FromBody] AuctionRuleDto request)
        {
            if (id == 0 && request.AuctionId > 0) id = request.AuctionId;
            var result = await _auctionService.UpdateAuctionRuleAsync(id, request);
            if (!result.Success) return BadRequest(result);
            return Ok(result);
        }

        // Queue
        [HttpGet("{id}/queue")]
        [HttpGet("/api/auction-queue/{id}")]
        public async Task<IActionResult> GetAuctionQueue(int id, [FromQuery] int? setNumber = null)
        {
            var result = await _auctionService.GetAuctionQueueAsync(id, setNumber);
            return Ok(result);
        }

        [HttpPost("{id}/queue/generate")]
        [HttpPost("/api/auction-queue/{id}/generate")]
        [Authorize(Roles = "SuperAdmin,Admin")]
        public async Task<IActionResult> GenerateQueue(int id, [FromBody] GenerateQueueRequestDto request)
        {
            request.AuctionId = id;
            var result = await _auctionService.GenerateAuctionQueueAsync(request);
            if (!result.Success) return BadRequest(result);
            return Ok(result);
        }

        [HttpPost("{id}/queue/reorder")]
        [HttpPost("/api/auction-queue/{id}/reorder")]
        [Authorize(Roles = "SuperAdmin,Admin")]
        public async Task<IActionResult> ReorderQueue(int id, [FromBody] ReorderQueueDto request)
        {
            request.AuctionId = id;
            var result = await _auctionService.ReorderAuctionQueueAsync(request);
            if (!result.Success) return BadRequest(result);
            return Ok(result);
        }

        [HttpPost("{id}/queue/{playerId}")]
        [Authorize(Roles = "SuperAdmin,Admin")]
        public async Task<IActionResult> AddPlayerToQueue(int id, int playerId, [FromQuery] int setNumber = 1)
        {
            var result = await _auctionService.AddPlayerToQueueAsync(id, playerId, setNumber);
            if (!result.Success) return BadRequest(result);
            return Ok(result);
        }

        [HttpDelete("{id}/queue/{playerId}")]
        [Authorize(Roles = "SuperAdmin,Admin")]
        public async Task<IActionResult> RemovePlayerFromQueue(int id, int playerId)
        {
            var result = await _auctionService.RemovePlayerFromQueueAsync(id, playerId);
            if (!result.Success) return BadRequest(result);
            return Ok(result);
        }

        // Results
        [HttpGet("{id}/results")]
        public async Task<IActionResult> GetAuctionResults(int id)
        {
            var result = await _biddingService.GetAuctionResultsAsync(id);
            return Ok(result);
        }

        // Auctioneer Controls
        [HttpPost("{id}/start")]
        [Authorize(Roles = "SuperAdmin,Admin,Auctioneer")]
        public async Task<IActionResult> StartAuction(int id)
        {
            var result = await _biddingService.StartAuctionAsync(id);
            if (!result.Success) return BadRequest(result);
            return Ok(result);
        }

        [HttpPost("{id}/pause")]
        [Authorize(Roles = "SuperAdmin,Admin,Auctioneer")]
        public async Task<IActionResult> PauseAuction(int id)
        {
            var result = await _biddingService.PauseAuctionAsync(id);
            if (!result.Success) return BadRequest(result);
            return Ok(result);
        }

        [HttpPost("{id}/resume")]
        [Authorize(Roles = "SuperAdmin,Admin,Auctioneer")]
        public async Task<IActionResult> ResumeAuction(int id)
        {
            var result = await _biddingService.ResumeAuctionAsync(id);
            if (!result.Success) return BadRequest(result);
            return Ok(result);
        }

        [HttpPost("{id}/complete")]
        [Authorize(Roles = "SuperAdmin,Admin,Auctioneer")]
        public async Task<IActionResult> CompleteAuction(int id)
        {
            var result = await _biddingService.CompleteAuctionAsync(id);
            if (!result.Success) return BadRequest(result);

            // Automatically sync squads, teams, and tournament to CricHeroes
            try
            {
                await _auctionService.SyncAuctionToCricketHeroesAsync(new AuctionSyncRequestDto { AuctionId = id });
            }
            catch { /* non-fatal, manual sync button remains available */ }

            return Ok(result);
        }

        [HttpPost("{id}/reset")]
        [Authorize(Roles = "SuperAdmin,Admin,Auctioneer")]
        public async Task<IActionResult> ResetAuction(int id)
        {
            var result = await _biddingService.ResetAuctionAsync(id);
            if (!result.Success) return BadRequest(result);
            return Ok(result);
        }

        [HttpPost("{id}/sync-to-cricketheroes")]
        [Authorize(Roles = "SuperAdmin,Admin,Auctioneer")]
        public async Task<IActionResult> SyncToCricketHeroes(int id, [FromBody] AuctionSyncRequestDto? request = null)
        {
            var syncReq = request ?? new AuctionSyncRequestDto { AuctionId = id };
            syncReq.AuctionId = id;
            var result = await _auctionService.SyncAuctionToCricketHeroesAsync(syncReq);
            if (!result.Success) return BadRequest(result);
            return Ok(result);
        }

        [HttpPost("{id}/next-player")]
        [Authorize(Roles = "SuperAdmin,Admin,Auctioneer")]
        public async Task<IActionResult> NextPlayer(int id, [FromQuery] int? playerId = null, [FromBody] NextPlayerBody? body = null)
        {
            var targetPlayerId = playerId ?? body?.PlayerId;
            var result = await _biddingService.NextPlayerAsync(id, targetPlayerId);
            if (!result.Success) return BadRequest(result);
            return Ok(result);
        }

        [HttpPost("{id}/open-bidding")]
        [Authorize(Roles = "SuperAdmin,Admin,Auctioneer")]
        public async Task<IActionResult> OpenBidding(int id)
        {
            var result = await _biddingService.OpenBiddingAsync(id);
            if (!result.Success) return BadRequest(result);
            return Ok(result);
        }

        [HttpPost("{id}/sold")]
        [Authorize(Roles = "SuperAdmin,Admin,Auctioneer")]
        public async Task<IActionResult> MarkSold(int id)
        {
            var result = await _biddingService.MarkSoldAsync(id);
            if (!result.Success) return BadRequest(result);
            return Ok(result);
        }

        [HttpPost("{id}/unsold")]
        [Authorize(Roles = "SuperAdmin,Admin,Auctioneer")]
        public async Task<IActionResult> MarkUnsold(int id)
        {
            var result = await _biddingService.MarkUnsoldAsync(id);
            if (!result.Success) return BadRequest(result);
            return Ok(result);
        }

        [HttpPost("{id}/skip-player")]
        [Authorize(Roles = "SuperAdmin,Admin,Auctioneer")]
        public async Task<IActionResult> SkipPlayer(int id)
        {
            var result = await _biddingService.SkipPlayerAsync(id);
            if (!result.Success) return BadRequest(result);
            return Ok(result);
        }

        [HttpPost("{id}/reauction")]
        [Authorize(Roles = "SuperAdmin,Admin,Auctioneer")]
        public async Task<IActionResult> ReAuctionPlayer(int id, [FromQuery] int? playerId = null, [FromQuery] decimal? newBasePrice = null, [FromBody] ReAuctionBody? body = null)
        {
            var targetPlayerId = playerId ?? body?.PlayerId ?? 0;
            var targetPrice = newBasePrice ?? body?.NewBasePrice;
            var result = await _biddingService.ReAuctionPlayerAsync(id, targetPlayerId, targetPrice);
            if (!result.Success) return BadRequest(result);
            return Ok(result);
        }

        [HttpPost("{id}/handle-timeout")]
        [AllowAnonymous]
        public async Task<IActionResult> HandleTimeout(int id, [FromBody] TimeoutBody? body = null, [FromQuery] int? playerId = null)
        {
            var targetPlayerId = playerId ?? body?.PlayerId;
            var result = await _biddingService.HandleTimeoutAsync(id, targetPlayerId);
            if (!result.Success) return BadRequest(result);
            return Ok(result);
        }

        [HttpPost("{id}/timer")]
        [Authorize(Roles = "SuperAdmin,Admin,Auctioneer")]
        public async Task<IActionResult> UpdateTimer(int id, [FromQuery] int secondsRemaining, [FromQuery] bool isPaused, [FromQuery] bool? isDisabled = null)
        {
            var result = await _biddingService.UpdateTimerAsync(id, secondsRemaining, isPaused, isDisabled);
            return Ok(result);
        }
    }

    public class NextPlayerBody
    {
        public int? PlayerId { get; set; }
    }

    public class TimeoutBody
    {
        public int? PlayerId { get; set; }
    }

    public class ReAuctionBody
    {
        public int PlayerId { get; set; }
        public decimal? NewBasePrice { get; set; }
    }
}
