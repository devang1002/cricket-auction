using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using CricketAuction.Application.Common;
using CricketAuction.Application.DTOs.Player;
using CricketAuction.Application.DTOs.SeasonAndAuction;
using CricketAuction.Application.DTOs.Team;
using CricketAuction.Application.Interfaces.Services;

namespace CricketAuction.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [AllowAnonymous]
    public class PublicController : ControllerBase
    {
        private readonly ITeamService _teamService;
        private readonly IPlayerService _playerService;
        private readonly IAuctionService _auctionService;

        public PublicController(ITeamService teamService, IPlayerService playerService, IAuctionService auctionService)
        {
            _teamService = teamService;
            _playerService = playerService;
            _auctionService = auctionService;
        }

        [HttpGet("active-leagues")]
        public async Task<IActionResult> GetActiveLeagues()
        {
            var result = await _auctionService.GetActiveLeaguesForPublicAsync();
            return Ok(result);
        }

        [HttpPost("franchise-register")]
        public async Task<IActionResult> RegisterFranchise([FromBody] PublicRegisterFranchiseDto request)
        {
            var result = await _teamService.PublicRegisterFranchiseAsync(request);
            if (!result.Success) return BadRequest(result);
            return Ok(result);
        }

        [HttpPost("player-nominate")]
        [HttpPost("league-apply")]
        public async Task<IActionResult> NominatePlayer([FromBody] SelfNominatePlayerDto request)
        {
            var result = await _playerService.SelfNominatePlayerAsync(request);
            if (!result.Success) return BadRequest(result);
            return Ok(result);
        }
    }
}
