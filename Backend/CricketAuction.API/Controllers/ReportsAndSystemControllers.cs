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

    [ApiController]
    [Route("api/system")]
    [AllowAnonymous]
    public class MongoStatusController : ControllerBase
    {
        private readonly MongoDB.Driver.IMongoClient _mongoClient;
        private readonly Microsoft.Extensions.Configuration.IConfiguration _configuration;
        private readonly CricketAuction.Persistence.Context.CricketAuctionDbContext _context;

        public MongoStatusController(
            MongoDB.Driver.IMongoClient mongoClient, 
            Microsoft.Extensions.Configuration.IConfiguration configuration,
            CricketAuction.Persistence.Context.CricketAuctionDbContext context)
        {
            _mongoClient = mongoClient;
            _configuration = configuration;
            _context = context;
        }

        [HttpGet("mongo-status")]
        public async Task<IActionResult> GetMongoStatus()
        {
            var databaseName = _configuration["DatabaseName"] ?? "CricketEcosystemDb";
            var db = _mongoClient.GetDatabase(databaseName);
            
            var collectionsCursor = await db.ListCollectionNamesAsync();
            var collections = await MongoDB.Driver.IAsyncCursorExtensions.ToListAsync<string>(collectionsCursor);

            var collectionStats = new System.Collections.Generic.Dictionary<string, long>();
            foreach (var colName in collections)
            {
                var count = await db.GetCollection<MongoDB.Bson.BsonDocument>(colName).CountDocumentsAsync(new MongoDB.Bson.BsonDocument());
                collectionStats[colName] = count;
            }

            return Ok(new
            {
                success = true,
                databaseName,
                totalCollections = collections.Count,
                collections = collectionStats
            });
        }

        [HttpPost("mongo-seed")]
        public async Task<IActionResult> ForceSeed()
        {
            await CricketAuction.Persistence.Seed.DbInitializer.SeedAsync(_context);
            return await GetMongoStatus();
        }

        [HttpPost("clear-all-data")]
        public async Task<IActionResult> ClearAllData([FromQuery] bool clearPlayers = false)
        {
            var databaseName = _configuration["DatabaseName"] ?? "CricketEcosystemDb";
            var db = _mongoClient.GetDatabase(databaseName);
            
            var clearedCollections = new System.Collections.Generic.Dictionary<string, long>();

            // 1. Collections to completely wipe in Auction System:
            var auctionCollectionsToWipe = new System.Collections.Generic.List<string>
            {
                "Auction_Seasons",
                "Auction_Auctions",
                "Auction_Rules",
                "Auction_BidIncrementRules",
                "Auction_Teams",
                "Auction_TeamUsers",
                "Auction_TeamSquads",
                "Auction_TeamPurseTransactions",
                "Auction_PlayerRegistrations",
                "Auction_PlayerRetentions",
                "Auction_PlayerReleases",
                "Auction_PlayerSeasonStats",
                "Auction_Queues",
                "Auction_Bids",
                "Auction_Results",
                "Auction_Notifications",
                "Auction_AuditLogs"
            };

            if (clearPlayers)
            {
                auctionCollectionsToWipe.Add("Auction_Players");
                auctionCollectionsToWipe.Add("Auction_PlayerCareerStats");
            }

            foreach (var colName in auctionCollectionsToWipe)
            {
                var col = db.GetCollection<MongoDB.Bson.BsonDocument>(colName);
                var count = await col.CountDocumentsAsync(new MongoDB.Bson.BsonDocument());
                await col.DeleteManyAsync(new MongoDB.Bson.BsonDocument());
                clearedCollections[colName] = count;
            }

            // 2. Clear non-SuperAdmin/non-admin users in Auction_Users (keep superadmin and admin)
            var usersCol = db.GetCollection<MongoDB.Bson.BsonDocument>("Auction_Users");
            var nonAdminFilter = MongoDB.Driver.Builders<MongoDB.Bson.BsonDocument>.Filter.Nin("Username", new[] { "superadmin", "admin" });
            var deletedUsers = await usersCol.DeleteManyAsync(nonAdminFilter);
            clearedCollections["Auction_Users (Non-Admin Removed)"] = deletedUsers.DeletedCount;

            // 3. Collections to completely wipe in CricketHeroes System:
            var heroesCollectionsToWipe = new System.Collections.Generic.List<string>
            {
                "Heroes_Tournaments",
                "Heroes_TournamentTeams",
                "Heroes_Teams",
                "Heroes_PlayerTeams",
                "Heroes_Matches",
                "Heroes_MatchInnings",
                "Heroes_BattingPerformances",
                "Heroes_BowlingPerformances",
                "Heroes_FieldingPerformances",
                "Heroes_BallByBalls",
                "Heroes_Partnerships",
                "Heroes_HeroScores",
                "Heroes_PlayerRankings",
                "Heroes_PlayerAchievements",
                "Heroes_CricketRecords",
                "Heroes_News",
                "Heroes_FavoritePlayers",
                "Heroes_FollowedPlayers",
                "Heroes_Notifications",
                "Heroes_AuditLogs",
                "Heroes_RefreshTokens"
            };

            if (clearPlayers)
            {
                heroesCollectionsToWipe.Add("Heroes_Players");
                heroesCollectionsToWipe.Add("Heroes_PlayerCareerStats");
            }

            foreach (var colName in heroesCollectionsToWipe)
            {
                var col = db.GetCollection<MongoDB.Bson.BsonDocument>(colName);
                var count = await col.CountDocumentsAsync(new MongoDB.Bson.BsonDocument());
                await col.DeleteManyAsync(new MongoDB.Bson.BsonDocument());
                clearedCollections[colName] = count;
            }

            // 4. In Heroes_Users, keep superadmin/admin user ('admin@cricketheroes.com')
            var heroesUsersCol = db.GetCollection<MongoDB.Bson.BsonDocument>("Heroes_Users");
            var heroesNonAdminFilter = MongoDB.Driver.Builders<MongoDB.Bson.BsonDocument>.Filter.Nin("Email", new[] { "admin@cricketheroes.com" });
            var deletedHeroesUsers = await heroesUsersCol.DeleteManyAsync(heroesNonAdminFilter);
            clearedCollections["Heroes_Users (Non-Admin Removed)"] = deletedHeroesUsers.DeletedCount;

            return Ok(new
            {
                success = true,
                message = "All tournament, match, auction, team and non-admin operational data cleared. SuperAdmin logins preserved.",
                cleared = clearedCollections
            });
        }
    }
}
