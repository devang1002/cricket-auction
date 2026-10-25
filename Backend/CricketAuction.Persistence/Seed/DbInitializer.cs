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

            // 1. Ensure Roles & Permissions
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

            // 1.1 Ensure CricHeroes Module Permissions exist (Idempotent Seed)
            var existingCodes = (await context.Permissions.Select(p => p.Code).ToListAsync()).ToHashSet();
            var cricHeroesPerms = new List<Permission>
            {
                new Permission { Name = "View CricHeroes Matches", Code = "cricheroes.matches.view", Module = "CricHeroes", Description = "View live matches, scorecards, ball-by-ball updates and commentary" },
                new Permission { Name = "Score Live Matches", Code = "cricheroes.matches.score", Module = "CricHeroes", Description = "Ball-by-ball match scoring, wickets, boundaries and match control" },
                new Permission { Name = "Manage Tournaments", Code = "cricheroes.tournaments.manage", Module = "CricHeroes", Description = "Create and organize cricket tournaments, schedules, and points tables" },
                new Permission { Name = "View HeroScore & Leaderboards", Code = "cricheroes.heroscore.view", Module = "CricHeroes", Description = "View player HeroScore ratings, leaderboards, and MVP stats" },
                new Permission { Name = "Manage HeroScore Settings", Code = "cricheroes.heroscore.manage", Module = "CricHeroes", Description = "Configure HeroScore algorithm weights and performance formulas" }
            };

            var newCricPerms = cricHeroesPerms.Where(p => !existingCodes.Contains(p.Code)).ToList();
            if (newCricPerms.Any())
            {
                await context.Permissions.AddRangeAsync(newCricPerms);
                await context.SaveChangesAsync();

                var superAdminRole = await context.Roles.FirstOrDefaultAsync(r => r.Name == "SuperAdmin");
                var adminRole = await context.Roles.FirstOrDefaultAsync(r => r.Name == "Admin");
                var auctioneerRole = await context.Roles.FirstOrDefaultAsync(r => r.Name == "Auctioneer");
                var tmRole = await context.Roles.FirstOrDefaultAsync(r => r.Name == "TeamManager");
                var viewerRole = await context.Roles.FirstOrDefaultAsync(r => r.Name == "Viewer");

                foreach (var perm in newCricPerms)
                {
                    // SuperAdmin gets all CricHeroes permissions
                    if (superAdminRole != null && !await context.RolePermissions.AnyAsync(rp => rp.RoleId == superAdminRole.Id && rp.PermissionId == perm.Id))
                    {
                        context.RolePermissions.Add(new RolePermission { RoleId = superAdminRole.Id, PermissionId = perm.Id });
                    }
                    // Admin gets all CricHeroes permissions
                    if (adminRole != null && !await context.RolePermissions.AnyAsync(rp => rp.RoleId == adminRole.Id && rp.PermissionId == perm.Id))
                    {
                        context.RolePermissions.Add(new RolePermission { RoleId = adminRole.Id, PermissionId = perm.Id });
                    }
                    // Auctioneer / Match Organizer gets match scoring, view, and tournament manage
                    if (auctioneerRole != null && (perm.Code.Contains(".matches.") || perm.Code.Contains(".tournaments.") || perm.Code.Contains(".view")) && !await context.RolePermissions.AnyAsync(rp => rp.RoleId == auctioneerRole.Id && rp.PermissionId == perm.Id))
                    {
                        context.RolePermissions.Add(new RolePermission { RoleId = auctioneerRole.Id, PermissionId = perm.Id });
                    }
                    // Franchise (TeamManager) gets view matches and view heroscore
                    if (tmRole != null && perm.Code.EndsWith(".view") && !await context.RolePermissions.AnyAsync(rp => rp.RoleId == tmRole.Id && rp.PermissionId == perm.Id))
                    {
                        context.RolePermissions.Add(new RolePermission { RoleId = tmRole.Id, PermissionId = perm.Id });
                    }
                    // Player (Viewer) gets view matches and view heroscore
                    if (viewerRole != null && perm.Code.EndsWith(".view") && !await context.RolePermissions.AnyAsync(rp => rp.RoleId == viewerRole.Id && rp.PermissionId == perm.Id))
                    {
                        context.RolePermissions.Add(new RolePermission { RoleId = viewerRole.Id, PermissionId = perm.Id });
                    }
                }
                await context.SaveChangesAsync();
            }

            // 2. Ensure Default System Users (if table empty)
            if (!await context.Users.AnyAsync())
            {
                var superAdminRole = await context.Roles.FirstOrDefaultAsync(r => r.Name == "SuperAdmin");
                var adminRole = await context.Roles.FirstOrDefaultAsync(r => r.Name == "Admin");
                var auctioneerRole = await context.Roles.FirstOrDefaultAsync(r => r.Name == "Auctioneer");
                var viewerRole = await context.Roles.FirstOrDefaultAsync(r => r.Name == "Viewer");

                var hashedDefaultPassword = BCrypt.Net.BCrypt.HashPassword("Admin@123");

                var systemUsers = new List<User>
                {
                    new User
                    {
                        Username = "superadmin",
                        Email = "superadmin@cricketauction.com",
                        PasswordHash = hashedDefaultPassword,
                        FullName = "Vikramaditya Singhania (Super Admin)",
                        RoleType = UserRoleType.SuperAdmin,
                        RoleId = superAdminRole?.Id ?? 1,
                        IsActive = true
                    },
                    new User
                    {
                        Username = "admin",
                        Email = "admin@cricketauction.com",
                        PasswordHash = hashedDefaultPassword,
                        FullName = "Rajeshwari Patel (League Admin)",
                        RoleType = UserRoleType.Admin,
                        RoleId = adminRole?.Id ?? 2,
                        IsActive = true
                    },
                    new User
                    {
                        Username = "auctioneer",
                        Email = "auctioneer@cricketauction.com",
                        PasswordHash = hashedDefaultPassword,
                        FullName = "Hugh Edmeades (Official Auctioneer)",
                        RoleType = UserRoleType.Auctioneer,
                        RoleId = auctioneerRole?.Id ?? 3,
                        IsActive = true
                    },
                    new User
                    {
                        Username = "viewer",
                        Email = "fan_viewer@cricketauction.com",
                        PasswordHash = hashedDefaultPassword,
                        FullName = "Cricket Fan (Live Viewer)",
                        RoleType = UserRoleType.Viewer,
                        RoleId = viewerRole?.Id ?? 5,
                        IsActive = true
                    }
                };

                await context.Users.AddRangeAsync(systemUsers);
                await context.SaveChangesAsync();
            }

            // 3. Ensure Player Categories (if table empty)
            if (!await context.PlayerCategories.AnyAsync())
            {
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
            }

            // 4. Ensure System Settings (if table empty)
            if (!await context.SystemSettings.AnyAsync())
            {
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

            // 5. Self-healing check: Ensure all users have a valid BCrypt PasswordHash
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
    }
}
