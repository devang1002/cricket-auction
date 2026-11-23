using System.Collections.Generic;
using System.IO;
using System.Threading;
using System.Threading.Tasks;
using CricketHeroes.Application.Common;
using CricketHeroes.Application.DTOs;

namespace CricketHeroes.Application.Interfaces
{
    public interface IAuthService
    {
        Task<ApiResponse<AuthResponseDto>> RegisterAsync(RegisterDto request, CancellationToken ct = default);
        Task<ApiResponse<AuthResponseDto>> LoginAsync(LoginDto request, string? ipAddress, CancellationToken ct = default);
        Task<ApiResponse<AuthResponseDto>> RefreshTokenAsync(RefreshTokenDto request, string? ipAddress, CancellationToken ct = default);
        Task<ApiResponse<bool>> RevokeTokenAsync(string refreshToken, CancellationToken ct = default);
        Task<ApiResponse<bool>> ChangePasswordAsync(int userId, ChangePasswordDto request, CancellationToken ct = default);
        Task<ApiResponse<UserDto>> GetCurrentUserAsync(int userId, CancellationToken ct = default);
    }

    public interface IPlayerService
    {
        Task<ApiResponse<PagedResponse<PlayerDto>>> GetPlayersAsync(PaginationParams pagination, string? role, int? countryId, bool? isRetired, int? teamId = null, bool? isActive = null, int? currentUserId = null, CancellationToken ct = default);
        Task<ApiResponse<PlayerDetailDto>> GetPlayerByIdAsync(int id, int? currentUserId = null, CancellationToken ct = default);
        Task<ApiResponse<PlayerDto>> CreatePlayerAsync(CreatePlayerDto request, int? userId = null, CancellationToken ct = default);
        Task<ApiResponse<PlayerDto>> UpdatePlayerAsync(int id, UpdatePlayerDto request, int? userId = null, CancellationToken ct = default);
        Task<ApiResponse<bool>> DeletePlayerAsync(int id, int? userId = null, CancellationToken ct = default);
        Task<ApiResponse<bool>> TogglePlayerActiveStatusAsync(int id, int? userId = null, CancellationToken ct = default);
        Task<ApiResponse<PlayerComparisonDto>> ComparePlayersAsync(List<int> playerIds, CancellationToken ct = default);
        Task<ApiResponse<BulkImportResultDto>> BulkCreatePlayersAsync(BulkCreatePlayersDto request, int? userId = null, CancellationToken ct = default);
        Task<ApiResponse<List<CountryDto>>> GetCountriesAsync(CancellationToken ct = default);
        Task<ApiResponse<int>> SyncAllPlayerStatsAsync(CancellationToken ct = default);
    }

    public interface ITeamService
    {
        Task<ApiResponse<PagedResponse<TeamDto>>> GetTeamsAsync(PaginationParams pagination, string? teamType, int? countryId, int? tournamentId = null, CancellationToken ct = default);
        Task<ApiResponse<TeamDetailDto>> GetTeamByIdAsync(int id, CancellationToken ct = default);
        Task<ApiResponse<TeamDto>> CreateTeamAsync(CreateTeamDto request, int? userId = null, CancellationToken ct = default);
        Task<ApiResponse<TeamDto>> UpdateTeamAsync(int id, UpdateTeamDto request, int? userId = null, CancellationToken ct = default);
        Task<ApiResponse<bool>> DeleteTeamAsync(int id, int? userId = null, CancellationToken ct = default);
        Task<ApiResponse<bool>> AddPlayerToTeamAsync(int teamId, int playerId, CancellationToken ct = default);
        Task<ApiResponse<bool>> RemovePlayerFromTeamAsync(int teamId, int playerId, CancellationToken ct = default);
        Task<ApiResponse<List<int>>> SetPlaying11Async(int teamId, List<int> playerIds, CancellationToken ct = default);
    }

    public interface ITournamentService
    {
        Task<ApiResponse<PagedResponse<TournamentDto>>> GetTournamentsAsync(PaginationParams pagination, string? type, CancellationToken ct = default);
        Task<ApiResponse<TournamentDetailDto>> GetTournamentByIdAsync(int id, CancellationToken ct = default);
        Task<ApiResponse<TournamentDto>> CreateTournamentAsync(CreateTournamentDto request, int? userId = null, CancellationToken ct = default);
        Task<ApiResponse<TournamentDto>> UpdateTournamentAsync(int id, UpdateTournamentDto request, int? userId = null, CancellationToken ct = default);
        Task<ApiResponse<bool>> DeleteTournamentAsync(int id, int? userId = null, CancellationToken ct = default);
        Task<ApiResponse<List<PointsTableDto>>> GetPointsTableAsync(int tournamentId, CancellationToken ct = default);
        Task<ApiResponse<bool>> AddTeamToTournamentAsync(int tournamentId, int teamId, string? groupName = null, CancellationToken ct = default);
        Task<ApiResponse<bool>> RemoveTeamFromTournamentAsync(int tournamentId, int teamId, CancellationToken ct = default);
        Task<ApiResponse<TournamentReportDto>> GetTournamentReportAsync(int tournamentId, CancellationToken ct = default);
    }

    public interface IMatchService
    {
        Task<ApiResponse<PagedResponse<MatchDto>>> GetMatchesAsync(PaginationParams pagination, int? tournamentId, int? teamId, string? status, string? matchType, CancellationToken ct = default);
        Task<ApiResponse<ScorecardDetailDto>> GetMatchScorecardAsync(int id, CancellationToken ct = default);
        Task<ApiResponse<MatchDto>> CreateMatchAsync(CreateMatchDto request, int? userId = null, CancellationToken ct = default);
        Task<ApiResponse<MatchDto>> UpdateMatchAsync(int id, UpdateMatchDto request, int? userId = null, CancellationToken ct = default);
        Task<ApiResponse<bool>> DeleteMatchAsync(int id, int? userId = null, CancellationToken ct = default);
        Task<int> AutoStartScheduledMatchesAsync(CancellationToken ct = default);
    }

    public interface ILiveMatchService
    {
        Task<ApiResponse<List<MatchDto>>> GetLiveMatchesAsync(CancellationToken ct = default);
        Task<ApiResponse<LiveMatchStateDto>> GetLiveStateAsync(int matchId, CancellationToken ct = default);
        Task<ApiResponse<LiveMatchStateDto>> GetLiveStateAsync(int matchId, int? userId, string? userName, CancellationToken ct = default);
        Task<ApiResponse<MatchDto>> StartMatchAsync(StartMatchRequestDto request, int? userId = null, CancellationToken ct = default);
        Task<ApiResponse<LiveMatchStateDto>> UpdateLiveBallAsync(UpdateLiveScoreDto request, int? userId = null, CancellationToken ct = default);
        Task<ApiResponse<LiveMatchStateDto>> ChangeBowlerAsync(ChangeBowlerDto request, int? userId = null, CancellationToken ct = default);
        Task<ApiResponse<LiveMatchStateDto>> ChangeBatsmanAsync(ChangeBatsmanDto request, int? userId = null, CancellationToken ct = default);
        Task<ApiResponse<LiveMatchStateDto>> SwapStrikeAsync(int matchId, int? userId = null, CancellationToken ct = default);
        Task<ApiResponse<LiveMatchStateDto>> ResetOpenersAsync(int matchId, int? userId = null, CancellationToken ct = default);
        Task<ApiResponse<LiveMatchStateDto>> UndoLastBallAsync(int matchId, int? userId = null, CancellationToken ct = default);
        Task<ApiResponse<LiveMatchStateDto>> EndInningsAsync(EndInningsDto request, int? userId = null, CancellationToken ct = default);
        Task<ApiResponse<MatchDto>> CompleteMatchAsync(CompleteMatchDto request, int? userId = null, CancellationToken ct = default);
        Task<ApiResponse<MatchReportDto>> GetMatchReportAsync(int matchId, CancellationToken ct = default);
        Task<int> AutoStartScheduledMatchesAsync(CancellationToken ct = default);
    }

    public interface IHeroScoreService
    {
        Task<ApiResponse<PagedResponse<PlayerDto>>> GetHeroRankingsAsync(PaginationParams pagination, string? role, int? countryId, CancellationToken ct = default);
        Task<ApiResponse<HeroScoreDto>> GetPlayerHeroScoreAsync(int playerId, CancellationToken ct = default);
        Task<ApiResponse<HeroScoreConfigDto>> GetActiveConfigAsync(CancellationToken ct = default);
        Task<ApiResponse<HeroScoreConfigDto>> UpdateConfigAsync(HeroScoreConfigDto request, int? userId = null, CancellationToken ct = default);
        Task<ApiResponse<bool>> RecalculateAllHeroScoresAsync(CancellationToken ct = default);
    }

    public interface IRankingService
    {
        Task<ApiResponse<List<PlayerRankingDto>>> GetRankingsAsync(string category, string format, CancellationToken ct = default);
        Task<ApiResponse<bool>> UpdateRankingsAsync(List<UpdateRankingDto> rankings, int? userId = null, CancellationToken ct = default);
    }

    public interface IAchievementService
    {
        Task<ApiResponse<List<PlayerAchievementDto>>> GetPlayerAchievementsAsync(int playerId, CancellationToken ct = default);
        Task<ApiResponse<PlayerAchievementDto>> CreateAchievementAsync(CreateAchievementDto request, int? userId = null, CancellationToken ct = default);
        Task<ApiResponse<bool>> DeleteAchievementAsync(int id, int? userId = null, CancellationToken ct = default);
    }

    public interface IRecordService
    {
        Task<ApiResponse<List<CricketRecordDto>>> GetRecordsAsync(string? category, string? format, CancellationToken ct = default);
        Task<ApiResponse<CricketRecordDto>> CreateRecordAsync(CreateRecordDto request, int? userId = null, CancellationToken ct = default);
        Task<ApiResponse<bool>> DeleteRecordAsync(int id, int? userId = null, CancellationToken ct = default);
    }

    public interface INewsService
    {
        Task<ApiResponse<PagedResponse<NewsDto>>> GetNewsAsync(PaginationParams pagination, string? category, CancellationToken ct = default);
        Task<ApiResponse<NewsDto>> GetNewsBySlugAsync(string slug, CancellationToken ct = default);
        Task<ApiResponse<NewsDto>> CreateNewsAsync(CreateNewsDto request, int? userId = null, CancellationToken ct = default);
        Task<ApiResponse<NewsDto>> UpdateNewsAsync(int id, UpdateNewsDto request, int? userId = null, CancellationToken ct = default);
        Task<ApiResponse<bool>> DeleteNewsAsync(int id, int? userId = null, CancellationToken ct = default);
    }

    public interface IFavoriteService
    {
        Task<ApiResponse<List<PlayerDto>>> GetFavoritesAsync(int userId, CancellationToken ct = default);
        Task<ApiResponse<bool>> AddFavoriteAsync(int userId, int playerId, CancellationToken ct = default);
        Task<ApiResponse<bool>> RemoveFavoriteAsync(int userId, int playerId, CancellationToken ct = default);
        Task<ApiResponse<bool>> FollowPlayerAsync(int userId, int playerId, CancellationToken ct = default);
        Task<ApiResponse<bool>> UnfollowPlayerAsync(int userId, int playerId, CancellationToken ct = default);
    }

    public interface INotificationService
    {
        Task<ApiResponse<List<NotificationDto>>> GetUserNotificationsAsync(int userId, CancellationToken ct = default);
        Task<ApiResponse<bool>> MarkAsReadAsync(int id, int userId, CancellationToken ct = default);
        Task<ApiResponse<bool>> MarkAllAsReadAsync(int userId, CancellationToken ct = default);
        Task CreateNotificationAsync(int? userId, string title, string message, string type, string? targetUrl = null, CancellationToken ct = default);
    }

    public interface IDashboardService
    {
        Task<ApiResponse<DashboardSummaryDto>> GetDashboardSummaryAsync(CancellationToken ct = default);
    }

    public interface ISearchService
    {
        Task<ApiResponse<GlobalSearchResultDto>> SearchAsync(string query, CancellationToken ct = default);
    }

    public interface ISettingsService
    {
        Task<ApiResponse<List<AppSettingDto>>> GetSettingsAsync(CancellationToken ct = default);
        Task<ApiResponse<bool>> UpdateSettingAsync(string key, string value, CancellationToken ct = default);
    }

    public interface IAuditLogService
    {
        Task<ApiResponse<PagedResponse<AuditLogDto>>> GetAuditLogsAsync(PaginationParams pagination, string? module, CancellationToken ct = default);
        Task LogActionAsync(int? userId, string action, string module, string? recordId, string? oldValue, string? newValue, string? ipAddress, CancellationToken ct = default);
    }

    public interface IFileStorageService
    {
        Task<string> UploadFileAsync(Stream fileStream, string fileName, string folderName, CancellationToken ct = default);
        Task<bool> DeleteFileAsync(string fileUrl, CancellationToken ct = default);
    }

    // Future-proof abstraction for External Cricket APIs (e.g. CricAPI, Sportmonks, ESPNcricinfo)
    public interface ICricketDataProvider
    {
        Task<List<MatchDto>> GetLiveMatchesAsync(CancellationToken ct = default);
        Task<LiveMatchStateDto?> GetScoreAsync(int matchId, CancellationToken ct = default);
        Task<List<PlayerDto>> GetPlayersAsync(CancellationToken ct = default);
    }
}
