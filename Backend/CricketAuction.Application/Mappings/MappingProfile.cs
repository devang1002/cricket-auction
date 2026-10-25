using AutoMapper;
using CricketAuction.Application.DTOs.AuditAndNotification;
using CricketAuction.Application.DTOs.Auth;
using CricketAuction.Application.DTOs.Bidding;
using CricketAuction.Application.DTOs.Player;
using CricketAuction.Application.DTOs.Reports;
using CricketAuction.Application.DTOs.RetentionAndRelease;
using CricketAuction.Application.DTOs.SeasonAndAuction;
using CricketAuction.Application.DTOs.Team;
using CricketAuction.Domain.Entities;

namespace CricketAuction.Application.Mappings
{
    public class MappingProfile : Profile
    {
        public MappingProfile()
        {
            // Auth & User
            CreateMap<User, UserDto>()
                .ForMember(d => d.RoleName, opt => opt.MapFrom(s => s.Role != null ? s.Role.Name : s.RoleType.ToString()))
                .ForMember(d => d.TeamName, opt => opt.MapFrom(s => s.Team != null ? s.Team.TeamName : null));

            CreateMap<RegisterUserDto, User>();
            CreateMap<Role, RoleDto>()
                .ForMember(d => d.Permissions, opt => opt.MapFrom(s => s.RolePermissions));
            CreateMap<RolePermission, PermissionDto>()
                .ForMember(d => d.Id, opt => opt.MapFrom(s => s.Permission != null ? s.Permission.Id : s.PermissionId))
                .ForMember(d => d.Name, opt => opt.MapFrom(s => s.Permission != null ? s.Permission.Name : string.Empty))
                .ForMember(d => d.Code, opt => opt.MapFrom(s => s.Permission != null ? s.Permission.Code : string.Empty))
                .ForMember(d => d.Module, opt => opt.MapFrom(s => s.Permission != null ? s.Permission.Module : string.Empty))
                .ForMember(d => d.Description, opt => opt.MapFrom(s => s.Permission != null ? s.Permission.Description : null));
            CreateMap<Permission, PermissionDto>();

            // Season
            CreateMap<Season, SeasonDto>()
                .ForMember(d => d.FranchiseRegistrationFee, opt => opt.MapFrom(s => s.FranchiseRegistrationFee ?? 0))
                .ForMember(d => d.FranchiseDefaultPurse, opt => opt.MapFrom(s => s.FranchiseDefaultPurse ?? 1000000000))
                .ForMember(d => d.TeamsCount, opt => opt.MapFrom(s => s.Teams.Count))
                .ForMember(d => d.AuctionsCount, opt => opt.MapFrom(s => s.Auctions.Count))
                .ForMember(d => d.CreatedBy, opt => opt.MapFrom(s => s.CreatedBy));
            CreateMap<CreateSeasonDto, Season>();
            CreateMap<UpdateSeasonDto, Season>();

            // Auction & Rules
            CreateMap<Auction, AuctionDto>()
                .ForMember(d => d.SeasonName, opt => opt.MapFrom(s => s.Season != null ? s.Season.Name : string.Empty))
                .ForMember(d => d.CurrentPlayerName, opt => opt.MapFrom(s => s.CurrentPlayer != null ? s.CurrentPlayer.DisplayName : null))
                .ForMember(d => d.CurrentWinningTeamName, opt => opt.MapFrom(s => s.CurrentWinningTeam != null ? s.CurrentWinningTeam.TeamName : null))
                .ForMember(d => d.RegisteredPlayersCount, opt => opt.MapFrom(s => s.Registrations.Count))
                .ForMember(d => d.SoldPlayersCount, opt => opt.MapFrom(s => s.Results.Count(r => r.ResultType == Domain.Enums.AuctionResultType.Sold)))
                .ForMember(d => d.UnsoldPlayersCount, opt => opt.MapFrom(s => s.Results.Count(r => r.ResultType == Domain.Enums.AuctionResultType.Unsold)))
                .ForMember(d => d.TotalSpent, opt => opt.MapFrom(s => s.Results.Where(r => r.ResultType == Domain.Enums.AuctionResultType.Sold).Sum(r => r.FinalPrice)));

            CreateMap<CreateAuctionDto, Auction>();
            CreateMap<UpdateAuctionDto, Auction>();
            CreateMap<AuctionRule, AuctionRuleDto>();
            CreateMap<AuctionRuleDto, AuctionRule>();
            CreateMap<AuctionBidIncrementRule, AuctionBidIncrementRuleDto>().ReverseMap();

            // Auction Queue
            CreateMap<AuctionQueue, AuctionQueueItemDto>()
                .ForMember(d => d.PlayerName, opt => opt.MapFrom(s => s.Player != null ? s.Player.DisplayName : string.Empty))
                .ForMember(d => d.ProfileImage, opt => opt.MapFrom(s => s.Player != null ? s.Player.ProfileImage : null))
                .ForMember(d => d.PlayerType, opt => opt.MapFrom(s => s.Player != null ? s.Player.PlayerType : Domain.Enums.PlayerType.Batsman))
                .ForMember(d => d.Country, opt => opt.MapFrom(s => s.Player != null ? s.Player.Country : string.Empty))
                .ForMember(d => d.IsOverseas, opt => opt.MapFrom(s => s.Player != null && s.Player.IsOverseas));

            // Teams
            CreateMap<Team, TeamDto>()
                .ForMember(d => d.SeasonName, opt => opt.MapFrom(s => s.Season != null ? s.Season.Name : string.Empty))
                .ForMember(d => d.TotalSquadCount, opt => opt.MapFrom(s => s.SquadMembers != null ? s.SquadMembers.Count : 0))
                .ForMember(d => d.OverseasCount, opt => opt.MapFrom(s => s.SquadMembers != null ? s.SquadMembers.Count(sm => sm.Player != null && sm.Player.IsOverseas) : 0))
                .ForMember(d => d.DomesticCount, opt => opt.MapFrom(s => s.SquadMembers != null ? s.SquadMembers.Count(sm => sm.Player != null && !sm.Player.IsOverseas) : 0))
                .ForMember(d => d.RetainedCount, opt => opt.MapFrom(s => s.SquadMembers != null ? s.SquadMembers.Count(sm => sm.IsRetained) : 0))
                .ForMember(d => d.AveragePlayerCost, opt => opt.MapFrom(s => s.SquadMembers != null && s.SquadMembers.Any() ? s.SquadMembers.Average(sm => sm.BoughtPrice) : 0))
                .ForMember(d => d.HighestPurchase, opt => opt.MapFrom(s => s.SquadMembers != null && s.SquadMembers.Any() ? s.SquadMembers.Max(sm => sm.BoughtPrice) : 0))
                .ForMember(d => d.LowestPurchase, opt => opt.MapFrom(s => s.SquadMembers != null && s.SquadMembers.Any() ? s.SquadMembers.Min(sm => sm.BoughtPrice) : 0));

            CreateMap<CreateTeamDto, Team>();
            CreateMap<UpdateTeamDto, Team>();

            CreateMap<TeamSquad, TeamSquadMemberDto>()
                .ForMember(d => d.TeamName, opt => opt.MapFrom(s => s.Team != null ? s.Team.TeamName : string.Empty))
                .ForMember(d => d.PlayerName, opt => opt.MapFrom(s => s.Player != null ? s.Player.DisplayName : string.Empty))
                .ForMember(d => d.ProfileImage, opt => opt.MapFrom(s => s.Player != null ? s.Player.ProfileImage : null))
                .ForMember(d => d.PlayerType, opt => opt.MapFrom(s => s.Player != null ? s.Player.PlayerType : Domain.Enums.PlayerType.Batsman))
                .ForMember(d => d.BattingStyle, opt => opt.MapFrom(s => s.Player != null ? s.Player.BattingStyle : Domain.Enums.BattingStyle.RightHand))
                .ForMember(d => d.BowlingStyle, opt => opt.MapFrom(s => s.Player != null ? s.Player.BowlingStyle : Domain.Enums.BowlingStyle.None))
                .ForMember(d => d.Country, opt => opt.MapFrom(s => s.Player != null ? s.Player.Country : string.Empty))
                .ForMember(d => d.IsOverseas, opt => opt.MapFrom(s => s.Player != null && s.Player.IsOverseas));

            CreateMap<TeamPurseTransaction, PurseTransactionDto>()
                .ForMember(d => d.TeamName, opt => opt.MapFrom(s => s.Team != null ? s.Team.TeamName : string.Empty))
                .ForMember(d => d.AuctionName, opt => opt.MapFrom(s => s.Auction != null ? s.Auction.Name : null))
                .ForMember(d => d.PlayerName, opt => opt.MapFrom(s => s.Player != null ? s.Player.DisplayName : null));

            // Player
            CreateMap<Player, PlayerDto>()
                .ForMember(d => d.LastSoldPrice, opt => opt.MapFrom(s => s.AuctionResults != null ? s.AuctionResults.Where(r => r.ResultType == Domain.Enums.AuctionResultType.Sold).OrderByDescending(r => r.SoldAt).Select(r => (decimal?)r.FinalPrice).FirstOrDefault() : null))
                .ForMember(d => d.CurrentTeamName, opt => opt.MapFrom(s => s.SquadHistories != null ? s.SquadHistories.OrderByDescending(sh => sh.JoinedAt).Select(sh => sh.Team != null ? sh.Team.TeamName : null).FirstOrDefault() : null));
            CreateMap<CreatePlayerDto, Player>();
            CreateMap<UpdatePlayerDto, Player>();
            CreateMap<PlayerCareerStats, PlayerCareerStatsDto>().ReverseMap();

            CreateMap<PlayerCategory, PlayerCategoryDto>()
                .ForMember(d => d.PlayersCount, opt => opt.MapFrom(s => s.Registrations != null ? s.Registrations.Count : 0));
            CreateMap<CreatePlayerCategoryDto, PlayerCategory>();
            CreateMap<UpdatePlayerCategoryDto, PlayerCategory>();

            CreateMap<PlayerRegistration, PlayerRegistrationDto>()
                .ForMember(d => d.AuctionName, opt => opt.MapFrom(s => s.Auction != null ? s.Auction.Name : string.Empty))
                .ForMember(d => d.PlayerName, opt => opt.MapFrom(s => s.Player != null ? s.Player.DisplayName : string.Empty))
                .ForMember(d => d.ProfileImage, opt => opt.MapFrom(s => s.Player != null ? s.Player.ProfileImage : null))
                .ForMember(d => d.PlayerType, opt => opt.MapFrom(s => s.Player != null ? s.Player.PlayerType : Domain.Enums.PlayerType.Batsman))
                .ForMember(d => d.Country, opt => opt.MapFrom(s => s.Player != null ? s.Player.Country : string.Empty))
                .ForMember(d => d.IsOverseas, opt => opt.MapFrom(s => s.Player != null && s.Player.IsOverseas))
                .ForMember(d => d.CategoryName, opt => opt.MapFrom(s => s.Category != null ? s.Category.Name : string.Empty))
                .ForMember(d => d.CareerStats, opt => opt.MapFrom(s => s.Player != null ? s.Player.CareerStats : null));

            // Retention & Release
            CreateMap<PlayerRetention, RetentionDto>()
                .ForMember(d => d.SeasonName, opt => opt.MapFrom(s => s.Season != null ? s.Season.Name : string.Empty))
                .ForMember(d => d.TeamName, opt => opt.MapFrom(s => s.Team != null ? s.Team.TeamName : string.Empty))
                .ForMember(d => d.PlayerName, opt => opt.MapFrom(s => s.Player != null ? s.Player.DisplayName : string.Empty))
                .ForMember(d => d.PlayerImage, opt => opt.MapFrom(s => s.Player != null ? s.Player.ProfileImage : null))
                .ForMember(d => d.PlayerType, opt => opt.MapFrom(s => s.Player != null ? s.Player.PlayerType : Domain.Enums.PlayerType.Batsman))
                .ForMember(d => d.Country, opt => opt.MapFrom(s => s.Player != null ? s.Player.Country : string.Empty))
                .ForMember(d => d.IsOverseas, opt => opt.MapFrom(s => s.Player != null && s.Player.IsOverseas));

            CreateMap<PlayerRelease, ReleaseDto>()
                .ForMember(d => d.SeasonName, opt => opt.MapFrom(s => s.Season != null ? s.Season.Name : string.Empty))
                .ForMember(d => d.TeamName, opt => opt.MapFrom(s => s.Team != null ? s.Team.TeamName : string.Empty))
                .ForMember(d => d.PlayerName, opt => opt.MapFrom(s => s.Player != null ? s.Player.DisplayName : string.Empty))
                .ForMember(d => d.PlayerImage, opt => opt.MapFrom(s => s.Player != null ? s.Player.ProfileImage : null))
                .ForMember(d => d.PlayerType, opt => opt.MapFrom(s => s.Player != null ? s.Player.PlayerType : Domain.Enums.PlayerType.Batsman));

            // Bidding & Results
            CreateMap<AuctionBid, BidHistoryDto>()
                .ForMember(d => d.PlayerName, opt => opt.MapFrom(s => s.Player != null ? s.Player.DisplayName : string.Empty))
                .ForMember(d => d.TeamName, opt => opt.MapFrom(s => s.Team != null ? s.Team.TeamName : string.Empty))
                .ForMember(d => d.TeamShortCode, opt => opt.MapFrom(s => s.Team != null ? s.Team.ShortCode : string.Empty))
                .ForMember(d => d.TeamLogo, opt => opt.MapFrom(s => s.Team != null ? s.Team.Logo : null))
                .ForMember(d => d.PrimaryColor, opt => opt.MapFrom(s => s.Team != null ? s.Team.PrimaryColor : "#f59e0b"));

            CreateMap<AuctionResult, AuctionResultDto>()
                .ForMember(d => d.AuctionName, opt => opt.MapFrom(s => s.Auction != null ? s.Auction.Name : string.Empty))
                .ForMember(d => d.PlayerName, opt => opt.MapFrom(s => s.Player != null ? s.Player.DisplayName : string.Empty))
                .ForMember(d => d.PlayerImage, opt => opt.MapFrom(s => s.Player != null ? s.Player.ProfileImage : null))
                .ForMember(d => d.PlayerType, opt => opt.MapFrom(s => s.Player != null ? s.Player.PlayerType : Domain.Enums.PlayerType.Batsman))
                .ForMember(d => d.Country, opt => opt.MapFrom(s => s.Player != null ? s.Player.Country : string.Empty))
                .ForMember(d => d.IsOverseas, opt => opt.MapFrom(s => s.Player != null && s.Player.IsOverseas))
                .ForMember(d => d.WinningTeamName, opt => opt.MapFrom(s => s.WinningTeam != null ? s.WinningTeam.TeamName : null))
                .ForMember(d => d.WinningTeamLogo, opt => opt.MapFrom(s => s.WinningTeam != null ? s.WinningTeam.Logo : null));

            // Audit, Notification, SystemSetting
            CreateMap<AuditLog, AuditLogDto>()
                .ForMember(d => d.Username, opt => opt.MapFrom(s => s.User != null ? s.User.Username : null));
            CreateMap<Notification, NotificationDto>();
            CreateMap<SystemSetting, SystemSettingDto>();
        }
    }
}
