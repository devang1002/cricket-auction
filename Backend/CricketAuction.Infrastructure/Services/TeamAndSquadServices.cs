using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using AutoMapper;
using Microsoft.EntityFrameworkCore;
using CricketAuction.Application.Common;
using CricketAuction.Application.DTOs.Team;
using CricketAuction.Application.Interfaces.Repositories;
using CricketAuction.Application.Interfaces.Services;
using CricketAuction.Domain.Entities;
using CricketAuction.Domain.Enums;

namespace CricketAuction.Infrastructure.Services
{
    public class TeamService : ITeamService
    {
        private readonly IUnitOfWork _unitOfWork;
        private readonly IMapper _mapper;
        private readonly IAuditService _auditService;

        public TeamService(IUnitOfWork unitOfWork, IMapper mapper, IAuditService auditService)
        {
            _unitOfWork = unitOfWork;
            _mapper = mapper;
            _auditService = auditService;
        }

        public async Task<ApiResponse<PagedResponse<TeamDto>>> GetTeamsAsync(PaginationParams pagination, int? seasonId = null)
        {
            var paged = await _unitOfWork.Teams.GetPagedAsync(
                pagination,
                predicate: t => !t.IsDeleted &&
                                (!seasonId.HasValue || t.SeasonId == seasonId.Value) &&
                                (string.IsNullOrEmpty(pagination.SearchTerm) ||
                                 t.TeamName.Contains(pagination.SearchTerm) ||
                                 t.ShortCode.Contains(pagination.SearchTerm) ||
                                 t.HomeCity.Contains(pagination.SearchTerm)),
                orderBy: q => q.OrderBy(t => t.TeamName),
                includes: new List<System.Linq.Expressions.Expression<Func<Team, object>>>
                {
                    t => t.Season,
                    t => t.SquadMembers
                }
            );

            var dtos = _mapper.Map<List<TeamDto>>(paged.Items);
            return ApiResponse<PagedResponse<TeamDto>>.Ok(new PagedResponse<TeamDto>(dtos, paged.TotalRecords, pagination.PageNumber, pagination.PageSize));
        }

        public async Task<ApiResponse<TeamDto>> GetTeamByIdAsync(int id)
        {
            var teams = await _unitOfWork.Teams.GetAsync(
                t => t.Id == id && !t.IsDeleted,
                includes: new List<System.Linq.Expressions.Expression<Func<Team, object>>>
                {
                    t => t.Season,
                    t => t.SquadMembers
                }
            );
            var team = teams.FirstOrDefault();

            if (team == null)
            {
                return ApiResponse<TeamDto>.Fail("Team not found.");
            }

            return ApiResponse<TeamDto>.Ok(_mapper.Map<TeamDto>(team));
        }

        public async Task<ApiResponse<TeamDto>> CreateTeamAsync(CreateTeamDto request)
        {
            var codeExists = await _unitOfWork.Teams.AnyAsync(t => t.SeasonId == request.SeasonId && t.ShortCode == request.ShortCode);
            if (codeExists)
            {
                return ApiResponse<TeamDto>.Fail("Team short code already exists in this season.");
            }

            var team = _mapper.Map<Team>(request);
            team.CurrentPurse = team.InitialPurse;
            team.Status = true;

            await _unitOfWork.Teams.AddAsync(team);
            await _unitOfWork.SaveChangesAsync();

            // Record initial purse allocation transaction
            var initialTx = new TeamPurseTransaction
            {
                TeamId = team.Id,
                TransactionType = TransactionType.InitialAllocation,
                Amount = team.InitialPurse,
                BalanceBefore = 0,
                BalanceAfter = team.InitialPurse,
                Description = $"Initial Purse Allocation: ₹{(team.InitialPurse / 10000000m):F2} Cr"
            };
            await _unitOfWork.TeamPurseTransactions.AddAsync(initialTx);
            await _unitOfWork.SaveChangesAsync();

            await _auditService.LogActionAsync("TEAM_CREATED", "Teams", "Team", team.Id.ToString(), null, $"Team '{team.TeamName}' created with initial purse of ₹{(team.InitialPurse / 10000000m):F2} Cr");

            return await GetTeamByIdAsync(team.Id);
        }

        public async Task<ApiResponse<TeamDto>> UpdateTeamAsync(int id, UpdateTeamDto request)
        {
            var team = await _unitOfWork.Teams.GetByIdAsync(id);
            if (team == null)
            {
                return ApiResponse<TeamDto>.Fail("Team not found.");
            }

            team.TeamName = request.TeamName;
            team.ShortCode = request.ShortCode;
            team.Logo = request.Logo;
            team.PrimaryColor = request.PrimaryColor;
            team.SecondaryColor = request.SecondaryColor;
            team.OwnerName = request.OwnerName;
            team.ManagerName = request.ManagerName;
            team.HomeCity = request.HomeCity;
            team.MaxSquadSize = request.MaxSquadSize;
            team.MinSquadSize = request.MinSquadSize;
            team.MaxForeignPlayers = request.MaxForeignPlayers;
            team.MaxDomesticPlayers = request.MaxDomesticPlayers;
            team.Status = request.Status;

            await _unitOfWork.Teams.UpdateAsync(team);
            await _unitOfWork.SaveChangesAsync();

            await _auditService.LogActionAsync("TEAM_UPDATED", "Teams", "Team", team.Id.ToString(), null, $"Team '{team.TeamName}' updated");

            return await GetTeamByIdAsync(team.Id);
        }

        public async Task<ApiResponse> DeleteTeamAsync(int id)
        {
            var team = await _unitOfWork.Teams.GetByIdAsync(id);
            if (team == null)
            {
                return ApiResponse.Fail("Team not found.");
            }

            team.IsDeleted = true;
            await _unitOfWork.Teams.UpdateAsync(team);
            await _unitOfWork.SaveChangesAsync();

            await _auditService.LogActionAsync("TEAM_DELETED", "Teams", "Team", team.Id.ToString(), null, $"Team '{team.TeamName}' deleted");

            return ApiResponse.Ok("Team deleted successfully.");
        }

        public async Task<ApiResponse<TeamDashboardDto>> GetTeamDashboardAsync(int teamId, int? seasonId = null)
        {
            var teams = await _unitOfWork.Teams.GetAsync(
                t => t.Id == teamId && !t.IsDeleted,
                includes: new List<System.Linq.Expressions.Expression<Func<Team, object>>>
                {
                    t => t.Season,
                    t => t.SquadMembers
                }
            );
            var team = teams.FirstOrDefault();

            if (team == null)
            {
                return ApiResponse<TeamDashboardDto>.Fail("Team not found.");
            }

            // Fetch Squad
            var squad = await _unitOfWork.TeamSquads.GetAsync(
                s => s.TeamId == teamId && (!seasonId.HasValue || s.SeasonId == seasonId.Value),
                includes: new List<System.Linq.Expressions.Expression<Func<TeamSquad, object>>>
                {
                    s => s.Player,
                    s => s.Team
                }
            );

            // Fetch Recent Transactions
            var txs = await _unitOfWork.TeamPurseTransactions.GetAsync(
                t => t.TeamId == teamId,
                orderBy: q => q.OrderByDescending(t => t.CreatedAt),
                includes: new List<System.Linq.Expressions.Expression<Func<TeamPurseTransaction, object>>>
                {
                    t => t.Player!,
                    t => t.Auction!
                }
            );

            var squadDtos = _mapper.Map<List<TeamSquadMemberDto>>(squad);
            var txDtos = _mapper.Map<List<PurseTransactionDto>>(txs.Take(10).ToList());

            var dashboard = new TeamDashboardDto
            {
                Team = _mapper.Map<TeamDto>(team),
                Squad = squadDtos,
                RecentTransactions = txDtos,
                BatsmenCount = squad.Count(s => s.Player.PlayerType == PlayerType.Batsman),
                BowlersCount = squad.Count(s => s.Player.PlayerType == PlayerType.Bowler),
                AllRoundersCount = squad.Count(s => s.Player.PlayerType == PlayerType.AllRounder),
                WicketKeepersCount = squad.Count(s => s.Player.PlayerType == PlayerType.WicketKeeper),
                MaxAllowedNextBid = team.CurrentPurse,
                IsPurseLow = team.CurrentPurse < 50000000 // < 5 Cr
            };

            return ApiResponse<TeamDashboardDto>.Ok(dashboard);
        }
    }

    public class SquadService : ISquadService
    {
        private readonly IUnitOfWork _unitOfWork;
        private readonly IMapper _mapper;
        private readonly IAuditService _auditService;

        public SquadService(IUnitOfWork unitOfWork, IMapper mapper, IAuditService auditService)
        {
            _unitOfWork = unitOfWork;
            _mapper = mapper;
            _auditService = auditService;
        }

        public async Task<ApiResponse<List<TeamSquadMemberDto>>> GetTeamSquadAsync(int teamId, int? seasonId = null)
        {
            var squad = await _unitOfWork.TeamSquads.GetAsync(
                s => s.TeamId == teamId && (!seasonId.HasValue || s.SeasonId == seasonId.Value),
                orderBy: q => q.OrderBy(s => s.Player.PlayerType).ThenByDescending(s => s.BoughtPrice),
                includes: new List<System.Linq.Expressions.Expression<Func<TeamSquad, object>>>
                {
                    s => s.Player,
                    s => s.Team
                }
            );

            return ApiResponse<List<TeamSquadMemberDto>>.Ok(_mapper.Map<List<TeamSquadMemberDto>>(squad));
        }

        public async Task<ApiResponse> AssignSquadRolesAsync(AssignSquadRolesDto request)
        {
            var squad = await _unitOfWork.TeamSquads.GetAsync(s => s.TeamId == request.TeamId);

            if (request.CaptainPlayerId.HasValue && !squad.Any(s => s.PlayerId == request.CaptainPlayerId.Value))
            {
                return ApiResponse.Fail("Designated Captain does not belong to the squad.");
            }

            if (request.ViceCaptainPlayerId.HasValue && !squad.Any(s => s.PlayerId == request.ViceCaptainPlayerId.Value))
            {
                return ApiResponse.Fail("Designated Vice Captain does not belong to the squad.");
            }

            foreach (var member in squad)
            {
                member.IsCaptain = request.CaptainPlayerId.HasValue && member.PlayerId == request.CaptainPlayerId.Value;
                member.IsViceCaptain = request.ViceCaptainPlayerId.HasValue && member.PlayerId == request.ViceCaptainPlayerId.Value;
                await _unitOfWork.TeamSquads.UpdateAsync(member);
            }

            await _unitOfWork.SaveChangesAsync();
            await _auditService.LogActionAsync("SQUAD_ROLES_ASSIGNED", "Teams", "TeamSquad", request.TeamId.ToString(), null, "Updated Captain and Vice Captain assignments");

            return ApiResponse.Ok("Captain and Vice Captain assigned successfully.");
        }

        public async Task<ApiResponse> RemoveSquadMemberAsync(int teamSquadId)
        {
            var member = await _unitOfWork.TeamSquads.GetByIdAsync(teamSquadId);
            if (member == null)
            {
                return ApiResponse.Fail("Squad member not found.");
            }

            await _unitOfWork.TeamSquads.DeleteAsync(member);
            await _unitOfWork.SaveChangesAsync();

            return ApiResponse.Ok("Squad member removed.");
        }
    }

    public class PurseService : IPurseService
    {
        private readonly IUnitOfWork _unitOfWork;
        private readonly IMapper _mapper;
        private readonly IAuditService _auditService;
        private readonly IAuctionBroadcaster _broadcaster;

        public PurseService(IUnitOfWork unitOfWork, IMapper mapper, IAuditService auditService, IAuctionBroadcaster broadcaster)
        {
            _unitOfWork = unitOfWork;
            _mapper = mapper;
            _auditService = auditService;
            _broadcaster = broadcaster;
        }

        public async Task<ApiResponse<PagedResponse<PurseTransactionDto>>> GetPurseTransactionsAsync(PaginationParams pagination, int? teamId = null, int? auctionId = null)
        {
            var paged = await _unitOfWork.TeamPurseTransactions.GetPagedAsync(
                pagination,
                predicate: t => (!teamId.HasValue || t.TeamId == teamId.Value) &&
                                (!auctionId.HasValue || t.AuctionId == auctionId.Value),
                orderBy: q => q.OrderByDescending(t => t.CreatedAt),
                includes: new List<System.Linq.Expressions.Expression<Func<TeamPurseTransaction, object>>>
                {
                    t => t.Team,
                    t => t.Player!,
                    t => t.Auction!
                }
            );

            var dtos = _mapper.Map<List<PurseTransactionDto>>(paged.Items);
            return ApiResponse<PagedResponse<PurseTransactionDto>>.Ok(new PagedResponse<PurseTransactionDto>(dtos, paged.TotalRecords, pagination.PageNumber, pagination.PageSize));
        }

        public async Task<ApiResponse<PurseTransactionDto>> AdjustPurseAsync(AdjustPurseDto request)
        {
            var team = await _unitOfWork.Teams.GetByIdAsync(request.TeamId);
            if (team == null)
            {
                return ApiResponse<PurseTransactionDto>.Fail("Team not found.");
            }

            var balanceBefore = team.CurrentPurse;
            var balanceAfter = balanceBefore + request.Amount;

            if (balanceAfter < 0)
            {
                return ApiResponse<PurseTransactionDto>.Fail("Adjustment would result in a negative purse balance.");
            }

            team.CurrentPurse = balanceAfter;
            await _unitOfWork.Teams.UpdateAsync(team);

            var tx = new TeamPurseTransaction
            {
                TeamId = request.TeamId,
                AuctionId = request.AuctionId,
                TransactionType = request.TransactionType,
                Amount = Math.Abs(request.Amount),
                BalanceBefore = balanceBefore,
                BalanceAfter = balanceAfter,
                Description = request.Reason
            };

            await _unitOfWork.TeamPurseTransactions.AddAsync(tx);
            await _unitOfWork.SaveChangesAsync();

            await _auditService.LogActionAsync("PURSE_ADJUSTED", "Teams", "Team", team.Id.ToString(), balanceBefore.ToString(), balanceAfter.ToString());
            await _broadcaster.BroadcastPurseUpdatedAsync(team.Id, _mapper.Map<TeamDto>(team));

            return ApiResponse<PurseTransactionDto>.Ok(_mapper.Map<PurseTransactionDto>(tx), "Purse adjusted successfully.");
        }
    }
}
