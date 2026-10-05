using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using AutoMapper;
using FluentAssertions;
using Microsoft.EntityFrameworkCore;
using Moq;
using Xunit;
using CricketAuction.Application.DTOs.Bidding;
using CricketAuction.Application.DTOs.Player;
using CricketAuction.Application.DTOs.Team;
using CricketAuction.Application.Interfaces.Services;
using CricketAuction.Application.Mappings;
using CricketAuction.Domain.Entities;
using CricketAuction.Domain.Enums;
using CricketAuction.Infrastructure.Services;
using CricketAuction.Persistence.Context;
using CricketAuction.Persistence.Repositories;

namespace CricketAuction.Tests
{
    public class AuctionEngineTests
    {
        private readonly IMapper _mapper;
        private readonly Mock<IAuctionBroadcaster> _mockBroadcaster;
        private readonly Mock<INotificationService> _mockNotificationService;
        private readonly Mock<IAuditService> _mockAuditService;
        private readonly Mock<ICurrentUserService> _mockCurrentUserService;

        public AuctionEngineTests()
        {
            var mockMapper = new Mock<IMapper>();
            mockMapper.Setup(m => m.Map<PlayerDto>(It.IsAny<Player>())).Returns((Player p) => new PlayerDto { Id = p.Id, DisplayName = p.DisplayName, Country = p.Country, IsOverseas = p.IsOverseas, PlayerType = p.PlayerType });
            mockMapper.Setup(m => m.Map<PlayerRegistrationDto>(It.IsAny<PlayerRegistration>())).Returns((PlayerRegistration r) => new PlayerRegistrationDto { Id = r.Id, PlayerId = r.PlayerId, BasePrice = r.BasePrice, AuctionStatus = r.AuctionStatus });
            mockMapper.Setup(m => m.Map<TeamDto>(It.IsAny<Team>())).Returns((Team t) => new TeamDto { Id = t.Id, TeamName = t.TeamName, CurrentPurse = t.CurrentPurse, InitialPurse = t.InitialPurse });
            mockMapper.Setup(m => m.Map<AuctionResultDto>(It.IsAny<AuctionResult>())).Returns((AuctionResult r) => new AuctionResultDto { Id = r.Id, AuctionId = r.AuctionId, PlayerId = r.PlayerId, WinningTeamId = r.WinningTeamId, FinalPrice = r.FinalPrice, ResultType = r.ResultType, BasePrice = r.BasePrice });
            _mapper = mockMapper.Object;

            _mockBroadcaster = new Mock<IAuctionBroadcaster>();
            _mockNotificationService = new Mock<INotificationService>();
            _mockAuditService = new Mock<IAuditService>();
            _mockCurrentUserService = new Mock<ICurrentUserService>();
        }

        private CricketAuctionDbContext CreateInMemoryDbContext()
        {
            var options = new DbContextOptionsBuilder<CricketAuctionDbContext>()
                .UseInMemoryDatabase(databaseName: Guid.NewGuid().ToString())
                .Options;

            return new CricketAuctionDbContext(options);
        }

        [Fact]
        public async Task PlaceBid_ShouldRejectBid_WhenTeamHasInsufficientPurse()
        {
            // Arrange
            using var context = CreateInMemoryDbContext();
            var unitOfWork = new UnitOfWork(context);

            var season = new Season { Name = "PCL 2027", Code = "PCL-27", Status = SeasonStatus.Active };
            await context.Seasons.AddAsync(season);

            var team = new Team
            {
                SeasonId = season.Id,
                TeamName = "Mumbai Titans",
                ShortCode = "MT",
                InitialPurse = 100000000,
                CurrentPurse = 10000000, // Only 1 Cr left
                MaxSquadSize = 25,
                MaxForeignPlayers = 8,
                Status = true
            };
            await context.Teams.AddAsync(team);

            var player = new Player
            {
                FirstName = "Virat",
                LastName = "Kohli",
                DisplayName = "Virat Kohli",
                Nationality = "Indian",
                Country = "India",
                IsOverseas = false,
                IsActive = true
            };
            await context.Players.AddAsync(player);

            var auction = new Auction
            {
                SeasonId = season.Id,
                Name = "Mega Auction",
                Status = AuctionStatus.Live,
                CurrentPlayerId = player.Id,
                CurrentBid = 20000000, // 2 Cr
                BidTimerSeconds = 20,
                RemainingTimerSeconds = 20
            };
            await context.Auctions.AddAsync(auction);

            var category = new PlayerCategory { Name = "Marquee", DefaultBasePrice = 20000000 };
            await context.PlayerCategories.AddAsync(category);

            var reg = new PlayerRegistration
            {
                AuctionId = auction.Id,
                PlayerId = player.Id,
                CategoryId = category.Id,
                BasePrice = 20000000,
                RegistrationStatus = RegistrationStatus.Approved,
                AuctionStatus = PlayerAuctionStatus.InAuction
            };
            await context.PlayerRegistrations.AddAsync(reg);
            await context.SaveChangesAsync();

            _mockCurrentUserService.Setup(s => s.RoleType).Returns(UserRoleType.TeamManager);
            _mockCurrentUserService.Setup(s => s.TeamId).Returns(team.Id);

            var biddingService = new BiddingService(
                unitOfWork,
                _mapper,
                _mockCurrentUserService.Object,
                _mockBroadcaster.Object,
                _mockNotificationService.Object,
                _mockAuditService.Object
            );

            // Act: Try to place 5 Cr bid with 1 Cr purse
            var result = await biddingService.PlaceBidAsync(new PlaceBidRequestDto
            {
                AuctionId = auction.Id,
                PlayerId = player.Id,
                BidAmount = 50000000
            });

            // Assert
            result.Success.Should().BeFalse();
            result.Message.Should().Contain("Insufficient purse");
        }

        [Fact]
        public async Task PlaceBid_ShouldRejectBid_WhenTeamReachedOverseasPlayerLimit()
        {
            // Arrange
            using var context = CreateInMemoryDbContext();
            var unitOfWork = new UnitOfWork(context);

            var season = new Season { Name = "PCL 2027", Code = "PCL-27", Status = SeasonStatus.Active };
            await context.Seasons.AddAsync(season);

            var team = new Team
            {
                SeasonId = season.Id,
                TeamName = "Delhi Conquerors",
                ShortCode = "DC",
                InitialPurse = 1000000000,
                CurrentPurse = 800000000,
                MaxSquadSize = 25,
                MaxForeignPlayers = 2, // Limit is 2
                Status = true
            };
            await context.Teams.AddAsync(team);

            // Add 2 overseas players to squad
            var overseas1 = new Player { DisplayName = "Travis Head", Country = "Australia", IsOverseas = true };
            var overseas2 = new Player { DisplayName = "Mitchell Starc", Country = "Australia", IsOverseas = true };
            await context.Players.AddRangeAsync(overseas1, overseas2);
            await context.SaveChangesAsync();

            await context.TeamSquads.AddRangeAsync(
                new TeamSquad { TeamId = team.Id, SeasonId = season.Id, PlayerId = overseas1.Id, Player = overseas1 },
                new TeamSquad { TeamId = team.Id, SeasonId = season.Id, PlayerId = overseas2.Id, Player = overseas2 }
            );

            // New overseas player on the floor
            var targetPlayer = new Player { DisplayName = "Rashid Khan", Country = "Afghanistan", IsOverseas = true };
            await context.Players.AddAsync(targetPlayer);

            var auction = new Auction
            {
                SeasonId = season.Id,
                Name = "Mega Auction",
                Status = AuctionStatus.Live,
                CurrentPlayerId = targetPlayer.Id,
                CurrentBid = 20000000,
                BidTimerSeconds = 20,
                RemainingTimerSeconds = 20
            };
            await context.Auctions.AddAsync(auction);

            var category = new PlayerCategory { Name = "Marquee", DefaultBasePrice = 20000000 };
            await context.PlayerCategories.AddAsync(category);

            var reg = new PlayerRegistration
            {
                AuctionId = auction.Id,
                PlayerId = targetPlayer.Id,
                CategoryId = category.Id,
                BasePrice = 20000000,
                RegistrationStatus = RegistrationStatus.Approved,
                AuctionStatus = PlayerAuctionStatus.InAuction
            };
            await context.PlayerRegistrations.AddAsync(reg);
            await context.SaveChangesAsync();

            _mockCurrentUserService.Setup(s => s.RoleType).Returns(UserRoleType.TeamManager);
            _mockCurrentUserService.Setup(s => s.TeamId).Returns(team.Id);

            var biddingService = new BiddingService(
                unitOfWork,
                _mapper,
                _mockCurrentUserService.Object,
                _mockBroadcaster.Object,
                _mockNotificationService.Object,
                _mockAuditService.Object
            );

            // Act
            var result = await biddingService.PlaceBidAsync(new PlaceBidRequestDto
            {
                AuctionId = auction.Id,
                PlayerId = targetPlayer.Id,
                BidAmount = 25000000
            });

            // Assert
            result.Success.Should().BeFalse();
            result.Message.Should().Contain("overseas limit");
        }

        [Fact]
        public async Task MarkSold_ShouldDeductPurse_AndAddPlayerToSquad_Atomically()
        {
            // Arrange
            using var context = CreateInMemoryDbContext();
            var unitOfWork = new UnitOfWork(context);

            var season = new Season { Name = "PCL 2027", Code = "PCL-27", Status = SeasonStatus.Active };
            await context.Seasons.AddAsync(season);

            var team = new Team
            {
                SeasonId = season.Id,
                TeamName = "Chennai Super Kings",
                ShortCode = "CSK",
                InitialPurse = 1000000000, // 100 Cr
                CurrentPurse = 1000000000,
                MaxSquadSize = 25,
                MaxForeignPlayers = 8,
                Status = true
            };
            await context.Teams.AddAsync(team);

            var player = new Player
            {
                FirstName = "Jasprit",
                LastName = "Bumrah",
                DisplayName = "Jasprit Bumrah",
                Nationality = "Indian",
                Country = "India",
                IsOverseas = false,
                IsActive = true
            };
            await context.Players.AddAsync(player);

            var category = new PlayerCategory { Name = "Marquee", DefaultBasePrice = 20000000 };
            await context.PlayerCategories.AddAsync(category);

            var auction = new Auction
            {
                SeasonId = season.Id,
                Name = "Mega Auction",
                Status = AuctionStatus.Live,
                CurrentPlayerId = player.Id,
                CurrentBid = 140000000, // 14 Cr
                CurrentWinningTeamId = team.Id,
                CurrentWinningTeam = team
            };
            await context.Auctions.AddAsync(auction);

            var reg = new PlayerRegistration
            {
                AuctionId = auction.Id,
                PlayerId = player.Id,
                CategoryId = category.Id,
                BasePrice = 20000000,
                RegistrationStatus = RegistrationStatus.Approved,
                AuctionStatus = PlayerAuctionStatus.InAuction
            };
            await context.PlayerRegistrations.AddAsync(reg);

            var queueItem = new AuctionQueue
            {
                AuctionId = auction.Id,
                PlayerId = player.Id,
                SetNumber = 1,
                OrderIndex = 1,
                Status = PlayerAuctionStatus.InAuction
            };
            await context.AuctionQueues.AddAsync(queueItem);
            await context.SaveChangesAsync();

            var auctioneerUser = new User { Id = 3, Username = "auctioneer", Email = "auctioneer@test.com", FullName = "Auctioneer", RoleType = UserRoleType.Auctioneer };
            await context.Users.AddAsync(auctioneerUser);
            await context.SaveChangesAsync();

            _mockCurrentUserService.Setup(s => s.RoleType).Returns(UserRoleType.Auctioneer);
            _mockCurrentUserService.Setup(s => s.UserId).Returns(auctioneerUser.Id);

            var biddingService = new BiddingService(
                unitOfWork,
                _mapper,
                _mockCurrentUserService.Object,
                _mockBroadcaster.Object,
                _mockNotificationService.Object,
                _mockAuditService.Object
            );

            // Act: Auctioneer marks SOLD
            var result = await biddingService.MarkSoldAsync(auction.Id);

            // Assert
            result.Success.Should().BeTrue(because: result.Message);
            result.Data.Should().NotBeNull();
            result.Data!.FinalPrice.Should().Be(140000000);
            result.Data.WinningTeamName.Should().Be("Chennai Super Kings");

            // Verify Team Purse deducted by 14 Cr
            var updatedTeam = await context.Teams.FindAsync(team.Id);
            updatedTeam!.CurrentPurse.Should().Be(860000000); // 100 Cr - 14 Cr = 86 Cr

            // Verify Squad record created
            var squadMember = await context.TeamSquads.FirstOrDefaultAsync(s => s.TeamId == team.Id && s.PlayerId == player.Id);
            squadMember.Should().NotBeNull();
            squadMember!.BoughtPrice.Should().Be(140000000);

            // Verify Purse Transaction logged
            var tx = await context.TeamPurseTransactions.FirstOrDefaultAsync(t => t.TeamId == team.Id && t.PlayerId == player.Id);
            tx.Should().NotBeNull();
            tx!.TransactionType.Should().Be(TransactionType.PlayerPurchase);
            tx.Amount.Should().Be(140000000);
            tx.BalanceBefore.Should().Be(1000000000);
            tx.BalanceAfter.Should().Be(860000000);

            // Verify Statuses updated
            var updatedReg = await context.PlayerRegistrations.FindAsync(reg.Id);
            updatedReg!.AuctionStatus.Should().Be(PlayerAuctionStatus.Sold);

            var updatedQueue = await context.AuctionQueues.FindAsync(queueItem.Id);
            updatedQueue!.Status.Should().Be(PlayerAuctionStatus.Sold);
        }

        [Fact]
        public async Task MarkUnsold_ShouldMovePlayerToUnsoldPool_AndClearAuctionSpotlight()
        {
            // Arrange
            using var context = CreateInMemoryDbContext();
            var unitOfWork = new UnitOfWork(context);

            var season = new Season { Name = "PCL 2027", Code = "PCL-27", Status = SeasonStatus.Active };
            await context.Seasons.AddAsync(season);

            var player = new Player { DisplayName = "James Anderson", Country = "England", IsOverseas = true, IsActive = true };
            await context.Players.AddAsync(player);

            var category = new PlayerCategory { Name = "Platinum", DefaultBasePrice = 15000000 };
            await context.PlayerCategories.AddAsync(category);

            var auction = new Auction
            {
                SeasonId = season.Id,
                Name = "Mega Auction",
                Status = AuctionStatus.Live,
                CurrentPlayerId = player.Id,
                CurrentBid = 15000000
            };
            await context.Auctions.AddAsync(auction);

            var reg = new PlayerRegistration
            {
                AuctionId = auction.Id,
                PlayerId = player.Id,
                CategoryId = category.Id,
                BasePrice = 15000000,
                RegistrationStatus = RegistrationStatus.Approved,
                AuctionStatus = PlayerAuctionStatus.InAuction
            };
            await context.PlayerRegistrations.AddAsync(reg);
            await context.SaveChangesAsync();

            var auctioneerUser = new User { Id = 3, Username = "auctioneer", Email = "auctioneer@test.com", FullName = "Auctioneer", RoleType = UserRoleType.Auctioneer };
            await context.Users.AddAsync(auctioneerUser);
            await context.SaveChangesAsync();

            _mockCurrentUserService.Setup(s => s.RoleType).Returns(UserRoleType.Auctioneer);
            _mockCurrentUserService.Setup(s => s.UserId).Returns(auctioneerUser.Id);

            var biddingService = new BiddingService(unitOfWork, _mapper, _mockCurrentUserService.Object, _mockBroadcaster.Object, _mockNotificationService.Object, _mockAuditService.Object);

            // Act
            var result = await biddingService.MarkUnsoldAsync(auction.Id);

            // Assert
            result.Success.Should().BeTrue();
            result.Data!.ResultType.Should().Be(AuctionResultType.Unsold);
            result.Data.WinningTeamId.Should().BeNull();

            var updatedAuction = await context.Auctions.FindAsync(auction.Id);
            updatedAuction!.CurrentPlayerId.Should().BeNull();
            updatedAuction.CurrentWinningTeamId.Should().BeNull();

            var updatedReg = await context.PlayerRegistrations.FindAsync(reg.Id);
            updatedReg!.AuctionStatus.Should().Be(PlayerAuctionStatus.Unsold);
        }

        [Fact]
        public async Task ReAuctionPlayer_ShouldQueueUnsoldPlayer_ForNextRound()
        {
            // Arrange
            using var context = CreateInMemoryDbContext();
            var unitOfWork = new UnitOfWork(context);

            var season = new Season { Name = "PCL 2027", Code = "PCL-27", Status = SeasonStatus.Active };
            await context.Seasons.AddAsync(season);

            var player = new Player { DisplayName = "Kane Williamson", Country = "New Zealand", IsOverseas = true, IsActive = true };
            await context.Players.AddAsync(player);

            var category = new PlayerCategory { Name = "Platinum", DefaultBasePrice = 20000000 };
            await context.PlayerCategories.AddAsync(category);

            var auction = new Auction { SeasonId = season.Id, Name = "Mega Auction", Status = AuctionStatus.Live };
            await context.Auctions.AddAsync(auction);

            var reg = new PlayerRegistration
            {
                AuctionId = auction.Id,
                PlayerId = player.Id,
                CategoryId = category.Id,
                BasePrice = 20000000,
                RegistrationStatus = RegistrationStatus.Approved,
                AuctionStatus = PlayerAuctionStatus.Unsold
            };
            await context.PlayerRegistrations.AddAsync(reg);

            var queue = new AuctionQueue
            {
                AuctionId = auction.Id,
                PlayerId = player.Id,
                SetNumber = 1,
                OrderIndex = 1,
                Status = PlayerAuctionStatus.Unsold,
                RoundNumber = 1
            };
            await context.AuctionQueues.AddAsync(queue);
            await context.SaveChangesAsync();

            _mockCurrentUserService.Setup(s => s.RoleType).Returns(UserRoleType.Auctioneer);
            var biddingService = new BiddingService(unitOfWork, _mapper, _mockCurrentUserService.Object, _mockBroadcaster.Object, _mockNotificationService.Object, _mockAuditService.Object);

            // Act: Re-auction with discounted base price (1.5 Cr)
            var result = await biddingService.ReAuctionPlayerAsync(auction.Id, player.Id, newBasePrice: 15000000);

            // Assert
            result.Success.Should().BeTrue();

            var updatedReg = await context.PlayerRegistrations.FindAsync(reg.Id);
            updatedReg!.AuctionStatus.Should().Be(PlayerAuctionStatus.Queued);
            updatedReg.BasePrice.Should().Be(15000000);

            var updatedQueue = await context.AuctionQueues.FindAsync(queue.Id);
            updatedQueue!.Status.Should().Be(PlayerAuctionStatus.Queued);
            updatedQueue.RoundNumber.Should().Be(2);
        }
    }
}
