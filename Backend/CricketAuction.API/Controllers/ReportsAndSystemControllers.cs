using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using CricketAuction.Application.Common;
using CricketAuction.Application.DTOs.AuditAndNotification;
using CricketAuction.Application.Interfaces.Services;

namespace CricketAuction.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Route("api/analytics")]
    public class ReportsController : ControllerBase
    {
        private readonly IReportService _reportService;

        public ReportsController(IReportService reportService)
        {
            _reportService = reportService;
        }

        [HttpGet("auction-summary/{auctionId}")]
        [HttpGet("auction/{auctionId}")]
        public async Task<IActionResult> GetAuctionSummary(int auctionId)
        {
            var result = await _reportService.GetAuctionSummaryReportAsync(auctionId);
            if (!result.Success) return NotFound(result);
            return Ok(result);
        }

        [HttpGet("leaderboard/{auctionId}")]
        public async Task<IActionResult> GetAuctionLeaderboard(int auctionId)
        {
            var result = await _reportService.GetAuctionLeaderboardAsync(auctionId);
            if (!result.Success) return NotFound(result);
            return Ok(result);
        }

        [HttpGet("dashboard-analytics")]
        public async Task<IActionResult> GetDashboardAnalytics([FromQuery] int? seasonId = null)
        {
            var result = await _reportService.GetDashboardAnalyticsAsync(seasonId);
            return Ok(result);
        }

        [HttpGet("export/summary-csv/{auctionId}")]
        [HttpGet("summary/{auctionId}/export")]
        public async Task<IActionResult> ExportSummaryCsv(int auctionId)
        {
            var bytes = await _reportService.ExportAuctionSummaryCsvAsync(auctionId);
            return File(bytes, "text/csv", $"Auction_Summary_{auctionId}.csv");
        }

        [HttpGet("export/purchases-csv/{auctionId}")]
        [HttpGet("purchases/{auctionId}/export")]
        public async Task<IActionResult> ExportPurchasesCsv(int auctionId)
        {
            var bytes = await _reportService.ExportTeamPurchasesCsvAsync(auctionId);
            return File(bytes, "text/csv", $"Team_Purchases_{auctionId}.csv");
        }

        [HttpGet("export/bids-csv/{auctionId}")]
        [HttpGet("bids/{auctionId}/export")]
        public async Task<IActionResult> ExportBidsCsv(int auctionId)
        {
            var bytes = await _reportService.ExportBidHistoryCsvAsync(auctionId);
            return File(bytes, "text/csv", $"Bid_History_{auctionId}.csv");
        }

        [HttpGet("export/transactions-csv")]
        public async Task<IActionResult> ExportTransactionsCsv([FromQuery] int? teamId = null, [FromQuery] int? auctionId = null)
        {
            var bytes = await _reportService.ExportPurseTransactionsCsvAsync(teamId, auctionId);
            return File(bytes, "text/csv", $"Purse_Transactions_{teamId ?? auctionId ?? 0}.csv");
        }
    }

    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class NotificationsController : ControllerBase
    {
        private readonly INotificationService _notificationService;

        public NotificationsController(INotificationService notificationService)
        {
            _notificationService = notificationService;
        }

        [HttpGet]
        public async Task<IActionResult> GetNotifications([FromQuery] PaginationParams pagination)
        {
            var result = await _notificationService.GetUserNotificationsAsync(pagination);
            return Ok(result);
        }

        [HttpPost("{id}/read")]
        public async Task<IActionResult> MarkAsRead(int id)
        {
            var result = await _notificationService.MarkAsReadAsync(id);
            return Ok(result);
        }

        [HttpPost("read-all")]
        public async Task<IActionResult> MarkAllAsRead()
        {
            var result = await _notificationService.MarkAllAsReadAsync();
            return Ok(result);
        }
    }

    [ApiController]
    [Route("api/[controller]")]
    [Route("api/audit-logs")]
    [Authorize(Roles = "SuperAdmin,Admin")]
    public class AuditLogsController : ControllerBase
    {
        private readonly IAuditService _auditService;

        public AuditLogsController(IAuditService auditService)
        {
            _auditService = auditService;
        }

        [HttpGet]
        public async Task<IActionResult> GetAuditLogs([FromQuery] PaginationParams pagination, [FromQuery] string? module = null)
        {
            var result = await _auditService.GetAuditLogsAsync(pagination, module);
            return Ok(result);
        }
    }

    [ApiController]
    [Route("api/[controller]")]
    [Route("api/system-settings")]
    public class SystemSettingsController : ControllerBase
    {
        private readonly ISystemSettingService _systemSettingService;

        public SystemSettingsController(ISystemSettingService systemSettingService)
        {
            _systemSettingService = systemSettingService;
        }

        [HttpGet]
        public async Task<IActionResult> GetSettings()
        {
            var result = await _systemSettingService.GetSettingsAsync();
            return Ok(result);
        }

        [HttpPut]
        [HttpPost]
        [Authorize(Roles = "SuperAdmin,Admin")]
        public async Task<IActionResult> UpdateSetting([FromBody] UpdateSystemSettingDto request)
        {
            var result = await _systemSettingService.UpdateSettingAsync(request);
            if (!result.Success) return BadRequest(result);
            return Ok(result);
        }
    }
}
