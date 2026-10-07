using System.Collections.Generic;
using System.IO;
using System.Security.Claims;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using CricketHeroes.Application.Common;
using CricketHeroes.Application.DTOs;
using CricketHeroes.Application.Interfaces;
using CricketHeroes.Domain.Entities;

namespace CricketHeroes.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class HeroController : ControllerBase
    {
        private readonly IHeroScoreService _heroScoreService;

        public HeroController(IHeroScoreService heroScoreService)
        {
            _heroScoreService = heroScoreService;
        }

        [HttpGet("rankings")]
        public async Task<IActionResult> GetHeroRankings([FromQuery] PaginationParams pagination, [FromQuery] string? role, [FromQuery] int? countryId, CancellationToken ct)
        {
            var res = await _heroScoreService.GetHeroRankingsAsync(pagination, role, countryId, ct);
            return Ok(res);
        }

        [HttpGet("player/{playerId}")]
        public async Task<IActionResult> GetPlayerHeroScore(int playerId, CancellationToken ct)
        {
            var res = await _heroScoreService.GetPlayerHeroScoreAsync(playerId, ct);
            return res.Success ? Ok(res) : NotFound(res);
        }

        [HttpGet("config")]
        public async Task<IActionResult> GetActiveConfig(CancellationToken ct)
        {
            var res = await _heroScoreService.GetActiveConfigAsync(ct);
            return Ok(res);
        }

        [HttpPut("config")]
        [Authorize(Roles = "SuperAdmin,Admin")]
        public async Task<IActionResult> UpdateConfig([FromBody] HeroScoreConfigDto request, CancellationToken ct)
        {
            int? userId = null;
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (int.TryParse(userIdStr, out int uid)) userId = uid;

            var res = await _heroScoreService.UpdateConfigAsync(request, userId, ct);
            return res.Success ? Ok(res) : BadRequest(res);
        }

        [HttpPost("recalculate")]
        [Authorize(Roles = "SuperAdmin,Admin")]
        public async Task<IActionResult> RecalculateAll(CancellationToken ct)
        {
            var res = await _heroScoreService.RecalculateAllHeroScoresAsync(ct);
            return Ok(res);
        }
    }

    [ApiController]
    [Route("api/[controller]")]
    public class RankingsController : ControllerBase
    {
        private readonly IRankingService _rankingService;

        public RankingsController(IRankingService rankingService)
        {
            _rankingService = rankingService;
        }

        [HttpGet]
        public async Task<IActionResult> GetRankings([FromQuery] string category = "Batting", [FromQuery] string format = "ODI", CancellationToken ct = default)
        {
            var res = await _rankingService.GetRankingsAsync(category, format, ct);
            return Ok(res);
        }

        [HttpPut]
        [Authorize(Roles = "SuperAdmin,Admin,ContentManager")]
        public async Task<IActionResult> UpdateRankings([FromBody] List<UpdateRankingDto> request, CancellationToken ct)
        {
            int? userId = null;
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (int.TryParse(userIdStr, out int uid)) userId = uid;

            var res = await _rankingService.UpdateRankingsAsync(request, userId, ct);
            return res.Success ? Ok(res) : BadRequest(res);
        }
    }

    [ApiController]
    [Route("api/[controller]")]
    public class AchievementsController : ControllerBase
    {
        private readonly IAchievementService _achievementService;

        public AchievementsController(IAchievementService achievementService)
        {
            _achievementService = achievementService;
        }

        [HttpGet("player/{playerId}")]
        public async Task<IActionResult> GetAchievements(int playerId, CancellationToken ct)
        {
            var res = await _achievementService.GetPlayerAchievementsAsync(playerId, ct);
            return Ok(res);
        }

        [HttpPost]
        [Authorize(Roles = "SuperAdmin,Admin,ContentManager")]
        public async Task<IActionResult> CreateAchievement([FromBody] CreateAchievementDto request, CancellationToken ct)
        {
            int? userId = null;
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (int.TryParse(userIdStr, out int uid)) userId = uid;

            var res = await _achievementService.CreateAchievementAsync(request, userId, ct);
            return res.Success ? Ok(res) : BadRequest(res);
        }

        [HttpDelete("{id}")]
        [Authorize(Roles = "SuperAdmin,Admin")]
        public async Task<IActionResult> DeleteAchievement(int id, CancellationToken ct)
        {
            int? userId = null;
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (int.TryParse(userIdStr, out int uid)) userId = uid;

            var res = await _achievementService.DeleteAchievementAsync(id, userId, ct);
            return res.Success ? Ok(res) : BadRequest(res);
        }
    }

    [ApiController]
    [Route("api/[controller]")]
    public class RecordsController : ControllerBase
    {
        private readonly IRecordService _recordService;

        public RecordsController(IRecordService recordService)
        {
            _recordService = recordService;
        }

        [HttpGet]
        public async Task<IActionResult> GetRecords([FromQuery] string? category, [FromQuery] string? format, CancellationToken ct)
        {
            var res = await _recordService.GetRecordsAsync(category, format, ct);
            return Ok(res);
        }

        [HttpPost]
        [Authorize(Roles = "SuperAdmin,Admin,ContentManager")]
        public async Task<IActionResult> CreateRecord([FromBody] CreateRecordDto request, CancellationToken ct)
        {
            int? userId = null;
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (int.TryParse(userIdStr, out int uid)) userId = uid;

            var res = await _recordService.CreateRecordAsync(request, userId, ct);
            return res.Success ? Ok(res) : BadRequest(res);
        }

        [HttpDelete("{id}")]
        [Authorize(Roles = "SuperAdmin,Admin")]
        public async Task<IActionResult> DeleteRecord(int id, CancellationToken ct)
        {
            int? userId = null;
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (int.TryParse(userIdStr, out int uid)) userId = uid;

            var res = await _recordService.DeleteRecordAsync(id, userId, ct);
            return res.Success ? Ok(res) : BadRequest(res);
        }
    }

    [ApiController]
    [Route("api/[controller]")]
    public class NewsController : ControllerBase
    {
        private readonly INewsService _newsService;

        public NewsController(INewsService newsService)
        {
            _newsService = newsService;
        }

        [HttpGet]
        public async Task<IActionResult> GetNews([FromQuery] PaginationParams pagination, [FromQuery] string? category, CancellationToken ct)
        {
            var res = await _newsService.GetNewsAsync(pagination, category, ct);
            return Ok(res);
        }

        [HttpGet("{slug}")]
        public async Task<IActionResult> GetNewsBySlug(string slug, CancellationToken ct)
        {
            var res = await _newsService.GetNewsBySlugAsync(slug, ct);
            return res.Success ? Ok(res) : NotFound(res);
        }

        [HttpPost]
        [Authorize(Roles = "SuperAdmin,Admin,ContentManager")]
        public async Task<IActionResult> CreateNews([FromBody] CreateNewsDto request, CancellationToken ct)
        {
            int? userId = null;
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (int.TryParse(userIdStr, out int uid)) userId = uid;

            var res = await _newsService.CreateNewsAsync(request, userId, ct);
            return res.Success ? Ok(res) : BadRequest(res);
        }

        [HttpPut("{id}")]
        [Authorize(Roles = "SuperAdmin,Admin,ContentManager")]
        public async Task<IActionResult> UpdateNews(int id, [FromBody] UpdateNewsDto request, CancellationToken ct)
        {
            int? userId = null;
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (int.TryParse(userIdStr, out int uid)) userId = uid;

            var res = await _newsService.UpdateNewsAsync(id, request, userId, ct);
            return res.Success ? Ok(res) : BadRequest(res);
        }

        [HttpDelete("{id}")]
        [Authorize(Roles = "SuperAdmin,Admin")]
        public async Task<IActionResult> DeleteNews(int id, CancellationToken ct)
        {
            int? userId = null;
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (int.TryParse(userIdStr, out int uid)) userId = uid;

            var res = await _newsService.DeleteNewsAsync(id, userId, ct);
            return res.Success ? Ok(res) : BadRequest(res);
        }
    }

    [ApiController]
    [Route("api/[controller]")]
    public class FavoritesController : ControllerBase
    {
        private readonly IFavoriteService _favoriteService;

        public FavoritesController(IFavoriteService favoriteService)
        {
            _favoriteService = favoriteService;
        }

        [Authorize]
        [HttpGet]
        public async Task<IActionResult> GetFavorites(CancellationToken ct)
        {
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (!int.TryParse(userIdStr, out int userId)) return Unauthorized();

            var res = await _favoriteService.GetFavoritesAsync(userId, ct);
            return Ok(res);
        }

        [Authorize]
        [HttpPost("player/{playerId}")]
        public async Task<IActionResult> AddFavorite(int playerId, CancellationToken ct)
        {
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (!int.TryParse(userIdStr, out int userId)) return Unauthorized();

            var res = await _favoriteService.AddFavoriteAsync(userId, playerId, ct);
            return Ok(res);
        }

        [Authorize]
        [HttpDelete("player/{playerId}")]
        public async Task<IActionResult> RemoveFavorite(int playerId, CancellationToken ct)
        {
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (!int.TryParse(userIdStr, out int userId)) return Unauthorized();

            var res = await _favoriteService.RemoveFavoriteAsync(userId, playerId, ct);
            return Ok(res);
        }

        [Authorize]
        [HttpPost("follow/{playerId}")]
        public async Task<IActionResult> FollowPlayer(int playerId, CancellationToken ct)
        {
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (!int.TryParse(userIdStr, out int userId)) return Unauthorized();

            var res = await _favoriteService.FollowPlayerAsync(userId, playerId, ct);
            return Ok(res);
        }

        [Authorize]
        [HttpDelete("follow/{playerId}")]
        public async Task<IActionResult> UnfollowPlayer(int playerId, CancellationToken ct)
        {
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (!int.TryParse(userIdStr, out int userId)) return Unauthorized();

            var res = await _favoriteService.UnfollowPlayerAsync(userId, playerId, ct);
            return Ok(res);
        }
    }

    [ApiController]
    [Route("api/[controller]")]
    public class NotificationsController : ControllerBase
    {
        private readonly INotificationService _notificationService;

        public NotificationsController(INotificationService notificationService)
        {
            _notificationService = notificationService;
        }

        [Authorize]
        [HttpGet]
        public async Task<IActionResult> GetNotifications(CancellationToken ct)
        {
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (!int.TryParse(userIdStr, out int userId)) return Unauthorized();

            var res = await _notificationService.GetUserNotificationsAsync(userId, ct);
            return Ok(res);
        }

        [Authorize]
        [HttpPatch("{id}/read")]
        public async Task<IActionResult> MarkAsRead(int id, CancellationToken ct)
        {
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (!int.TryParse(userIdStr, out int userId)) return Unauthorized();

            var res = await _notificationService.MarkAsReadAsync(id, userId, ct);
            return Ok(res);
        }

        [Authorize]
        [HttpPatch("read-all")]
        public async Task<IActionResult> MarkAllAsRead(CancellationToken ct)
        {
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (!int.TryParse(userIdStr, out int userId)) return Unauthorized();

            var res = await _notificationService.MarkAllAsReadAsync(userId, ct);
            return Ok(res);
        }
    }

    [ApiController]
    [Route("api/[controller]")]
    public class DashboardController : ControllerBase
    {
        private readonly IDashboardService _dashboardService;

        public DashboardController(IDashboardService dashboardService)
        {
            _dashboardService = dashboardService;
        }

        [HttpGet]
        public async Task<IActionResult> GetSummary(CancellationToken ct)
        {
            var res = await _dashboardService.GetDashboardSummaryAsync(ct);
            return Ok(res);
        }
    }

    [ApiController]
    [Route("api/[controller]")]
    public class SearchController : ControllerBase
    {
        private readonly ISearchService _searchService;

        public SearchController(ISearchService searchService)
        {
            _searchService = searchService;
        }

        [HttpGet]
        public async Task<IActionResult> Search([FromQuery] string query, CancellationToken ct)
        {
            var res = await _searchService.SearchAsync(query, ct);
            return Ok(res);
        }
    }

    [ApiController]
    [Route("api/[controller]")]
    public class SettingsController : ControllerBase
    {
        private readonly ISettingsService _settingsService;

        public SettingsController(ISettingsService settingsService)
        {
            _settingsService = settingsService;
        }

        [HttpGet]
        public async Task<IActionResult> GetSettings(CancellationToken ct)
        {
            var res = await _settingsService.GetSettingsAsync(ct);
            return Ok(res);
        }

        [HttpPut("{key}")]
        public async Task<IActionResult> UpdateSetting(string key, [FromBody] object payload, CancellationToken ct)
        {
            string valueStr = "";
            if (payload is System.Text.Json.JsonElement element)
            {
                if (element.ValueKind == System.Text.Json.JsonValueKind.String)
                {
                    valueStr = element.GetString() ?? "";
                }
                else if (element.ValueKind == System.Text.Json.JsonValueKind.Object)
                {
                    if (element.TryGetProperty("value", out var v) || element.TryGetProperty("Value", out v) ||
                        element.TryGetProperty("settingValue", out v) || element.TryGetProperty("SettingValue", out v))
                    {
                        valueStr = v.GetString() ?? v.ToString();
                    }
                    else
                    {
                        valueStr = element.ToString();
                    }
                }
                else
                {
                    valueStr = element.ToString();
                }
            }
            else if (payload != null)
            {
                valueStr = payload.ToString() ?? "";
            }

            var res = await _settingsService.UpdateSettingAsync(key, valueStr, ct);
            return Ok(res);
        }
    }

    [ApiController]
    [Route("api/audit-logs")]
    [Authorize(Roles = "SuperAdmin,Admin")]
    public class AuditLogsController : ControllerBase
    {
        private readonly IAuditLogService _auditLogService;

        public AuditLogsController(IAuditLogService auditLogService)
        {
            _auditLogService = auditLogService;
        }

        [HttpGet]
        public async Task<IActionResult> GetAuditLogs([FromQuery] PaginationParams pagination, [FromQuery] string? module, CancellationToken ct)
        {
            var res = await _auditLogService.GetAuditLogsAsync(pagination, module, ct);
            return Ok(res);
        }
    }

    [ApiController]
    [Route("api/[controller]")]
    public class UploadController : ControllerBase
    {
        private readonly IFileStorageService _fileStorage;

        public UploadController(IFileStorageService fileStorage)
        {
            _fileStorage = fileStorage;
        }

        [HttpPost]
        [Authorize(Roles = "SuperAdmin,Admin,ContentManager")]
        public async Task<IActionResult> Upload(IFormFile file, [FromQuery] string folder = "general", CancellationToken ct = default)
        {
            if (file == null || file.Length == 0)
            {
                return BadRequest(ApiResponse<string>.Fail("Please select a valid file."));
            }

            var allowedExtensions = new[] { ".jpg", ".jpeg", ".png", ".webp", ".svg" };
            var ext = Path.GetExtension(file.FileName).ToLower();
            if (!System.Array.Exists(allowedExtensions, e => e == ext))
            {
                return BadRequest(ApiResponse<string>.Fail("File format not supported. Use JPG, PNG, WEBP, or SVG."));
            }

            using var stream = file.OpenReadStream();
            var url = await _fileStorage.UploadFileAsync(stream, file.FileName, folder, ct);

            return Ok(ApiResponse<string>.Ok(url, "File uploaded successfully"));
        }
    }

    [ApiController]
    [Route("api/[controller]")]
    [Authorize(Roles = "SuperAdmin,Admin")]
    public class UsersController : ControllerBase
    {
        private readonly IUnitOfWork _uow;

        public UsersController(IUnitOfWork uow)
        {
            _uow = uow;
        }

        [HttpGet]
        public async Task<IActionResult> GetUsers([FromQuery] PaginationParams pagination, CancellationToken ct)
        {
            var query = _uow.Repository<User>().Query(asNoTracking: true);
            if (!string.IsNullOrWhiteSpace(pagination.Search))
            {
                var s = pagination.Search.ToLower();
                query = query.Where(u => u.Name.ToLower().Contains(s) || u.Email.ToLower().Contains(s));
            }

            var total = await query.CountAsync(ct);
            var users = await query
                .OrderByDescending(u => u.CreatedAt)
                .Skip((pagination.PageNumber - 1) * pagination.PageSize)
                .Take(pagination.PageSize)
                .Select(u => new UserDto
                {
                    Id = u.Id,
                    Name = u.Name,
                    Email = u.Email,
                    Phone = u.Phone,
                    Role = u.Role,
                    ProfileImage = u.ProfileImage,
                    IsActive = u.IsActive,
                    CreatedAt = u.CreatedAt
                })
                .ToListAsync(ct);

            return Ok(ApiResponse<PagedResponse<UserDto>>.Ok(new PagedResponse<UserDto>(users, total, pagination.PageNumber, pagination.PageSize)));
        }

        [HttpPost]
        public async Task<IActionResult> CreateUser([FromBody] RegisterDto request, CancellationToken ct)
        {
            if (string.IsNullOrWhiteSpace(request.Name) || string.IsNullOrWhiteSpace(request.Email) || string.IsNullOrWhiteSpace(request.Password))
            {
                return BadRequest(ApiResponse<bool>.Fail("Name, Email, and Password are required."));
            }

            var callerRole = User.FindFirstValue(ClaimTypes.Role);
            var desiredRole = string.IsNullOrWhiteSpace(request.Role) ? "User" : request.Role;

            if (string.Equals(desiredRole, "SuperAdmin", System.StringComparison.OrdinalIgnoreCase) && !string.Equals(callerRole, "SuperAdmin", System.StringComparison.OrdinalIgnoreCase))
            {
                return BadRequest(ApiResponse<bool>.Fail("Only SuperAdmins are authorized to create SuperAdmin accounts."));
            }

            var existing = await _uow.Repository<User>().FirstOrDefaultAsync(u => u.Email.ToLower() == request.Email.Trim().ToLower(), ct);
            if (existing != null)
            {
                return BadRequest(ApiResponse<bool>.Fail("A user with this email address already exists."));
            }

            var user = new User
            {
                Name = request.Name.Trim(),
                Email = request.Email.Trim().ToLower(),
                Phone = request.Phone?.Trim(),
                PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password),
                Role = desiredRole,
                IsActive = true,
                CreatedAt = System.DateTime.UtcNow
            };

            await _uow.Repository<User>().AddAsync(user, ct);
            await _uow.SaveChangesAsync(ct);
            return Ok(ApiResponse<bool>.Ok(true, "User created successfully"));
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateUser(int id, [FromBody] UpdateUserDto request, CancellationToken ct)
        {
            var user = await _uow.Repository<User>().Query(asNoTracking: false).FirstOrDefaultAsync(u => u.Id == id, ct);
            if (user == null) return NotFound(ApiResponse<bool>.Fail("User not found"));

            var callerRole = User.FindFirstValue(ClaimTypes.Role);

            // Regular Admins cannot modify or suspend SuperAdmin accounts
            if (string.Equals(user.Role, "SuperAdmin", System.StringComparison.OrdinalIgnoreCase) && !string.Equals(callerRole, "SuperAdmin", System.StringComparison.OrdinalIgnoreCase))
            {
                return BadRequest(ApiResponse<bool>.Fail("Only SuperAdmins are authorized to modify SuperAdmin accounts."));
            }

            // Regular Admins cannot promote anyone to SuperAdmin
            if (!string.IsNullOrEmpty(request.Role) && string.Equals(request.Role, "SuperAdmin", System.StringComparison.OrdinalIgnoreCase) && !string.Equals(callerRole, "SuperAdmin", System.StringComparison.OrdinalIgnoreCase))
            {
                return BadRequest(ApiResponse<bool>.Fail("Only SuperAdmins are authorized to assign the SuperAdmin role."));
            }

            if (!string.IsNullOrEmpty(request.Name)) user.Name = request.Name;
            if (request.Phone != null) user.Phone = request.Phone;
            if (!string.IsNullOrEmpty(request.Role)) user.Role = request.Role;
            if (request.IsActive.HasValue) user.IsActive = request.IsActive.Value;
            if (!string.IsNullOrEmpty(request.NewPassword)) user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.NewPassword);
            user.UpdatedAt = System.DateTime.UtcNow;

            await _uow.SaveChangesAsync(ct);
            return Ok(ApiResponse<bool>.Ok(true, "User updated successfully"));
        }
    }
}
