using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using CricketAuction.Application.Common;
using CricketAuction.Application.DTOs.Auth;
using CricketAuction.Application.Interfaces.Services;
using CricketAuction.Domain.Enums;

namespace CricketAuction.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class AuthController : ControllerBase
    {
        private readonly IAuthService _authService;

        public AuthController(IAuthService authService)
        {
            _authService = authService;
        }

        [HttpPost("login")]
        [AllowAnonymous]
        public async Task<IActionResult> Login([FromBody] LoginRequestDto request)
        {
            var result = await _authService.LoginAsync(request);
            if (!result.Success) return BadRequest(result);
            return Ok(result);
        }

        [HttpPost("refresh-token")]
        [AllowAnonymous]
        public async Task<IActionResult> RefreshToken([FromBody] RefreshTokenDto request)
        {
            var result = await _authService.RefreshTokenAsync(request);
            if (!result.Success) return BadRequest(result);
            return Ok(result);
        }

        [HttpPost("register")]
        [Authorize(Roles = "SuperAdmin,Admin")]
        public async Task<IActionResult> Register([FromBody] RegisterUserDto request)
        {
            var result = await _authService.RegisterUserAsync(request);
            if (!result.Success) return BadRequest(result);
            return Ok(result);
        }

        [HttpPost("signup")]
        [HttpPost("register-public")]
        [AllowAnonymous]
        public async Task<IActionResult> PublicSignup([FromBody] RegisterUserDto request)
        {
            request.RoleType = UserRoleType.Viewer;
            var result = await _authService.RegisterUserAsync(request);
            if (!result.Success) return BadRequest(result);
            return Ok(result);
        }

        [HttpGet("me")]
        [Authorize]
        public async Task<IActionResult> GetCurrentUser()
        {
            var result = await _authService.GetCurrentUserAsync();
            if (!result.Success) return Unauthorized(result);
            return Ok(result);
        }

        [HttpPut("profile")]
        [Authorize]
        public async Task<IActionResult> UpdateProfile([FromBody] UpdateProfileDto request)
        {
            var result = await _authService.UpdateProfileAsync(request);
            if (!result.Success) return BadRequest(result);
            return Ok(result);
        }

        [HttpPost("change-password")]
        [Authorize]
        public async Task<IActionResult> ChangePassword([FromBody] ChangePasswordDto request)
        {
            var result = await _authService.ChangePasswordAsync(request);
            if (!result.Success) return BadRequest(result);
            return Ok(result);
        }

        [HttpGet("roles")]
        [Authorize(Roles = "SuperAdmin,Admin")]
        public async Task<IActionResult> GetRoles()
        {
            var result = await _authService.GetRolesAsync();
            return Ok(result);
        }

        [HttpGet("roles/{roleId}/permissions")]
        [Authorize(Roles = "SuperAdmin,Admin")]
        public async Task<IActionResult> GetRolePermissions(int roleId)
        {
            var result = await _authService.GetRolePermissionsAsync(roleId);
            return Ok(result);
        }

        [HttpGet("permissions")]
        [Authorize(Roles = "SuperAdmin,Admin")]
        public async Task<IActionResult> GetPermissions()
        {
            var result = await _authService.GetPermissionsAsync();
            return Ok(result);
        }

        [HttpPost("permissions")]
        [Authorize(Roles = "SuperAdmin")]
        public async Task<IActionResult> CreatePermission([FromBody] CreatePermissionDto request)
        {
            var result = await _authService.CreatePermissionAsync(request);
            if (!result.Success) return BadRequest(result);
            return Ok(result);
        }

        [HttpPut("roles/permissions")]
        [Authorize(Roles = "SuperAdmin")]
        public async Task<IActionResult> UpdateRolePermissions([FromBody] UpdateRolePermissionsDto request)
        {
            var result = await _authService.UpdateRolePermissionsAsync(request);
            if (!result.Success) return BadRequest(result);
            return Ok(result);
        }
    }

    [ApiController]
    [Route("api/[controller]")]
    [Authorize(Roles = "SuperAdmin,Admin")]
    public class UsersController : ControllerBase
    {
        private readonly IAuthService _authService;

        public UsersController(IAuthService authService)
        {
            _authService = authService;
        }

        [HttpGet]
        public async Task<IActionResult> GetUsers([FromQuery] PaginationParams pagination, [FromQuery] UserRoleType? role = null)
        {
            var result = await _authService.GetUsersAsync(pagination, role);
            return Ok(result);
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateUser(int id, [FromBody] UpdateUserDto request)
        {
            var result = await _authService.UpdateUserAsync(id, request);
            if (!result.Success) return BadRequest(result);
            return Ok(result);
        }

        [HttpDelete("{id}")]
        [Authorize(Roles = "SuperAdmin")]
        public async Task<IActionResult> DeleteUser(int id)
        {
            var result = await _authService.DeleteUserAsync(id);
            if (!result.Success) return BadRequest(result);
            return Ok(result);
        }
    }
}
