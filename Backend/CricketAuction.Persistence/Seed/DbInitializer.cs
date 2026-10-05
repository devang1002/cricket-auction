using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using CricketAuction.Domain.Entities;
using CricketAuction.Domain.Enums;
using CricketAuction.Persistence.Context;

namespace CricketAuction.Persistence.Seed
{
    public static class DbInitializer
    {
        public static async Task SeedAsync(CricketAuctionDbContext context)
        {
            await context.Database.EnsureCreatedAsync();

            // 1. Seed Roles & Permissions
            if (!await context.Roles.AnyAsync())
            {
                var permissions = new List<Permission>
                {
                    // Season
                    new Permission { Name = "View Seasons", Code = "seasons.view", Module = "Seasons" },
                    new Permission { Name = "Manage Seasons", Code = "seasons.manage", Module = "Seasons" },
                    // Auction
                    new Permission { Name = "View Auctions", Code = "auctions.view", Module = "Auctions" },
                    new Permission { Name = "Manage Auctions", Code = "auctions.manage", Module = "Auctions" },
                    new Permission { Name = "Auctioneer Control", Code = "auctions.control", Module = "Auctions" },
                    // Teams
                    new Permission { Name = "View Teams", Code = "teams.view", Module = "Teams" },
                    new Permission { Name = "Manage Teams", Code = "teams.manage", Module = "Teams" },
                    new Permission { Name = "Manage Squad", Code = "teams.squad", Module = "Teams" },
                    // Players
                    new Permission { Name = "View Players", Code = "players.view", Module = "Players" },
                    new Permission { Name = "Manage Players", Code = "players.manage", Module = "Players" },
                    new Permission { Name = "Register Players", Code = "players.register", Module = "Players" },
                    new Permission { Name = "Approve Players", Code = "players.approve", Module = "Players" },
                    // Bidding
                    new Permission { Name = "Participate in Bidding", Code = "bidding.participate", Module = "Bidding" },
                    new Permission { Name = "View Live Bidding", Code = "bidding.view", Module = "Bidding" },
                    new Permission { Name = "Override Bid", Code = "bidding.override", Module = "Bidding" },
                    // Reports & Audit
                    new Permission { Name = "View Reports", Code = "reports.view", Module = "Reports" },
                    new Permission { Name = "Export Reports", Code = "reports.export", Module = "Reports" },
                    new Permission { Name = "View Audit Logs", Code = "audit.view", Module = "Audit" },
                    // Users & Settings
                    new Permission { Name = "Manage Users", Code = "users.manage", Module = "Users" },
                    new Permission { Name = "Manage Settings", Code = "settings.manage", Module = "Settings" }
                };

                await context.Permissions.AddRangeAsync(permissions);
                await context.SaveChangesAsync();

                var superAdminRole = new Role { Name = "SuperAdmin", Description = "Full unrestricted system access", IsSystemRole = true };
                var adminRole = new Role { Name = "Admin", Description = "Administrative management access", IsSystemRole = true };
                var auctioneerRole = new Role { Name = "Auctioneer", Description = "Live auction controller and conductor", IsSystemRole = true };
                var teamManagerRole = new Role { Name = "TeamManager", Description = "Team squad, purse, and live bidding manager", IsSystemRole = true };
                var viewerRole = new Role { Name = "Viewer", Description = "Read-only audience and observer access", IsSystemRole = true };

                await context.Roles.AddRangeAsync(superAdminRole, adminRole, auctioneerRole, teamManagerRole, viewerRole);
                await context.SaveChangesAsync();

                // Attach all permissions to SuperAdmin
                foreach (var perm in permissions)
                {
                    context.RolePermissions.Add(new RolePermission { RoleId = superAdminRole.Id, PermissionId = perm.Id });
                }

                // Attach Admin permissions
                var adminPerms = permissions.Where(p => p.Code != "users.manage" || p.Code != "bidding.override").ToList();
                foreach (var perm in adminPerms)
                {
                    context.RolePermissions.Add(new RolePermission { RoleId = adminRole.Id, PermissionId = perm.Id });
                }

                // Attach Auctioneer permissions
                var auctioneerPerms = permissions.Where(p => p.Code.StartsWith("auctions.") || p.Code.StartsWith("bidding.") || p.Code == "players.view" || p.Code == "teams.view").ToList();
                foreach (var perm in auctioneerPerms)
                {
                    context.RolePermissions.Add(new RolePermission { RoleId = auctioneerRole.Id, PermissionId = perm.Id });
                }

                // Attach Team Manager permissions
                var tmPerms = permissions.Where(p => p.Code == "teams.view" || p.Code == "teams.squad" || p.Code == "players.view" || p.Code == "bidding.participate" || p.Code == "bidding.view" || p.Code == "reports.view").ToList();
                foreach (var perm in tmPerms)
                {
                    context.RolePermissions.Add(new RolePermission { RoleId = teamManagerRole.Id, PermissionId = perm.Id });
                }

                // Attach Viewer permissions
                var viewerPerms = permissions.Where(p => p.Code.EndsWith(".view")).ToList();
                foreach (var perm in viewerPerms)
                {
                    context.RolePermissions.Add(new RolePermission { RoleId = viewerRole.Id, PermissionId = perm.Id });
                }

                await context.SaveChangesAsync();
            }

            // 2. Seed Season
            if (!await context.Seasons.AnyAsync())
            {
                var season = new Season
                {
                    Name = "Premier Cricket League 2027",
                    Code = "PCL-2027",
                    Description = "Official 2027 Edition of the Premier Cricket League featuring 8 Franchise Teams and 100+ World-Class Players.",
                    StartDate = new DateTime(2027, 3, 15),
                    EndDate = new DateTime(2027, 5, 30),
                    Status = SeasonStatus.Active
                };
                await context.Seasons.AddAsync(season);
                await context.SaveChangesAsync();

                // 3. Seed 8 Franchises / Teams
                var teams = new List<Team>
                {
                    new Team
                    {
                        SeasonId = season.Id,
                        TeamName = "Mumbai Titans",
                        ShortCode = "MT",
                        Logo = "https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=150&auto=format&fit=crop&q=80",
                        PrimaryColor = "#004BA0",
                        SecondaryColor = "#D4AF37",
                        OwnerName = "Reliance Sports Horizon",
                        ManagerName = "Rohit Sharma (Manager)",
                        HomeCity = "Mumbai",
                        InitialPurse = 1000000000,
                        CurrentPurse = 1000000000,
                        MaxSquadSize = 25,
                        MinSquadSize = 18,
                        MaxForeignPlayers = 8,
                        MaxDomesticPlayers = 17,
                        Status = true
                    },
                    new Team
                    {
                        SeasonId = season.Id,
                        TeamName = "Delhi Conquerors",
                        ShortCode = "DC",
                        Logo = "https://images.unsplash.com/photo-1579952363873-27f3bade9f55?w=150&auto=format&fit=crop&q=80",
                        PrimaryColor = "#0078BC",
                        SecondaryColor = "#D71920",
                        OwnerName = "GMR Capitals Group",
                        ManagerName = "Parth Jindal",
                        HomeCity = "New Delhi",
                        InitialPurse = 1000000000,
                        CurrentPurse = 1000000000,
                        MaxSquadSize = 25,
                        MinSquadSize = 18,
                        MaxForeignPlayers = 8,
                        MaxDomesticPlayers = 17,
                        Status = true
                    },
                    new Team
                    {
                        SeasonId = season.Id,
                        TeamName = "Chennai Super Kings",
                        ShortCode = "CSK",
                        Logo = "https://images.unsplash.com/photo-1531415074968-036ba1b575da?w=150&auto=format&fit=crop&q=80",
                        PrimaryColor = "#F9CD05",
                        SecondaryColor = "#0081E9",
                        OwnerName = "Chennai Sports League Ltd",
                        ManagerName = "Kasi Viswanathan",
                        HomeCity = "Chennai",
                        InitialPurse = 1000000000,
                        CurrentPurse = 1000000000,
                        MaxSquadSize = 25,
                        MinSquadSize = 18,
                        MaxForeignPlayers = 8,
                        MaxDomesticPlayers = 17,
                        Status = true
                    },
                    new Team
                    {
                        SeasonId = season.Id,
                        TeamName = "Royal Bengaluru",
                        ShortCode = "RB",
                        Logo = "https://images.unsplash.com/photo-1517649763962-0c623266ddc0?w=150&auto=format&fit=crop&q=80",
                        PrimaryColor = "#EC1C24",
                        SecondaryColor = "#1E293B",
                        OwnerName = "United Spirits Syndicate",
                        ManagerName = "Prathmesh Mishra",
                        HomeCity = "Bengaluru",
                        InitialPurse = 1000000000,
                        CurrentPurse = 1000000000,
                        MaxSquadSize = 25,
                        MinSquadSize = 18,
                        MaxForeignPlayers = 8,
                        MaxDomesticPlayers = 17,
                        Status = true
                    },
                    new Team
                    {
                        SeasonId = season.Id,
                        TeamName = "Gujarat Strikers",
                        ShortCode = "GS",
                        Logo = "https://images.unsplash.com/photo-1587280501635-68a0e82cd5ff?w=150&auto=format&fit=crop&q=80",
                        PrimaryColor = "#1B2133",
                        SecondaryColor = "#E2A03F",
                        OwnerName = "CVC Capital Partners",
                        ManagerName = "Vikram Solanki",
                        HomeCity = "Ahmedabad",
                        InitialPurse = 1000000000,
                        CurrentPurse = 1000000000,
                        MaxSquadSize = 25,
                        MinSquadSize = 18,
                        MaxForeignPlayers = 8,
                        MaxDomesticPlayers = 17,
                        Status = true
                    },
                    new Team
                    {
                        SeasonId = season.Id,
                        TeamName = "Rajasthan Royals",
                        ShortCode = "RR",
                        Logo = "https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=150&auto=format&fit=crop&q=80",
                        PrimaryColor = "#EA1A85",
                        SecondaryColor = "#254AA5",
                        OwnerName = "Emerging Media IPL Ltd",
                        ManagerName = "Manoj Badale",
                        HomeCity = "Jaipur",
                        InitialPurse = 1000000000,
                        CurrentPurse = 1000000000,
                        MaxSquadSize = 25,
                        MinSquadSize = 18,
                        MaxForeignPlayers = 8,
                        MaxDomesticPlayers = 17,
                        Status = true
                    },
                    new Team
                    {
                        SeasonId = season.Id,
                        TeamName = "Kolkata Champions",
                        ShortCode = "KC",
                        Logo = "https://images.unsplash.com/photo-1511512578047-dfb367046420?w=150&auto=format&fit=crop&q=80",
                        PrimaryColor = "#3A225D",
                        SecondaryColor = "#F3B007",
                        OwnerName = "Red Chillies Global Ventures",
                        ManagerName = "Venky Mysore",
                        HomeCity = "Kolkata",
                        InitialPurse = 1000000000,
                        CurrentPurse = 1000000000,
                        MaxSquadSize = 25,
                        MinSquadSize = 18,
                        MaxForeignPlayers = 8,
                        MaxDomesticPlayers = 17,
                        Status = true
                    },
                    new Team
                    {
                        SeasonId = season.Id,
                        TeamName = "Hyderabad Hawks",
                        ShortCode = "HH",
                        Logo = "https://images.unsplash.com/photo-1508098682722-e99c43a406b2?w=150&auto=format&fit=crop&q=80",
                        PrimaryColor = "#F26522",
                        SecondaryColor = "#111827",
                        OwnerName = "SUN Group Entertainment",
                        ManagerName = "Kavya Maran",
                        HomeCity = "Hyderabad",
                        InitialPurse = 1000000000,
                        CurrentPurse = 1000000000,
                        MaxSquadSize = 25,
                        MinSquadSize = 18,
                        MaxForeignPlayers = 8,
                        MaxDomesticPlayers = 17,
                        Status = true
                    }
                };

                await context.Teams.AddRangeAsync(teams);
                await context.SaveChangesAsync();

                // 4. Seed Users
                var superAdminRole = await context.Roles.FirstAsync(r => r.Name == "SuperAdmin");
                var adminRole = await context.Roles.FirstAsync(r => r.Name == "Admin");
                var auctioneerRole = await context.Roles.FirstAsync(r => r.Name == "Auctioneer");
                var teamManagerRole = await context.Roles.FirstAsync(r => r.Name == "TeamManager");
                var viewerRole = await context.Roles.FirstAsync(r => r.Name == "Viewer");

                var hashedDefaultPassword = BCrypt.Net.BCrypt.HashPassword("Admin@123");

                var users = new List<User>
                {
                    new User
                    {
                        Username = "superadmin",
                        Email = "superadmin@cricketauction.com",
                        PasswordHash = hashedDefaultPassword,
                        FullName = "Vikramaditya Singhania (Super Admin)",
                        RoleType = UserRoleType.SuperAdmin,
                        RoleId = superAdminRole.Id,
                        IsActive = true
                    },
                    new User
                    {
                        Username = "admin",
                        Email = "admin@cricketauction.com",
                        PasswordHash = hashedDefaultPassword,
                        FullName = "Rajeshwari Patel (League Admin)",
                        RoleType = UserRoleType.Admin,
                        RoleId = adminRole.Id,
                        IsActive = true
                    },
                    new User
                    {
                        Username = "auctioneer",
                        Email = "auctioneer@cricketauction.com",
                        PasswordHash = hashedDefaultPassword,
                        FullName = "Hugh Edmeades (Official Auctioneer)",
                        RoleType = UserRoleType.Auctioneer,
                        RoleId = auctioneerRole.Id,
                        IsActive = true
                    },
                    new User
                    {
                        Username = "manager_mum",
                        Email = "manager_mum@cricketauction.com",
                        PasswordHash = hashedDefaultPassword,
                        FullName = "Akash Ambani (Mumbai Titans)",
                        RoleType = UserRoleType.TeamManager,
                        RoleId = teamManagerRole.Id,
                        TeamId = teams[0].Id, // Mumbai Titans
                        IsActive = true
                    },
                    new User
                    {
                        Username = "manager_del",
                        Email = "manager_del@cricketauction.com",
                        PasswordHash = hashedDefaultPassword,
                        FullName = "Parth Jindal (Delhi Conquerors)",
                        RoleType = UserRoleType.TeamManager,
                        RoleId = teamManagerRole.Id,
                        TeamId = teams[1].Id, // Delhi Conquerors
                        IsActive = true
                    },
                    new User
                    {
                        Username = "manager_che",
                        Email = "manager_che@cricketauction.com",
                        PasswordHash = hashedDefaultPassword,
                        FullName = "Kasi Viswanathan (Chennai Super Kings)",
                        RoleType = UserRoleType.TeamManager,
                        RoleId = teamManagerRole.Id,
                        TeamId = teams[2].Id, // Chennai Super Kings
                        IsActive = true
                    },
                    new User
                    {
                        Username = "manager_blr",
                        Email = "manager_blr@cricketauction.com",
                        PasswordHash = hashedDefaultPassword,
                        FullName = "Prathmesh Mishra (Royal Bengaluru)",
                        RoleType = UserRoleType.TeamManager,
                        RoleId = teamManagerRole.Id,
                        TeamId = teams[3].Id, // Royal Bengaluru
                        IsActive = true
                    },
                    new User
                    {
                        Username = "manager_guj",
                        Email = "manager_guj@cricketauction.com",
                        PasswordHash = hashedDefaultPassword,
                        FullName = "Vikram Solanki (Gujarat Strikers)",
                        RoleType = UserRoleType.TeamManager,
                        RoleId = teamManagerRole.Id,
                        TeamId = teams[4].Id, // Gujarat Strikers
                        IsActive = true
                    },
                    new User
                    {
                        Username = "manager_raj",
                        Email = "manager_raj@cricketauction.com",
                        PasswordHash = hashedDefaultPassword,
                        FullName = "Manoj Badale (Rajasthan Royals)",
                        RoleType = UserRoleType.TeamManager,
                        RoleId = teamManagerRole.Id,
                        TeamId = teams[5].Id, // Rajasthan Royals
                        IsActive = true
                    },
                    new User
                    {
                        Username = "manager_kol",
                        Email = "manager_kol@cricketauction.com",
                        PasswordHash = hashedDefaultPassword,
                        FullName = "Venky Mysore (Kolkata Champions)",
                        RoleType = UserRoleType.TeamManager,
                        RoleId = teamManagerRole.Id,
                        TeamId = teams[6].Id, // Kolkata Champions
                        IsActive = true
                    },
                    new User
                    {
                        Username = "manager_hyd",
                        Email = "manager_hyd@cricketauction.com",
                        PasswordHash = hashedDefaultPassword,
                        FullName = "Kavya Maran (Hyderabad Hawks)",
                        RoleType = UserRoleType.TeamManager,
                        RoleId = teamManagerRole.Id,
                        TeamId = teams[7].Id, // Hyderabad Hawks
                        IsActive = true
                    },
                    new User
                    {
                        Username = "viewer",
                        Email = "fan_viewer@cricketauction.com",
                        PasswordHash = hashedDefaultPassword,
                        FullName = "Cricket Fan (Live Viewer)",
                        RoleType = UserRoleType.Viewer,
                        RoleId = viewerRole.Id,
                        IsActive = true
                    }
                };

                await context.Users.AddRangeAsync(users);
                await context.SaveChangesAsync();

                // 5. Seed Player Categories
                var categories = new List<PlayerCategory>
                {
                    new PlayerCategory { Name = "Marquee", Description = "Tier-1 elite global cricket superstars", DefaultBasePrice = 20000000, Sequence = 1, IsActive = true },
                    new PlayerCategory { Name = "Platinum", Description = "Established international match-winners", DefaultBasePrice = 15000000, Sequence = 2, IsActive = true },
                    new PlayerCategory { Name = "Gold", Description = "Proven international & premier domestic stars", DefaultBasePrice = 10000000, Sequence = 3, IsActive = true },
                    new PlayerCategory { Name = "Silver", Description = "Key domestic specialists and versatile performers", DefaultBasePrice = 5000000, Sequence = 4, IsActive = true },
                    new PlayerCategory { Name = "Emerging", Description = "Exciting uncapped and rising young sensations", DefaultBasePrice = 2000000, Sequence = 5, IsActive = true }
                };

                await context.PlayerCategories.AddRangeAsync(categories);
                await context.SaveChangesAsync();

                // 6. Seed 100+ Players with realistic stats and images
                var rawPlayers = GenerateRawPlayersList();
                var seededPlayers = new List<Player>();

                foreach (var p in rawPlayers)
                {
                    var playerEntity = new Player
                    {
                        FirstName = p.FirstName,
                        LastName = p.LastName,
                        DisplayName = p.DisplayName,
                        DateOfBirth = p.DateOfBirth,
                        Nationality = p.Nationality,
                        Country = p.Country,
                        IsOverseas = p.IsOverseas,
                        PlayerType = p.PlayerType,
                        BattingStyle = p.BattingStyle,
                        BowlingStyle = p.BowlingStyle,
                        BowlingType = p.BowlingType,
                        WicketKeeper = p.WicketKeeper,
                        ProfileImage = p.ProfileImage,
                        Biography = p.Biography,
                        IsActive = true,
                        CareerStats = new PlayerCareerStats
                        {
                            Matches = p.Matches,
                            Runs = p.Runs,
                            HighestScore = p.HighestScore,
                            BattingAverage = p.BattingAverage,
                            StrikeRate = p.StrikeRate,
                            Hundreds = p.Hundreds,
                            Fifties = p.Fifties,
                            Wickets = p.Wickets,
                            BestBowling = p.BestBowling,
                            BowlingAverage = p.BowlingAverage,
                            Economy = p.Economy,
                            Catches = p.Catches,
                            Stumpings = p.Stumpings
                        }
                    };

                    seededPlayers.Add(playerEntity);
                }

                await context.Players.AddRangeAsync(seededPlayers);
                await context.SaveChangesAsync();

                // 7. Seed Mega Auction
                var auction = new Auction
                {
                    SeasonId = season.Id,
                    Name = "PCL 2027 Mega Player Auction",
                    AuctionType = AuctionType.MegaAuction,
                    StartDate = DateTime.UtcNow.Date,
                    StartTime = new TimeSpan(11, 0, 0),
                    EndTime = new TimeSpan(19, 0, 0),
                    Status = AuctionStatus.Live,
                    Description = "Grand 2027 Mega Auction live bidding event with 8 franchised teams contesting over 100 international and domestic players.",
                    BidTimerSeconds = 20,
                    RemainingTimerSeconds = 20,
                    CurrentRound = 1
                };

                await context.Auctions.AddAsync(auction);
                await context.SaveChangesAsync();

                // 8. Seed Auction Rule & Increments
                var auctionRule = new AuctionRule
                {
                    AuctionId = auction.Id,
                    DefaultTeamPurse = 1000000000,
                    MaxTeamPurse = 1000000000,
                    MinSquadSize = 18,
                    MaxSquadSize = 25,
                    MaxOverseasPlayers = 8,
                    MinDomesticPlayers = 10,
                    DefaultBidTimerSeconds = 20,
                    LowPurseThreshold = 50000000,
                    AutoSellOnTimerExpiry = false,
                    BidIncrementRules = new List<AuctionBidIncrementRule>
                    {
                        new AuctionBidIncrementRule { MinPrice = 0, MaxPrice = 10000000, IncrementAmount = 1000000 },          // 0 to 1 Cr: 10 Lakh
                        new AuctionBidIncrementRule { MinPrice = 10000000, MaxPrice = 50000000, IncrementAmount = 2500000 },     // 1 to 5 Cr: 25 Lakh
                        new AuctionBidIncrementRule { MinPrice = 50000000, MaxPrice = 100000000, IncrementAmount = 5000000 },    // 5 to 10 Cr: 50 Lakh
                        new AuctionBidIncrementRule { MinPrice = 100000000, MaxPrice = 500000000, IncrementAmount = 10000000 }   // 10 Cr+: 1 Cr
                    }
                };

                await context.AuctionRules.AddAsync(auctionRule);
                await context.SaveChangesAsync();

                // 9. Register players into auction and create queue
                var marqueeCat = categories.First(c => c.Name == "Marquee");
                var platinumCat = categories.First(c => c.Name == "Platinum");
                var goldCat = categories.First(c => c.Name == "Gold");
                var silverCat = categories.First(c => c.Name == "Silver");
                var emergingCat = categories.First(c => c.Name == "Emerging");

                var registrations = new List<PlayerRegistration>();
                var queueItems = new List<AuctionQueue>();

                for (int i = 0; i < seededPlayers.Count; i++)
                {
                    var player = seededPlayers[i];
                    PlayerCategory cat;
                    int setNumber;

                    if (i < 10)
                    {
                        cat = marqueeCat;
                        setNumber = 1; // Marquee Set
                    }
                    else if (i < 25)
                    {
                        cat = platinumCat;
                        setNumber = 2; // Platinum Set
                    }
                    else if (i < 50)
                    {
                        cat = goldCat;
                        setNumber = 3; // Gold Set
                    }
                    else if (i < 75)
                    {
                        cat = silverCat;
                        setNumber = 4; // Silver Set
                    }
                    else
                    {
                        cat = emergingCat;
                        setNumber = 5; // Emerging Set
                    }

                    var reg = new PlayerRegistration
                    {
                        AuctionId = auction.Id,
                        PlayerId = player.Id,
                        CategoryId = cat.Id,
                        BasePrice = cat.DefaultBasePrice,
                        RegistrationStatus = RegistrationStatus.Approved,
                        AuctionStatus = PlayerAuctionStatus.Queued,
                        SetNumber = setNumber,
                        SequenceInSet = (i % 15) + 1,
                        ApprovedBy = "superadmin",
                        ApprovedAt = DateTime.UtcNow
                    };
                    registrations.Add(reg);

                    queueItems.Add(new AuctionQueue
                    {
                        AuctionId = auction.Id,
                        PlayerId = player.Id,
                        SetNumber = setNumber,
                        OrderIndex = i + 1,
                        Status = PlayerAuctionStatus.Queued,
                        RoundNumber = 1
                    });
                }

                await context.PlayerRegistrations.AddRangeAsync(registrations);
                await context.AuctionQueues.AddRangeAsync(queueItems);
                await context.SaveChangesAsync();

                // Set initial spotlight player (First Marquee player)
                var firstPlayer = seededPlayers[0];
                var firstReg = registrations[0];
                firstReg.AuctionStatus = PlayerAuctionStatus.InAuction;
                queueItems[0].Status = PlayerAuctionStatus.InAuction;

                auction.CurrentPlayerId = firstPlayer.Id;
                auction.CurrentBid = firstReg.BasePrice;
                auction.CurrentWinningTeamId = null;

                // 10. Seed a couple of pre-auction Retentions for realistic purse balances
                // E.g. Mumbai retains Player #11 for 15 Cr, Chennai retains Player #12 for 15 Cr
                if (seededPlayers.Count > 12)
                {
                    var pMum = seededPlayers[10];
                    var pChe = seededPlayers[11];

                    var retentionMum = new PlayerRetention
                    {
                        SeasonId = season.Id,
                        TeamId = teams[0].Id,
                        PlayerId = pMum.Id,
                        RetentionPrice = 150000000, // 15 Cr
                        Status = RetentionStatus.Approved,
                        ApprovedBy = "superadmin",
                        ApprovedAt = DateTime.UtcNow
                    };

                    var retentionChe = new PlayerRetention
                    {
                        SeasonId = season.Id,
                        TeamId = teams[2].Id,
                        PlayerId = pChe.Id,
                        RetentionPrice = 150000000, // 15 Cr
                        Status = RetentionStatus.Approved,
                        ApprovedBy = "superadmin",
                        ApprovedAt = DateTime.UtcNow
                    };

                    await context.PlayerRetentions.AddRangeAsync(retentionMum, retentionChe);

                    // Update Mumbai Team Squad & Purse
                    teams[0].CurrentPurse -= 150000000;
                    context.TeamSquads.Add(new TeamSquad
                    {
                        TeamId = teams[0].Id,
                        SeasonId = season.Id,
                        PlayerId = pMum.Id,
                        AuctionId = auction.Id,
                        BoughtPrice = 150000000,
                        IsRetained = true,
                        IsCaptain = true
                    });
                    context.TeamPurseTransactions.Add(new TeamPurseTransaction
                    {
                        TeamId = teams[0].Id,
                        AuctionId = auction.Id,
                        PlayerId = pMum.Id,
                        TransactionType = TransactionType.Retention,
                        Amount = 150000000,
                        BalanceBefore = 1000000000,
                        BalanceAfter = 850000000,
                        Description = $"Player Retention: {pMum.DisplayName} (15.00 Cr)"
                    });

                    // Update Chennai Team Squad & Purse
                    teams[2].CurrentPurse -= 150000000;
                    context.TeamSquads.Add(new TeamSquad
                    {
                        TeamId = teams[2].Id,
                        SeasonId = season.Id,
                        PlayerId = pChe.Id,
                        AuctionId = auction.Id,
                        BoughtPrice = 150000000,
                        IsRetained = true,
                        IsCaptain = true
                    });
                    context.TeamPurseTransactions.Add(new TeamPurseTransaction
                    {
                        TeamId = teams[2].Id,
                        AuctionId = auction.Id,
                        PlayerId = pChe.Id,
                        TransactionType = TransactionType.Retention,
                        Amount = 150000000,
                        BalanceBefore = 1000000000,
                        BalanceAfter = 850000000,
                        Description = $"Player Retention: {pChe.DisplayName} (15.00 Cr)"
                    });

                    // Update registration status for retained players
                    var regMum = registrations.FirstOrDefault(r => r.PlayerId == pMum.Id);
                    if (regMum != null) regMum.AuctionStatus = PlayerAuctionStatus.Sold;

                    var regChe = registrations.FirstOrDefault(r => r.PlayerId == pChe.Id);
                    if (regChe != null) regChe.AuctionStatus = PlayerAuctionStatus.Sold;
                }

                // 11. Seed System Settings
                var settings = new List<SystemSetting>
                {
                    new SystemSetting { SettingKey = "ApplicationName", SettingValue = "Cricket Premier League Auction Engine", Category = "General", Description = "Public portal and auction arena branding title" },
                    new SystemSetting { SettingKey = "CurrencySymbol", SettingValue = "₹", Category = "Financial", Description = "Currency symbol used across bids and purse ledgers" },
                    new SystemSetting { SettingKey = "DefaultBidTimer", SettingValue = "20", Category = "Auction", Description = "Countdown timer duration in seconds for each player bid round" },
                    new SystemSetting { SettingKey = "PrimaryBrandColor", SettingValue = "#0F172A", Category = "Branding", Description = "Primary background theme hex code" }
                };

                await context.SystemSettings.AddRangeAsync(settings);
                await context.SaveChangesAsync();
            }

            // 12. Self-healing check: Ensure all users have a valid BCrypt PasswordHash
            var existingUsers = await context.Users.Where(u => !u.IsDeleted).ToListAsync();
            var validDefaultHash = BCrypt.Net.BCrypt.HashPassword("Admin@123");
            bool usersUpdated = false;
            foreach (var u in existingUsers)
            {
                if (string.IsNullOrEmpty(u.PasswordHash) || !u.PasswordHash.StartsWith("$2") || u.PasswordHash.Length < 50)
                {
                    u.PasswordHash = validDefaultHash;
                    usersUpdated = true;
                }
            }
            if (usersUpdated)
            {
                await context.SaveChangesAsync();
            }
        }

        private class RawPlayerData
        {
            public string FirstName { get; set; } = string.Empty;
            public string LastName { get; set; } = string.Empty;
            public string DisplayName { get; set; } = string.Empty;
            public DateTime DateOfBirth { get; set; }
            public string Nationality { get; set; } = string.Empty;
            public string Country { get; set; } = string.Empty;
            public bool IsOverseas { get; set; }
            public PlayerType PlayerType { get; set; }
            public BattingStyle BattingStyle { get; set; }
            public BowlingStyle BowlingStyle { get; set; }
            public string? BowlingType { get; set; }
            public bool WicketKeeper { get; set; }
            public string ProfileImage { get; set; } = string.Empty;
            public string Biography { get; set; } = string.Empty;

            public int Matches { get; set; }
            public int Runs { get; set; }
            public int HighestScore { get; set; }
            public decimal BattingAverage { get; set; }
            public decimal StrikeRate { get; set; }
            public int Hundreds { get; set; }
            public int Fifties { get; set; }
            public int Wickets { get; set; }
            public string BestBowling { get; set; } = "0/0";
            public decimal BowlingAverage { get; set; }
            public decimal Economy { get; set; }
            public int Catches { get; set; }
            public int Stumpings { get; set; }
        }

        private static List<RawPlayerData> GenerateRawPlayersList()
        {
            var list = new List<RawPlayerData>
            {
                // 1-10: Marquee Superstars
                new RawPlayerData {
                    FirstName = "Virat", LastName = "Kohli", DisplayName = "Virat Kohli",
                    DateOfBirth = new DateTime(1988, 11, 5), Nationality = "Indian", Country = "India", IsOverseas = false,
                    PlayerType = PlayerType.Batsman, BattingStyle = BattingStyle.RightHand, BowlingStyle = BowlingStyle.RightArmMedium,
                    ProfileImage = "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&auto=format&fit=crop&q=80",
                    Biography = "Modern batting legend with unmatched chasing consistency and highest T20 run tally.",
                    Matches = 245, Runs = 7890, HighestScore = 113, BattingAverage = 38.65m, StrikeRate = 132.8m, Hundreds = 8, Fifties = 52, Catches = 110
                },
                new RawPlayerData {
                    FirstName = "Rohit", LastName = "Sharma", DisplayName = "Rohit Sharma",
                    DateOfBirth = new DateTime(1987, 4, 30), Nationality = "Indian", Country = "India", IsOverseas = false,
                    PlayerType = PlayerType.Batsman, BattingStyle = BattingStyle.RightHand, BowlingStyle = BowlingStyle.RightArmSpin,
                    ProfileImage = "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&auto=format&fit=crop&q=80",
                    Biography = "Record 5-time championship captain with unmatched power hitting inside the powerplay.",
                    Matches = 250, Runs = 6628, HighestScore = 109, BattingAverage = 30.12m, StrikeRate = 131.4m, Hundreds = 2, Fifties = 43, Catches = 101
                },
                new RawPlayerData {
                    FirstName = "Jasprit", LastName = "Bumrah", DisplayName = "Jasprit Bumrah",
                    DateOfBirth = new DateTime(1993, 12, 6), Nationality = "Indian", Country = "India", IsOverseas = false,
                    PlayerType = PlayerType.Bowler, BattingStyle = BattingStyle.RightHand, BowlingStyle = BowlingStyle.RightArmFast, BowlingType = "Express Pace & Lethal Yorker",
                    ProfileImage = "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=300&auto=format&fit=crop&q=80",
                    Biography = "The world's foremost death-overs yorker specialist and precision fast bowler.",
                    Matches = 133, Runs = 69, HighestScore = 16, BattingAverage = 9.85m, StrikeRate = 101.4m, Wickets = 165, BestBowling = "5/10", BowlingAverage = 21.3m, Economy = 7.30m, Catches = 22
                },
                new RawPlayerData {
                    FirstName = "Travis", LastName = "Head", DisplayName = "Travis Head",
                    DateOfBirth = new DateTime(1993, 12, 29), Nationality = "Australian", Country = "Australia", IsOverseas = true,
                    PlayerType = PlayerType.Batsman, BattingStyle = BattingStyle.LeftHand, BowlingStyle = BowlingStyle.RightArmSpin,
                    ProfileImage = "https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=300&auto=format&fit=crop&q=80",
                    Biography = "Fearless Australian opener known for blistering strike rates and match-winning World Cup knocks.",
                    Matches = 95, Runs = 2750, HighestScore = 102, BattingAverage = 34.50m, StrikeRate = 168.4m, Hundreds = 2, Fifties = 18, Catches = 35
                },
                new RawPlayerData {
                    FirstName = "Heinrich", LastName = "Klaasen", DisplayName = "Heinrich Klaasen",
                    DateOfBirth = new DateTime(1991, 7, 30), Nationality = "South African", Country = "South Africa", IsOverseas = true,
                    PlayerType = PlayerType.WicketKeeper, BattingStyle = BattingStyle.RightHand, WicketKeeper = true,
                    ProfileImage = "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=300&auto=format&fit=crop&q=80",
                    Biography = "Devastating middle-overs spin destroyer and athletic wicket-keeper batsman.",
                    Matches = 88, Runs = 2450, HighestScore = 104, BattingAverage = 37.80m, StrikeRate = 171.2m, Hundreds = 2, Fifties = 16, Catches = 62, Stumpings = 14
                },
                new RawPlayerData {
                    FirstName = "Rashid", LastName = "Khan", DisplayName = "Rashid Khan",
                    DateOfBirth = new DateTime(1998, 9, 20), Nationality = "Afghan", Country = "Afghanistan", IsOverseas = true,
                    PlayerType = PlayerType.AllRounder, BattingStyle = BattingStyle.RightHand, BowlingStyle = BowlingStyle.RightArmSpin, BowlingType = "Leg Break Googly",
                    ProfileImage = "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=300&auto=format&fit=crop&q=80",
                    Biography = "Globetrotting T20 maestro with unpickable googlies and explosive lower-order snake-shot hitting.",
                    Matches = 125, Runs = 645, HighestScore = 79, BattingAverage = 21.50m, StrikeRate = 166.5m, Wickets = 149, BestBowling = "4/24", BowlingAverage = 20.8m, Economy = 6.67m, Catches = 45
                },
                new RawPlayerData {
                    FirstName = "Mitchell", LastName = "Starc", DisplayName = "Mitchell Starc",
                    DateOfBirth = new DateTime(1990, 1, 30), Nationality = "Australian", Country = "Australia", IsOverseas = true,
                    PlayerType = PlayerType.Bowler, BattingStyle = BattingStyle.LeftHand, BowlingStyle = BowlingStyle.LeftArmFast, BowlingType = "Inswinging Yorker",
                    ProfileImage = "https://images.unsplash.com/photo-1501196354995-cbb51c65aaea?w=300&auto=format&fit=crop&q=80",
                    Biography = "Left-arm pace spearhead famous for fiery tournament opening spells and unplayable yorkers.",
                    Matches = 98, Runs = 180, HighestScore = 28, BattingAverage = 12.00m, StrikeRate = 115.0m, Wickets = 112, BestBowling = "4/15", BowlingAverage = 22.4m, Economy = 8.10m, Catches = 28
                },
                new RawPlayerData {
                    FirstName = "Suryakumar", LastName = "Yadav", DisplayName = "Suryakumar Yadav",
                    DateOfBirth = new DateTime(1990, 9, 14), Nationality = "Indian", Country = "India", IsOverseas = false,
                    PlayerType = PlayerType.Batsman, BattingStyle = BattingStyle.RightHand, BowlingStyle = BowlingStyle.RightArmSpin,
                    ProfileImage = "https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=300&auto=format&fit=crop&q=80",
                    Biography = "The undisputed 360-degree batting maestro who innovates boundary angles across all areas.",
                    Matches = 150, Runs = 3594, HighestScore = 103, BattingAverage = 32.10m, StrikeRate = 145.3m, Hundreds = 2, Fifties = 24, Catches = 68
                },
                new RawPlayerData {
                    FirstName = "Hardik", LastName = "Pandya", DisplayName = "Hardik Pandya",
                    DateOfBirth = new DateTime(1993, 10, 11), Nationality = "Indian", Country = "India", IsOverseas = false,
                    PlayerType = PlayerType.AllRounder, BattingStyle = BattingStyle.RightHand, BowlingStyle = BowlingStyle.RightArmMedium, BowlingType = "Heavy Ball Bouncer",
                    ProfileImage = "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=300&auto=format&fit=crop&q=80",
                    Biography = "Championship-winning captain, genuine seam-bowling all-rounder and clutch death-overs finisher.",
                    Matches = 137, Runs = 2525, HighestScore = 91, BattingAverage = 28.80m, StrikeRate = 145.9m, Fifties = 10, Wickets = 64, BestBowling = "3/17", BowlingAverage = 30.2m, Economy = 8.85m, Catches = 71
                },
                new RawPlayerData {
                    FirstName = "Pat", LastName = "Cummins", DisplayName = "Pat Cummins",
                    DateOfBirth = new DateTime(1993, 5, 8), Nationality = "Australian", Country = "Australia", IsOverseas = true,
                    PlayerType = PlayerType.AllRounder, BattingStyle = BattingStyle.RightHand, BowlingStyle = BowlingStyle.RightArmFast, BowlingType = "Hard Length Pace",
                    ProfileImage = "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=300&auto=format&fit=crop&q=80",
                    Biography = "Inspirational World Cup winning leader, fiery fast bowler and lightning-fast lower-order batsman.",
                    Matches = 110, Runs = 580, HighestScore = 56, BattingAverage = 19.30m, StrikeRate = 152.0m, Fifties = 3, Wickets = 108, BestBowling = "4/34", BowlingAverage = 24.1m, Economy = 8.35m, Catches = 39
                }
            };

            // Generate remaining 90 realistic international & domestic players
            var firstNames = new[] { "Rishabh", "Shubman", "Rinku", "Arshdeep", "Kuldeep", "Yuzvendra", "Trent", "Kagiso", "Nicholas", "Glenn", "David", "Sam", "Jos", "Liam", "Moeen", "Lockie", "Anrich", "Matheesha", "Phil", "Tim", "Marcus", "Cameron", "Marnus", "Wanindu", "Maheesh", "Rahmanullah", "Fazalhaq", "Gerald", "Marco", "Tristan", "Harry", "Will", "Rachin", "Daryl", "Glenn", "Mitchell", "Adam", "Kane", "Devon", "Ish", "Akshar", "Washington", "Ravi", "Tilak", "Yashasvi", "Shivam", "Jitesh", "Dhruv", "Prasidh", "Avesh", "Mukesh", "Harshit", "Mayank", "Sai", "Shahrukh", "Abhishek", "Nitish", "Riyan", "Vaibhav", "Sameer", "Suyash", "Nehal", "Ayush", "Abdul", "Mohsin", "Chetan", "Tushar", "Khaleel", "Deepak", "Shardul", "Rahul", "Sanju", "Dinesh", "Wriddhiman", "Krunal", "Jaydev", "Sandeep", "Piyush", "Amit", "Karn", "Varun", "Venkatesh", "Manish", "Manoj", "Ajinkya", "Prithvi", "Karun", "Shikhar", "Robin", "Ambati" };
            var lastNames = new[] { "Pant", "Gill", "Singh", "Yadav", "Chahal", "Boult", "Rabada", "Pooran", "Maxwell", "Miller", "Curran", "Buttler", "Livingstone", "Ali", "Ferguson", "Nortje", "Pathirana", "Salt", "David", "Stoinis", "Green", "Labuschagne", "Hasaranga", "Theekshana", "Gurbaz", "Farooqi", "Coetzee", "Jansen", "Stubbs", "Brook", "Jacks", "Ravindra", "Mitchell", "Phillips", "Santner", "Zampa", "Williamson", "Conway", "Sodhi", "Patel", "Sundar", "Bishnoi", "Varma", "Jaiswal", "Dube", "Sharma", "Jurel", "Krishna", "Khan", "Kumar", "Rana", "Yadav", "Sudarshan", "Samad", "Reddy", "Parag", "Arora", "Rizvi", "Wadhera", "Badoni", "Tiwary", "Sakariya", "Deshpande", "Ahmed", "Chahar", "Thakur", "Tripathi", "Samson", "Karthik", "Saha", "Pandya", "Unadkat", "Mishra", "Chakravarthy", "Iyer", "Pandey", "Tiwary", "Rahane", "Shaw", "Nair", "Dhawan", "Uthappa", "Rayudu" };
            var countries = new[] { "India", "Australia", "England", "South Africa", "New Zealand", "West Indies", "Afghanistan", "Sri Lanka" };
            var roles = new[] { PlayerType.Batsman, PlayerType.Bowler, PlayerType.AllRounder, PlayerType.WicketKeeper };

            var random = new Random(42);

            for (int i = 0; i < 90; i++)
            {
                var fName = firstNames[i % firstNames.Length];
                var lName = lastNames[(i + 3) % lastNames.Length];
                var country = (i % 3 == 0 || i % 3 == 1) ? "India" : countries[i % countries.Length];
                var isOverseas = country != "India";
                var role = roles[i % roles.Length];
                var batStyle = (i % 4 == 0) ? BattingStyle.LeftHand : BattingStyle.RightHand;
                var bowlStyle = role == PlayerType.Bowler || role == PlayerType.AllRounder
                    ? (BowlingStyle)((i % 6) + 1)
                    : BowlingStyle.None;

                var matches = random.Next(15, 180);
                var runs = (role == PlayerType.Batsman || role == PlayerType.WicketKeeper || role == PlayerType.AllRounder) ? random.Next(300, 4500) : random.Next(20, 300);
                var wickets = (role == PlayerType.Bowler || role == PlayerType.AllRounder) ? random.Next(15, 160) : 0;
                var avg = (role == PlayerType.Batsman || role == PlayerType.WicketKeeper) ? (decimal)random.Next(2500, 4200) / 100 : (decimal)random.Next(1400, 2800) / 100;
                var sr = (decimal)random.Next(12000, 17500) / 100;

                list.Add(new RawPlayerData
                {
                    FirstName = fName,
                    LastName = lName,
                    DisplayName = $"{fName} {lName}",
                    DateOfBirth = new DateTime(random.Next(1992, 2004), random.Next(1, 13), random.Next(1, 28)),
                    Nationality = country == "India" ? "Indian" : country + "n",
                    Country = country,
                    IsOverseas = isOverseas,
                    PlayerType = role,
                    BattingStyle = batStyle,
                    BowlingStyle = bowlStyle,
                    BowlingType = bowlStyle == BowlingStyle.None ? null : bowlStyle.ToString(),
                    WicketKeeper = role == PlayerType.WicketKeeper,
                    ProfileImage = $"https://images.unsplash.com/photo-{1500000000000 + random.Next(10000000, 99999999)}?w=300&auto=format&fit=crop&q=80",
                    Biography = $"{country} professional {role} playing high-intensity franchise and domestic league cricket.",
                    Matches = matches,
                    Runs = runs,
                    HighestScore = (role == PlayerType.Batsman || role == PlayerType.WicketKeeper) ? random.Next(65, 125) : random.Next(15, 55),
                    BattingAverage = avg,
                    StrikeRate = sr,
                    Hundreds = runs > 2500 ? random.Next(1, 4) : 0,
                    Fifties = random.Next(1, 25),
                    Wickets = wickets,
                    BestBowling = wickets > 0 ? $"{random.Next(3, 6)}/{random.Next(12, 38)}" : "0/0",
                    BowlingAverage = wickets > 0 ? (decimal)random.Next(1800, 3200) / 100 : 0,
                    Economy = wickets > 0 ? (decimal)random.Next(680, 920) / 100 : 0,
                    Catches = random.Next(5, 75),
                    Stumpings = role == PlayerType.WicketKeeper ? random.Next(3, 18) : 0
                });
            }

            return list;
        }
    }
}
