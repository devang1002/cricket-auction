using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using CricketAuction.Application.Common;
using CricketAuction.Application.DTOs.AuditAndNotification;
using CricketAuction.Application.DTOs.Auth;
using CricketAuction.Application.DTOs.Bidding;
using CricketAuction.Application.DTOs.Player;
using CricketAuction.Application.DTOs.Reports;
using CricketAuction.Application.DTOs.RetentionAndRelease;
using CricketAuction.Application.DTOs.SeasonAndAuction;
using CricketAuction.Application.DTOs.Team;
using CricketAuction.Domain.Enums;

namespace CricketAuction.Application.Interfaces.Services
{
    public interface ICurrentUserService
    {
        int? UserId { get; }
        string? Username { get; }
        string? Email { get; }
        UserRoleType? RoleType { get; }
        int? TeamId { get; }
        string? IpAddress { get; }
        bool IsAuthenticated { get; }
    }

    public interface IJwtService
    {
        string GenerateToken(UserDto user, out DateTime expiration);
        string GenerateRefreshToken();
        int? ValidateTokenAndGetUserId(string token);
    }

    public interface IAuctionBroadcaster
    {
        Task BroadcastBidPlacedAsync(int auctionId, BidResponseDto bid);
        Task BroadcastPlayerChangedAsync(int auctionId, LiveAuctionStateDto state);
        Task BroadcastAuctionStatusChangedAsync(int auctionId, AuctionStatus status, string message);
        Task BroadcastPlayerSoldAsync(int auctionId, AuctionResultDto result);
        Task BroadcastPlayerUnsoldAsync(int auctionId, AuctionResultDto result);
        Task BroadcastTimerTickAsync(int auctionId, int remainingSeconds, bool isPaused, bool? isDisabled = null);
        Task BroadcastPurseUpdatedAsync(int teamId, TeamDto team);
        Task SendUserNotificationAsync(int userId, NotificationDto notification);
        Task SendTeamNotificationAsync(int teamId, NotificationDto notification);
    }

    public interface IAuthService
    {
        Task<ApiResponse<LoginResponseDto>> LoginAsync(LoginRequestDto request);
        Task<ApiResponse<LoginResponseDto>> RefreshTokenAsync(RefreshTokenDto request);
        Task<ApiResponse<UserDto>> RegisterUserAsync(RegisterUserDto request);
        Task<ApiResponse<UserDto>> GetCurrentUserAsync();
        Task<ApiResponse<UserDto>> UpdateProfileAsync(UpdateProfileDto request);
        Task<ApiResponse> ChangePasswordAsync(ChangePasswordDto request);
        Task<ApiResponse<PagedResponse<UserDto>>> GetUsersAsync(PaginationParams pagination, UserRoleType? roleFilter = null);
        Task<ApiResponse<UserDto>> UpdateUserAsync(int id, UpdateUserDto request);
        Task<ApiResponse> DeleteUserAsync(int id);
        Task<ApiResponse<List<RoleDto>>> GetRolesAsync();
        Task<ApiResponse<List<PermissionDto>>> GetPermissionsAsync();
        Task<ApiResponse<List<PermissionDto>>> GetRolePermissionsAsync(int roleId);
        Task<ApiResponse<PermissionDto>> CreatePermissionAsync(CreatePermissionDto request);
        Task<ApiResponse> UpdateRolePermissionsAsync(UpdateRolePermissionsDto request);
    }

    public interface ISeasonService
    {
        Task<ApiResponse<PagedResponse<SeasonDto>>> GetSeasonsAsync(PaginationParams pagination);
        Task<ApiResponse<SeasonDto>> GetSeasonByIdAsync(int id);
        Task<ApiResponse<SeasonDto>> CreateSeasonAsync(CreateSeasonDto request);
        Task<ApiResponse<SeasonDto>> UpdateSeasonAsync(int id, UpdateSeasonDto request);
        Task<ApiResponse> DeleteSeasonAsync(int id);
    }

    public interface IAuctionService
    {
        Task<ApiResponse<PagedResponse<AuctionDto>>> GetAuctionsAsync(PaginationParams pagination, int? seasonId = null);
        Task<ApiResponse<AuctionDto>> GetAuctionByIdAsync(int id);
        Task<ApiResponse<AuctionDto>> CreateAuctionAsync(CreateAuctionDto request);
        Task<ApiResponse<AuctionDto>> UpdateAuctionAsync(int id, UpdateAuctionDto request);
        Task<ApiResponse> DeleteAuctionAsync(int id);
        
        Task<ApiResponse<AuctionRuleDto>> GetAuctionRuleAsync(int auctionId);
        Task<ApiResponse<AuctionRuleDto>> UpdateAuctionRuleAsync(int auctionId, AuctionRuleDto request);

        // Queue Management
        Task<ApiResponse<List<AuctionQueueItemDto>>> GetAuctionQueueAsync(int auctionId, int? setNumber = null);
        Task<ApiResponse> GenerateAuctionQueueAsync(GenerateQueueRequestDto request);
        Task<ApiResponse> ReorderAuctionQueueAsync(ReorderQueueDto request);
        Task<ApiResponse> AddPlayerToQueueAsync(int auctionId, int playerId, int setNumber = 1);
        Task<ApiResponse> RemovePlayerFromQueueAsync(int auctionId, int playerId);

        // Public Discovery & Sync
        Task<ApiResponse<List<PublicActiveLeagueDto>>> GetActiveLeaguesForPublicAsync();
        Task<ApiResponse<AuctionSyncResponseDto>> SyncAuctionToCricketHeroesAsync(AuctionSyncRequestDto request);
    }

    public interface IBiddingService
    {
        Task<ApiResponse<LiveAuctionStateDto>> GetLiveAuctionStateAsync(int auctionId);
        Task<ApiResponse<BidResponseDto>> PlaceBidAsync(PlaceBidRequestDto request);
        Task<ApiResponse<List<BidHistoryDto>>> GetBidHistoryAsync(int auctionId, int? playerId = null);
        
        // Auctioneer Controls
        Task<ApiResponse<LiveAuctionStateDto>> StartAuctionAsync(int auctionId);
        Task<ApiResponse<LiveAuctionStateDto>> PauseAuctionAsync(int auctionId);
        Task<ApiResponse<LiveAuctionStateDto>> ResumeAuctionAsync(int auctionId);
        Task<ApiResponse<LiveAuctionStateDto>> CompleteAuctionAsync(int auctionId);
        Task<ApiResponse<LiveAuctionStateDto>> ResetAuctionAsync(int auctionId);
        Task<ApiResponse<LiveAuctionStateDto>> NextPlayerAsync(int auctionId, int? specificPlayerId = null);
        Task<ApiResponse<LiveAuctionStateDto>> OpenBiddingAsync(int auctionId);
        Task<ApiResponse<AuctionResultDto>> MarkSoldAsync(int auctionId);
        Task<ApiResponse<AuctionResultDto>> MarkUnsoldAsync(int auctionId);
        Task<ApiResponse<LiveAuctionStateDto>> HandleTimeoutAsync(int auctionId, int? playerId = null);
        Task<ApiResponse<LiveAuctionStateDto>> SkipPlayerAsync(int auctionId);
        Task<ApiResponse<LiveAuctionStateDto>> ReAuctionPlayerAsync(int auctionId, int playerId, decimal? newBasePrice = null);
        Task<ApiResponse> UpdateTimerAsync(int auctionId, int secondsRemaining, bool isPaused, bool? isDisabled = null);
        Task<ApiResponse<List<AuctionResultDto>>> GetAuctionResultsAsync(int auctionId);
    }

    public interface ITeamService
    {
        Task<ApiResponse<PagedResponse<TeamDto>>> GetTeamsAsync(PaginationParams pagination, int? seasonId = null);
        Task<ApiResponse<TeamDto>> GetTeamByIdAsync(int id);
        Task<ApiResponse<TeamDto>> CreateTeamAsync(CreateTeamDto request);
        Task<ApiResponse<TeamDto>> UpdateTeamAsync(int id, UpdateTeamDto request);
        Task<ApiResponse> DeleteTeamAsync(int id);
        Task<ApiResponse<TeamDashboardDto>> GetTeamDashboardAsync(int teamId, int? seasonId = null);
        Task<ApiResponse<TeamDto>> PublicRegisterFranchiseAsync(PublicRegisterFranchiseDto request);
        Task<ApiResponse<TeamDto>> ApproveFranchiseAsync(int teamId, ApproveFranchiseDto request);
    }

    public interface ISquadService
    {
        Task<ApiResponse<List<TeamSquadMemberDto>>> GetTeamSquadAsync(int teamId, int? seasonId = null);
        Task<ApiResponse> AssignSquadRolesAsync(AssignSquadRolesDto request);
        Task<ApiResponse> RemoveSquadMemberAsync(int teamSquadId);
        Task<ApiResponse<TeamSquadMemberDto>> DirectAddPlayerToSquadAsync(DirectAddSquadPlayerDto request);
        Task<ApiResponse<List<PlayerDto>>> GetAvailablePlayersForTeamAsync(int teamId, string? search = null);
    }

    public interface IPurseService
    {
        Task<ApiResponse<PagedResponse<PurseTransactionDto>>> GetPurseTransactionsAsync(PaginationParams pagination, int? teamId = null, int? auctionId = null);
        Task<ApiResponse<PurseTransactionDto>> AdjustPurseAsync(AdjustPurseDto request);
    }

    public interface IPlayerService
    {
        Task<ApiResponse<PagedResponse<PlayerDto>>> GetPlayersAsync(PaginationParams pagination, PlayerType? playerType = null, bool? isOverseas = null, string? country = null);
        Task<ApiResponse<PlayerDetailDto>> GetPlayerByIdAsync(int id);
        Task<ApiResponse<PlayerDto>> CreatePlayerAsync(CreatePlayerDto request);
        Task<ApiResponse<PlayerDto>> UpdatePlayerAsync(int id, UpdatePlayerDto request);
        Task<ApiResponse> DeletePlayerAsync(int id);

        // Categories
        Task<ApiResponse<List<PlayerCategoryDto>>> GetCategoriesAsync();
        Task<ApiResponse<PlayerCategoryDto>> CreateCategoryAsync(CreatePlayerCategoryDto request);
        Task<ApiResponse<PlayerCategoryDto>> UpdateCategoryAsync(int id, UpdatePlayerCategoryDto request);
        Task<ApiResponse> DeleteCategoryAsync(int id);

        // Registrations
        Task<ApiResponse<PagedResponse<PlayerRegistrationDto>>> GetRegistrationsAsync(PaginationParams pagination, int? auctionId = null, RegistrationStatus? status = null);
        Task<ApiResponse<PlayerRegistrationDto>> RegisterPlayerAsync(RegisterPlayerDto request);
        Task<ApiResponse> BulkRegisterPlayersAsync(BulkRegisterPlayersDto request);
        Task<ApiResponse<PlayerRegistrationDto>> ApproveRegistrationAsync(ApproveRegistrationDto request);
        Task<ApiResponse> BulkUpdateRegistrationsAsync(BulkUpdateRegistrationsDto request);
        Task<ApiResponse<PlayerRegistrationDto>> SelfNominatePlayerAsync(SelfNominatePlayerDto request);
    }

    public interface IRetentionService
    {
        Task<ApiResponse<List<RetentionDto>>> GetRetentionsAsync(int? seasonId = null, int? teamId = null);
        Task<ApiResponse<RetentionDto>> CreateRetentionAsync(CreateRetentionDto request);
        Task<ApiResponse<RetentionDto>> ApproveRetentionAsync(ApproveRetentionDto request);

        Task<ApiResponse<List<ReleaseDto>>> GetReleasesAsync(int? seasonId = null, int? teamId = null);
        Task<ApiResponse<ReleaseDto>> CreateReleaseAsync(CreateReleaseDto request);
        Task<ApiResponse<ReleaseDto>> ApproveReleaseAsync(ApproveReleaseDto request);
    }

    public interface IReportService
    {
        Task<ApiResponse<AuctionSummaryReportDto>> GetAuctionSummaryReportAsync(int auctionId);
        Task<ApiResponse<AuctionLeaderboardDto>> GetAuctionLeaderboardAsync(int auctionId);
        Task<ApiResponse<DashboardAnalyticsDto>> GetDashboardAnalyticsAsync(int? seasonId = null);
        Task<byte[]> ExportAuctionSummaryCsvAsync(int auctionId);
        Task<byte[]> ExportTeamPurchasesCsvAsync(int auctionId);
        Task<byte[]> ExportBidHistoryCsvAsync(int auctionId);
        Task<byte[]> ExportPurseTransactionsCsvAsync(int? teamId = null, int? auctionId = null);
    }

    public interface INotificationService
    {
        Task<ApiResponse<PagedResponse<NotificationDto>>> GetUserNotificationsAsync(PaginationParams pagination);
        Task<ApiResponse> MarkAsReadAsync(int notificationId);
        Task<ApiResponse> MarkAllAsReadAsync();
        Task CreateNotificationAsync(int? userId, int? teamId, string title, string message, NotificationType type, string? referenceId = null);
    }

    public interface IAuditService
    {
        Task<ApiResponse<PagedResponse<AuditLogDto>>> GetAuditLogsAsync(PaginationParams pagination, string? module = null);
        Task LogActionAsync(string action, string module, string entityName, string? entityId = null, string? oldValue = null, string? newValue = null);
    }

    public interface ISystemSettingService
    {
        Task<ApiResponse<List<SystemSettingDto>>> GetSettingsAsync();
        Task<ApiResponse<SystemSettingDto>> UpdateSettingAsync(UpdateSystemSettingDto request);
    }
}
