using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using AutoMapper;
using CsvHelper;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using CricketAuction.Application.Common;
using CricketAuction.Application.DTOs.AuditAndNotification;
using CricketAuction.Application.DTOs.Bidding;
using CricketAuction.Application.DTOs.Reports;
using CricketAuction.Application.Interfaces.Repositories;
using CricketAuction.Application.Interfaces.Services;
using CricketAuction.Domain.Entities;
using CricketAuction.Domain.Enums;

namespace CricketAuction.Infrastructure.Services
{
    public class ReportService : IReportService
    {
        private readonly IUnitOfWork _unitOfWork;
        private readonly IMapper _mapper;
        private readonly IMemoryCache _cache;

        public ReportService(IUnitOfWork unitOfWork, IMapper mapper, IMemoryCache cache)
        {
            _unitOfWork = unitOfWork;
            _mapper = mapper;
            _cache = cache;
        }

        public async Task<ApiResponse<AuctionSummaryReportDto>> GetAuctionSummaryReportAsync(int auctionId)
        {
            var auctions = await _unitOfWork.Auctions.GetAsync(
                a => a.Id == auctionId,
                includes: new List<System.Linq.Expressions.Expression<Func<Auction, object>>>
                {
                    a => a.Season,
                    a => a.Registrations,
                    a => a.Results,
                    a => a.Bids
                }
            );
            var auction = auctions.FirstOrDefault();

            if (auction == null)
            {
                return ApiResponse<AuctionSummaryReportDto>.Fail("Auction not found.");
            }

            var results = await _unitOfWork.AuctionResults.GetAsync(
                r => r.AuctionId == auctionId,
                includes: new List<System.Linq.Expressions.Expression<Func<AuctionResult, object>>>
                {
                    r => r.Player,
                    r => r.WinningTeam!
                }
            );

            var soldResults = results.Where(r => r.ResultType == AuctionResultType.Sold).ToList();
            var unsoldResults = results.Where(r => r.ResultType == AuctionResultType.Unsold).ToList();

            var teams = await _unitOfWork.Teams.GetAsync(
                t => t.SeasonId == auction.SeasonId && !t.IsDeleted && t.Status,
                includes: new List<System.Linq.Expressions.Expression<Func<Team, object>>> { t => t.SquadMembers }
            );

            var teamSpendings = teams.Select(t =>
            {
                var teamSold = soldResults.Where(r => r.WinningTeamId == t.Id).ToList();
                return new TeamSpendingSummaryDto
                {
                    TeamId = t.Id,
                    TeamName = t.TeamName,
                    Logo = t.Logo,
                    PrimaryColor = t.PrimaryColor,
                    InitialPurse = t.InitialPurse,
                    SpentAmount = t.InitialPurse - t.CurrentPurse,
                    RemainingPurse = t.CurrentPurse,
                    TotalPlayersBought = teamSold.Count,
                    OverseasBought = teamSold.Count(r => r.Player.IsOverseas),
                    DomesticBought = teamSold.Count(r => !r.Player.IsOverseas),
                    HighestPurchase = teamSold.Any() ? teamSold.Max(r => r.FinalPrice) : 0,
                    AveragePurchase = teamSold.Any() ? teamSold.Average(r => r.FinalPrice) : 0
                };
            }).ToList();

            var categories = await _unitOfWork.PlayerCategories.GetAllAsync();
            var categoryBreakdown = categories.Select(c =>
            {
                var regs = auction.Registrations.Where(r => r.CategoryId == c.Id).ToList();
                var catSold = soldResults.Where(r => regs.Any(rg => rg.PlayerId == r.PlayerId)).ToList();
                return new CategorySummaryDto
                {
                    CategoryName = c.Name,
                    TotalPlayers = regs.Count,
                    SoldCount = catSold.Count,
                    UnsoldCount = regs.Count - catSold.Count,
                    TotalSpent = catSold.Sum(r => r.FinalPrice),
                    AveragePrice = catSold.Any() ? catSold.Average(r => r.FinalPrice) : 0
                };
            }).ToList();

            var roleBreakdown = Enum.GetValues<PlayerType>().Select(pt =>
            {
                var rolePlayers = results.Where(r => r.Player.PlayerType == pt).ToList();
                var roleSold = rolePlayers.Where(r => r.ResultType == AuctionResultType.Sold).ToList();
                return new RoleSummaryDto
                {
                    PlayerType = pt,
                    TotalPlayers = rolePlayers.Count,
                    SoldCount = roleSold.Count,
                    TotalSpent = roleSold.Sum(r => r.FinalPrice),
                    AveragePrice = roleSold.Any() ? roleSold.Average(r => r.FinalPrice) : 0
                };
            }).ToList();

            var topResult = soldResults.OrderByDescending(r => r.FinalPrice).FirstOrDefault();
            var mostActiveTeam = teams.OrderByDescending(t => soldResults.Count(r => r.WinningTeamId == t.Id)).FirstOrDefault()?.TeamName;

            var report = new AuctionSummaryReportDto
            {
                AuctionId = auction.Id,
                AuctionName = auction.Name,
                SeasonName = auction.Season.Name,
                StartDate = auction.StartDate,
                Status = auction.Status,
                TotalRegisteredPlayers = auction.Registrations.Count,
                TotalSoldPlayers = soldResults.Count,
                TotalUnsoldPlayers = unsoldResults.Count,
                TotalSpent = soldResults.Sum(r => r.FinalPrice),
                AveragePlayerPrice = soldResults.Any() ? soldResults.Average(r => r.FinalPrice) : 0,
                HighestPrice = soldResults.Any() ? soldResults.Max(r => r.FinalPrice) : 0,
                LowestPrice = soldResults.Any() ? soldResults.Min(r => r.FinalPrice) : 0,
                MostExpensivePlayer = topResult != null ? _mapper.Map<AuctionResultDto>(topResult) : null,
                MostActiveTeam = mostActiveTeam,
                TotalBidsPlaced = auction.Bids.Count,
                TotalBidVolume = auction.Bids.Sum(b => b.BidAmount),
                TeamSpendings = teamSpendings,
                CategoryBreakdown = categoryBreakdown,
                RoleBreakdown = roleBreakdown
            };

            return ApiResponse<AuctionSummaryReportDto>.Ok(report);
        }

        public async Task<ApiResponse<AuctionLeaderboardDto>> GetAuctionLeaderboardAsync(int auctionId)
        {
            var summary = await GetAuctionSummaryReportAsync(auctionId);
            if (!summary.Success || summary.Data == null)
            {
                return ApiResponse<AuctionLeaderboardDto>.Fail(summary.Message);
            }

            var results = await _unitOfWork.AuctionResults.GetAsync(
                r => r.AuctionId == auctionId && r.ResultType == AuctionResultType.Sold,
                orderBy: q => q.OrderByDescending(r => r.FinalPrice),
                includes: new List<System.Linq.Expressions.Expression<Func<AuctionResult, object>>>
                {
                    r => r.Player,
                    r => r.WinningTeam!
                }
            );

            var topBuys = _mapper.Map<List<AuctionResultDto>>(results.Take(10).ToList());

            var leaderboard = new AuctionLeaderboardDto
            {
                TopPurchases = topBuys,
                MostSpentTeams = summary.Data.TeamSpendings.OrderByDescending(t => t.SpentAmount).ToList(),
                MostPlayersBoughtTeams = summary.Data.TeamSpendings.OrderByDescending(t => t.TotalPlayersBought).ToList(),
                TopRemainingPurseTeams = summary.Data.TeamSpendings.OrderByDescending(t => t.RemainingPurse).ToList()
            };

            return ApiResponse<AuctionLeaderboardDto>.Ok(leaderboard);
        }

        public async Task<ApiResponse<DashboardAnalyticsDto>> GetDashboardAnalyticsAsync(int? seasonId = null)
        {
            string cacheKey = $"auction_dashboard_analytics_{seasonId?.ToString() ?? "all"}";
            if (_cache.TryGetValue(cacheKey, out DashboardAnalyticsDto? cached) && cached != null)
            {
                return ApiResponse<DashboardAnalyticsDto>.Ok(cached);
            }

            var totalSeasons = await _unitOfWork.Seasons.CountAsync(s => !s.IsDeleted);
            var activeAuctions = await _unitOfWork.Auctions.CountAsync(a => a.Status == AuctionStatus.Live && !a.IsDeleted);
            var totalTeams = await _unitOfWork.Teams.CountAsync(t => !t.IsDeleted && (!seasonId.HasValue || t.SeasonId == seasonId.Value));
            var totalPlayers = await _unitOfWork.Players.CountAsync(p => !p.IsDeleted);

            var results = await _unitOfWork.AuctionResults.GetAsync(
                includes: new List<System.Linq.Expressions.Expression<Func<AuctionResult, object>>>
                {
                    r => r.Player,
                    r => r.WinningTeam!
                }
            );

            var soldResults = results.Where(r => r.ResultType == AuctionResultType.Sold).ToList();
            var unsoldResults = results.Where(r => r.ResultType == AuctionResultType.Unsold).ToList();

            var totalBids = await _unitOfWork.AuctionBids.CountAsync();

            var teams = await _unitOfWork.Teams.GetAsync(
                t => !t.IsDeleted && (!seasonId.HasValue || t.SeasonId == seasonId.Value),
                includes: new List<System.Linq.Expressions.Expression<Func<Team, object>>> { t => t.SquadMembers }
            );

            var teamPurseStats = teams.Select(t => new TeamSpendingSummaryDto
            {
                TeamId = t.Id,
                TeamName = t.TeamName,
                Logo = t.Logo,
                PrimaryColor = t.PrimaryColor,
                InitialPurse = t.InitialPurse,
                SpentAmount = t.InitialPurse - t.CurrentPurse,
                RemainingPurse = t.CurrentPurse,
                TotalPlayersBought = soldResults.Count(r => r.WinningTeamId == t.Id),
                HighestPurchase = soldResults.Where(r => r.WinningTeamId == t.Id).Any() ? soldResults.Where(r => r.WinningTeamId == t.Id).Max(r => r.FinalPrice) : 0
            }).ToList();

            var topBuys = _mapper.Map<List<AuctionResultDto>>(soldResults.OrderByDescending(r => r.FinalPrice).Take(5).ToList());

            var analytics = new DashboardAnalyticsDto
            {
                TotalSeasons = totalSeasons,
                ActiveAuctions = activeAuctions,
                TotalTeams = totalTeams,
                TotalPlayers = totalPlayers,
                SoldPlayers = soldResults.Count,
                UnsoldPlayers = unsoldResults.Count,
                TotalSpending = soldResults.Sum(r => r.FinalPrice),
                TotalBids = totalBids,
                TeamPurseStats = teamPurseStats,
                RecentTopBuys = topBuys
            };

            _cache.Set(cacheKey, analytics, TimeSpan.FromSeconds(30));
            return ApiResponse<DashboardAnalyticsDto>.Ok(analytics);
        }

        public async Task<byte[]> ExportAuctionSummaryCsvAsync(int auctionId)
        {
            var summary = await GetAuctionSummaryReportAsync(auctionId);
            using var memoryStream = new MemoryStream();
            using var writer = new StreamWriter(memoryStream, Encoding.UTF8);
            using var csv = new CsvWriter(writer, CultureInfo.InvariantCulture);

            csv.WriteField("Cricket Auction Summary Report");
            csv.NextRecord();
            csv.WriteField("Auction Name");
            csv.WriteField(summary.Data?.AuctionName);
            csv.NextRecord();
            csv.WriteField("Total Registered");
            csv.WriteField(summary.Data?.TotalRegisteredPlayers);
            csv.NextRecord();
            csv.WriteField("Sold Players");
            csv.WriteField(summary.Data?.TotalSoldPlayers);
            csv.NextRecord();
            csv.WriteField("Unsold Players");
            csv.WriteField(summary.Data?.TotalUnsoldPlayers);
            csv.NextRecord();
            csv.WriteField("Total Spent (INR)");
            csv.WriteField(summary.Data?.TotalSpent);
            csv.NextRecord();
            csv.NextRecord();

            csv.WriteField("Team Wise Spending");
            csv.NextRecord();
            csv.WriteRecord(new { TeamName = "Team Name", InitialPurse = "Initial Purse", Spent = "Spent", Remaining = "Remaining", Bought = "Bought" });
            csv.NextRecord();

            if (summary.Data?.TeamSpendings != null)
            {
                foreach (var t in summary.Data.TeamSpendings)
                {
                    csv.WriteRecord(new
                    {
                        TeamName = t.TeamName,
                        InitialPurse = $"₹{(t.InitialPurse / 10000000m):F2} Cr",
                        Spent = $"₹{(t.SpentAmount / 10000000m):F2} Cr",
                        Remaining = $"₹{(t.RemainingPurse / 10000000m):F2} Cr",
                        Bought = t.TotalPlayersBought
                    });
                    csv.NextRecord();
                }
            }

            await writer.FlushAsync();
            return memoryStream.ToArray();
        }

        public async Task<byte[]> ExportTeamPurchasesCsvAsync(int auctionId)
        {
            var results = await _unitOfWork.AuctionResults.GetAsync(
                r => r.AuctionId == auctionId && r.ResultType == AuctionResultType.Sold,
                orderBy: q => q.OrderBy(r => r.WinningTeam!.TeamName).ThenByDescending(r => r.FinalPrice),
                includes: new List<System.Linq.Expressions.Expression<Func<AuctionResult, object>>>
                {
                    r => r.Player,
                    r => r.WinningTeam!
                }
            );

            using var memoryStream = new MemoryStream();
            using var writer = new StreamWriter(memoryStream, Encoding.UTF8);
            using var csv = new CsvWriter(writer, CultureInfo.InvariantCulture);

            csv.WriteField("Team");
            csv.WriteField("Player Name");
            csv.WriteField("Role");
            csv.WriteField("Country");
            csv.WriteField("Base Price (INR)");
            csv.WriteField("Sold Price (INR)");
            csv.WriteField("Sold Date");
            csv.NextRecord();

            foreach (var r in results)
            {
                csv.WriteField(r.WinningTeam?.TeamName ?? "N/A");
                csv.WriteField(r.Player.DisplayName);
                csv.WriteField(r.Player.PlayerType.ToString());
                csv.WriteField(r.Player.Country);
                csv.WriteField($"₹{(r.BasePrice / 10000000m):F2} Cr");
                csv.WriteField($"₹{(r.FinalPrice / 10000000m):F2} Cr");
                csv.WriteField(r.SoldAt.ToString("yyyy-MM-dd HH:mm:ss"));
                csv.NextRecord();
            }

            await writer.FlushAsync();
            return memoryStream.ToArray();
        }

        public async Task<byte[]> ExportBidHistoryCsvAsync(int auctionId)
        {
            var bids = await _unitOfWork.AuctionBids.GetAsync(
                b => b.AuctionId == auctionId,
                orderBy: q => q.OrderBy(b => b.PlayerId).ThenBy(b => b.BidSequence),
                includes: new List<System.Linq.Expressions.Expression<Func<AuctionBid, object>>>
                {
                    b => b.Player,
                    b => b.Team
                }
            );

            using var memoryStream = new MemoryStream();
            using var writer = new StreamWriter(memoryStream, Encoding.UTF8);
            using var csv = new CsvWriter(writer, CultureInfo.InvariantCulture);

            csv.WriteField("Player Name");
            csv.WriteField("Sequence");
            csv.WriteField("Bidding Team");
            csv.WriteField("Bid Amount (INR)");
            csv.WriteField("Bid Time (UTC)");
            csv.WriteField("Valid");
            csv.NextRecord();

            foreach (var b in bids)
            {
                csv.WriteField(b.Player.DisplayName);
                csv.WriteField(b.BidSequence);
                csv.WriteField(b.Team.TeamName);
                csv.WriteField($"₹{(b.BidAmount / 10000000m):F2} Cr");
                csv.WriteField(b.BidTime.ToString("yyyy-MM-dd HH:mm:ss"));
                csv.WriteField(b.IsValid ? "Yes" : "No");
                csv.NextRecord();
            }

            await writer.FlushAsync();
            return memoryStream.ToArray();
        }

        public async Task<byte[]> ExportPurseTransactionsCsvAsync(int? teamId = null, int? auctionId = null)
        {
            var txs = await _unitOfWork.TeamPurseTransactions.GetAsync(
                t => (!teamId.HasValue || t.TeamId == teamId.Value) &&
                     (!auctionId.HasValue || t.AuctionId == auctionId.Value),
                orderBy: q => q.OrderByDescending(t => t.CreatedAt),
                includes: new List<System.Linq.Expressions.Expression<Func<TeamPurseTransaction, object>>>
                {
                    t => t.Team,
                    t => t.Player!
                }
            );

            using var memoryStream = new MemoryStream();
            using var writer = new StreamWriter(memoryStream, Encoding.UTF8);
            using var csv = new CsvWriter(writer, CultureInfo.InvariantCulture);

            csv.WriteField("Team");
            csv.WriteField("Transaction Type");
            csv.WriteField("Amount (INR)");
            csv.WriteField("Balance Before (INR)");
            csv.WriteField("Balance After (INR)");
            csv.WriteField("Description");
            csv.WriteField("Date");
            csv.NextRecord();

            foreach (var t in txs)
            {
                csv.WriteField(t.Team.TeamName);
                csv.WriteField(t.TransactionType.ToString());
                csv.WriteField($"₹{(t.Amount / 10000000m):F2} Cr");
                csv.WriteField($"₹{(t.BalanceBefore / 10000000m):F2} Cr");
                csv.WriteField($"₹{(t.BalanceAfter / 10000000m):F2} Cr");
                csv.WriteField(t.Description);
                csv.WriteField(t.CreatedAt.ToString("yyyy-MM-dd HH:mm:ss"));
                csv.NextRecord();
            }

            await writer.FlushAsync();
            return memoryStream.ToArray();
        }
    }

    public class NotificationService : INotificationService
    {
        private readonly IUnitOfWork _unitOfWork;
        private readonly IMapper _mapper;
        private readonly ICurrentUserService _currentUserService;
        private readonly IAuctionBroadcaster _broadcaster;

        public NotificationService(
            IUnitOfWork unitOfWork,
            IMapper mapper,
            ICurrentUserService currentUserService,
            IAuctionBroadcaster broadcaster)
        {
            _unitOfWork = unitOfWork;
            _mapper = mapper;
            _currentUserService = currentUserService;
            _broadcaster = broadcaster;
        }

        public async Task<ApiResponse<PagedResponse<NotificationDto>>> GetUserNotificationsAsync(PaginationParams pagination)
        {
            var userId = _currentUserService.UserId;
            var teamId = _currentUserService.TeamId;

            var paged = await _unitOfWork.Notifications.GetPagedAsync(
                pagination,
                predicate: n => (userId.HasValue && n.UserId == userId.Value) ||
                                (teamId.HasValue && n.TeamId == teamId.Value) ||
                                (!n.UserId.HasValue && !n.TeamId.HasValue),
                orderBy: q => q.OrderByDescending(n => n.CreatedAt)
            );

            var dtos = _mapper.Map<List<NotificationDto>>(paged.Items);
            return ApiResponse<PagedResponse<NotificationDto>>.Ok(new PagedResponse<NotificationDto>(dtos, paged.TotalRecords, pagination.PageNumber, pagination.PageSize));
        }

        public async Task<ApiResponse> MarkAsReadAsync(int notificationId)
        {
            var notif = await _unitOfWork.Notifications.GetByIdAsync(notificationId);
            if (notif != null)
            {
                notif.IsRead = true;
                await _unitOfWork.Notifications.UpdateAsync(notif);
                await _unitOfWork.SaveChangesAsync();
            }
            return ApiResponse.Ok();
        }

        public async Task<ApiResponse> MarkAllAsReadAsync()
        {
            var userId = _currentUserService.UserId;
            var teamId = _currentUserService.TeamId;

            var notifs = await _unitOfWork.Notifications.GetAsync(
                n => !n.IsRead && ((userId.HasValue && n.UserId == userId.Value) || (teamId.HasValue && n.TeamId == teamId.Value))
            );

            foreach (var n in notifs)
            {
                n.IsRead = true;
                await _unitOfWork.Notifications.UpdateAsync(n);
            }

            await _unitOfWork.SaveChangesAsync();
            return ApiResponse.Ok();
        }

        public async Task CreateNotificationAsync(int? userId, int? teamId, string title, string message, NotificationType type, string? referenceId = null)
        {
            var notif = new Notification
            {
                UserId = userId,
                TeamId = teamId,
                Title = title,
                Message = message,
                NotificationType = type,
                ReferenceId = referenceId,
                IsRead = false,
                CreatedAt = DateTime.UtcNow
            };

            await _unitOfWork.Notifications.AddAsync(notif);
            await _unitOfWork.SaveChangesAsync();

            var dto = _mapper.Map<NotificationDto>(notif);
            if (userId.HasValue)
            {
                await _broadcaster.SendUserNotificationAsync(userId.Value, dto);
            }
            if (teamId.HasValue)
            {
                await _broadcaster.SendTeamNotificationAsync(teamId.Value, dto);
            }
        }
    }

    public class AuditService : IAuditService
    {
        private readonly IUnitOfWork _unitOfWork;
        private readonly IMapper _mapper;
        private readonly ICurrentUserService _currentUserService;

        public AuditService(IUnitOfWork unitOfWork, IMapper mapper, ICurrentUserService currentUserService)
        {
            _unitOfWork = unitOfWork;
            _mapper = mapper;
            _currentUserService = currentUserService;
        }

        public async Task<ApiResponse<PagedResponse<AuditLogDto>>> GetAuditLogsAsync(PaginationParams pagination, string? module = null)
        {
            var paged = await _unitOfWork.AuditLogs.GetPagedAsync(
                pagination,
                predicate: a => (string.IsNullOrEmpty(module) || a.Module == module) &&
                                (string.IsNullOrEmpty(pagination.SearchTerm) ||
                                 a.Action.Contains(pagination.SearchTerm) ||
                                 a.Module.Contains(pagination.SearchTerm) ||
                                 (a.User != null && a.User.Username.Contains(pagination.SearchTerm))),
                orderBy: q => q.OrderByDescending(a => a.CreatedAt),
                includes: new List<System.Linq.Expressions.Expression<Func<AuditLog, object>>> { a => a.User! }
            );

            var dtos = _mapper.Map<List<AuditLogDto>>(paged.Items);
            return ApiResponse<PagedResponse<AuditLogDto>>.Ok(new PagedResponse<AuditLogDto>(dtos, paged.TotalRecords, pagination.PageNumber, pagination.PageSize));
        }

        public async Task LogActionAsync(string action, string module, string entityName, string? entityId = null, string? oldValue = null, string? newValue = null)
        {
            try
            {
                var log = new AuditLog
                {
                    UserId = _currentUserService.UserId,
                    Action = action,
                    Module = module,
                    EntityName = entityName,
                    EntityId = entityId,
                    OldValue = oldValue,
                    NewValue = newValue,
                    IPAddress = _currentUserService.IpAddress,
                    CreatedAt = DateTime.UtcNow
                };

                await _unitOfWork.AuditLogs.AddAsync(log);
                await _unitOfWork.SaveChangesAsync();
            }
            catch
            {
                // Non-fatal: Audit logging should never bubble up to break primary operations
            }
        }
    }

    public class SystemSettingService : ISystemSettingService
    {
        private readonly IUnitOfWork _unitOfWork;
        private readonly IMapper _mapper;
        private readonly IAuditService _auditService;

        public SystemSettingService(IUnitOfWork unitOfWork, IMapper mapper, IAuditService auditService)
        {
            _unitOfWork = unitOfWork;
            _mapper = mapper;
            _auditService = auditService;
        }

        public async Task<ApiResponse<List<SystemSettingDto>>> GetSettingsAsync()
        {
            var settings = await _unitOfWork.SystemSettings.GetAllAsync();
            return ApiResponse<List<SystemSettingDto>>.Ok(_mapper.Map<List<SystemSettingDto>>(settings));
        }

        public async Task<ApiResponse<SystemSettingDto>> UpdateSettingAsync(UpdateSystemSettingDto request)
        {
            var settings = await _unitOfWork.SystemSettings.GetAsync(s => s.SettingKey == request.SettingKey);
            var setting = settings.FirstOrDefault();

            if (setting == null)
            {
                setting = new SystemSetting
                {
                    SettingKey = request.SettingKey,
                    SettingValue = request.SettingValue
                };
                await _unitOfWork.SystemSettings.AddAsync(setting);
            }
            else
            {
                var oldVal = setting.SettingValue;
                setting.SettingValue = request.SettingValue;
                await _unitOfWork.SystemSettings.UpdateAsync(setting);
                await _auditService.LogActionAsync("SETTING_UPDATED", "Settings", "SystemSetting", setting.SettingKey, oldVal, request.SettingValue);
            }

            await _unitOfWork.SaveChangesAsync();
            return ApiResponse<SystemSettingDto>.Ok(_mapper.Map<SystemSettingDto>(setting), "Setting updated.");
        }
    }
}
