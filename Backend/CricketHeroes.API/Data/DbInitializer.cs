using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using CricketHeroes.Domain.Entities;
using CricketHeroes.Infrastructure.Data;

namespace CricketHeroes.API.Data
{
    public static class DbInitializer
    {
        public static async Task InitializeAsync(IServiceProvider serviceProvider)
        {
            using var scope = serviceProvider.CreateScope();
            var context = scope.ServiceProvider.GetRequiredService<CricketHeroesDbContext>();
            var logger = scope.ServiceProvider.GetRequiredService<ILogger<CricketHeroesDbContext>>();

            try
            {
                // Auto-backfill IsRetired on any existing player documents in MongoDB to prevent missing property errors
                try
                {
                    var mongoClient = scope.ServiceProvider.GetService<MongoDB.Driver.IMongoClient>();
                    if (mongoClient != null)
                    {
                        var db = mongoClient.GetDatabase("CricketEcosystemDb");
                        var playersCol = db.GetCollection<MongoDB.Bson.BsonDocument>("Heroes_Players");
                        var filter = MongoDB.Driver.Builders<MongoDB.Bson.BsonDocument>.Filter.Exists("IsRetired", false);
                        var update = MongoDB.Driver.Builders<MongoDB.Bson.BsonDocument>.Update.Set("IsRetired", false);
                        await playersCol.UpdateManyAsync(filter, update);

                        var filterNat = MongoDB.Driver.Builders<MongoDB.Bson.BsonDocument>.Filter.Exists("Nationality", false);
                        var updateNat = MongoDB.Driver.Builders<MongoDB.Bson.BsonDocument>.Update.Set("Nationality", "Indian");
                        await playersCol.UpdateManyAsync(filterNat, updateNat);
                    }
                }
                catch (Exception mEx)
                
                

                
                    logger.LogWarning(mEx, "Could not run MongoDB auto-backfill for Heroes_Players");
                }

                await context.Database.EnsureCreatedAsync();

                // 1. App Settings
                if (!await context.AppSettings.AnyAsync())
                {
                    var settings = new List<AppSetting>
                    {
                        new AppSetting { SettingKey = "AppName", SettingValue = "CRICKET HEROES", GroupName = "General", Description = "Web application title" },
                        new AppSetting { SettingKey = "Tagline", SettingValue = "Discover. Compare. Celebrate Cricket Heroes.", GroupName = "General" },
                        new AppSetting { SettingKey = "PrimaryColor", SettingValue = "#10b981", GroupName = "Theme" },
                        new AppSetting { SettingKey = "SecondaryColor", SettingValue = "#064e3b", GroupName = "Theme" },
                        new AppSetting { SettingKey = "HeroScoreVersion", SettingValue = "2.0", GroupName = "Engine" },
                        new AppSetting { SettingKey = "DefaultPageSize", SettingValue = "20", GroupName = "Pagination" }
                    };
                    await context.AppSettings.AddRangeAsync(settings);
                    await context.SaveChangesAsync();
                }

                // 2. Hero Score Configuration
                if (!await context.HeroScoreConfigs.AnyAsync())
                {
                    var heroConfig = new HeroScoreConfig
                    {
                        ConfigName = "Standard ICC Performance Weights",
                        PerformanceWeight = 30.0m,
                        ConsistencyWeight = 20.0m,
                        RecentFormWeight = 20.0m,
                        MatchImpactWeight = 15.0m,
                        AwardsWeight = 10.0m,
                        BigMatchWeight = 5.0m,
                        IsActive = true
                    };
                    await context.HeroScoreConfigs.AddAsync(heroConfig);
                    await context.SaveChangesAsync();
                }

                // 3. SuperAdmin, Manager and Fan Users
                if (!await context.Users.AnyAsync())
                {
                    var adminUser = new User
                    {
                        Name = "Master Cricket Admin",
                        Email = "admin@cricketheroes.com",
                        Phone = "+91 9876543210",
                        PasswordHash = BCrypt.Net.BCrypt.HashPassword("Admin@123"),
                        Role = "SuperAdmin",
                        ProfileImage = "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400",
                        IsActive = true
                    };
                    var managerUser = new User
                    {
                        Name = "Official Match Scorer",
                        Email = "manager@cricketheroes.com",
                        Phone = "+91 9876543211",
                        PasswordHash = BCrypt.Net.BCrypt.HashPassword("Manager@123"),
                        Role = "ContentManager",
                        ProfileImage = "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400",
                        IsActive = true
                    };
                    var normalUser = new User
                    {
                        Name = "Cricket Fan",
                        Email = "user@cricketheroes.com",
                        Phone = "+91 9876500000",
                        PasswordHash = BCrypt.Net.BCrypt.HashPassword("User@123"),
                        Role = "User",
                        ProfileImage = "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400",
                        IsActive = true
                    };
                    await context.Users.AddRangeAsync(adminUser, managerUser, normalUser);
                    await context.SaveChangesAsync();
                }

                // 4. Countries (for national flags, nationalities)
                var countriesList = new List<Country>
                {
                    new Country { CountryName = "India", ShortCode = "IND", FlagImage = "https://flagcdn.com/w80/in.png" },
                    new Country { CountryName = "Australia", ShortCode = "AUS", FlagImage = "https://flagcdn.com/w80/au.png" },
                    new Country { CountryName = "England", ShortCode = "ENG", FlagImage = "https://flagcdn.com/w80/gb-eng.png" },
                    new Country { CountryName = "South Africa", ShortCode = "SA", FlagImage = "https://flagcdn.com/w80/za.png" },
                    new Country { CountryName = "Pakistan", ShortCode = "PAK", FlagImage = "https://flagcdn.com/w80/pk.png" },
                    new Country { CountryName = "New Zealand", ShortCode = "NZ", FlagImage = "https://flagcdn.com/w80/nz.png" },
                    new Country { CountryName = "Afghanistan", ShortCode = "AFG", FlagImage = "https://flagcdn.com/w80/af.png" },
                    new Country { CountryName = "West Indies", ShortCode = "WI", FlagImage = "https://flagcdn.com/w80/jm.png" },
                    new Country { CountryName = "Sri Lanka", ShortCode = "SL", FlagImage = "https://flagcdn.com/w80/lk.png" },
                    new Country { CountryName = "Bangladesh", ShortCode = "BAN", FlagImage = "https://flagcdn.com/w80/bd.png" }
                };

                foreach (var c in countriesList)
                {
                    if (!await context.Countries.AnyAsync(x => x.ShortCode == c.ShortCode))
                    {
                        await context.Countries.AddAsync(c);
                    }
                }
                await context.SaveChangesAsync();

                // 5. Cleanup Static/Dummy Seeded Teams
                var staticTeamShortNames = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
                {
                    "IND", "AUS", "ENG", "SA", "NZ", "CSK", "MI", "RCB", "KKR", "SRH", "GT", "RR", "DC", "LSG", "PBKS"
                };

                var staticTeams = await context.Teams
                    .Where(t => staticTeamShortNames.Contains(t.ShortName) || t.TeamType == "International")
                    .ToListAsync();

                if (staticTeams.Any())
                {
                    var staticTeamIds = staticTeams.Select(t => t.Id).ToList();

                    var ptToDelete = await context.PlayerTeams
                        .Where(pt => staticTeamIds.Contains(pt.TeamId))
                        .ToListAsync();
                    context.PlayerTeams.RemoveRange(ptToDelete);

                    var ttToDelete = await context.TournamentTeams
                        .Where(tt => staticTeamIds.Contains(tt.TeamId))
                        .ToListAsync();
                    context.TournamentTeams.RemoveRange(ttToDelete);

                    context.Teams.RemoveRange(staticTeams);
                    await context.SaveChangesAsync();
                    logger.LogInformation($"Removed {staticTeams.Count} static seeded teams.");
                }

                // 6. Cleanup Static/Dummy Seeded Tournaments
                var staticTournamentShortNames = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
                {
                    "T20 WC 2026", "IPL 2026"
                };

                var staticTournaments = await context.Tournaments
                    .Where(t => staticTournamentShortNames.Contains(t.ShortName) || t.TournamentType == "International")
                    .ToListAsync();

                if (staticTournaments.Any())
                {
                    var staticTournIds = staticTournaments.Select(t => t.Id).ToList();

                    var ttToDelete = await context.TournamentTeams
                        .Where(tt => staticTournIds.Contains(tt.TournamentId))
                        .ToListAsync();
                    context.TournamentTeams.RemoveRange(ttToDelete);

                    context.Tournaments.RemoveRange(staticTournaments);
                    await context.SaveChangesAsync();
                    logger.LogInformation($"Removed {staticTournaments.Count} static seeded tournaments.");
                }

                // 7. Cleanup Static 30 Superstar Players
                var staticPlayerNames = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
                {
                    "Virat Kohli", "Rohit Sharma", "Jasprit Bumrah", "MS Dhoni", "Pat Cummins", "Hardik Pandya",
                    "Suryakumar Yadav", "Shubman Gill", "Rishabh Pant", "Ravindra Jadeja", "Mohammed Shami",
                    "KL Rahul", "Kuldeep Yadav", "Yashasvi Jaiswal", "Axar Patel", "Travis Head", "Mitchell Starc",
                    "Glenn Maxwell", "David Warner", "Steve Smith", "Jos Buttler", "Ben Stokes", "Jofra Archer",
                    "Joe Root", "Harry Brook", "Kagiso Rabada", "Heinrich Klaasen", "Quinton de Kock",
                    "Kane Williamson", "Trent Boult", "Mahendra Singh Dhoni"
                };

                var staticPlayers = await context.Players
                    .Where(p => staticPlayerNames.Contains(p.FullName) || staticPlayerNames.Contains(p.DisplayName))
                    .ToListAsync();

                if (staticPlayers.Any())
                {
                    var staticPlayerIds = staticPlayers.Select(p => p.Id).ToList();

                    var statsToDelete = await context.PlayerCareerStats
                        .Where(s => staticPlayerIds.Contains(s.PlayerId))
                        .ToListAsync();
                    context.PlayerCareerStats.RemoveRange(statsToDelete);

                    var scoresToDelete = await context.HeroScores
                        .Where(h => staticPlayerIds.Contains(h.PlayerId))
                        .ToListAsync();
                    context.HeroScores.RemoveRange(scoresToDelete);

                    var ptToDelete = await context.PlayerTeams
                        .Where(pt => staticPlayerIds.Contains(pt.PlayerId))
                        .ToListAsync();
                    context.PlayerTeams.RemoveRange(ptToDelete);

                    var favsToDelete = await context.FavoritePlayers
                        .Where(f => staticPlayerIds.Contains(f.PlayerId))
                        .ToListAsync();
                    context.FavoritePlayers.RemoveRange(favsToDelete);

                    var followsToDelete = await context.FollowedPlayers
                        .Where(f => staticPlayerIds.Contains(f.PlayerId))
                        .ToListAsync();
                    context.FollowedPlayers.RemoveRange(followsToDelete);

                    var rankingsToDelete = await context.PlayerRankings
                        .Where(r => staticPlayerIds.Contains(r.PlayerId))
                        .ToListAsync();
                    context.PlayerRankings.RemoveRange(rankingsToDelete);

                    var achToDelete = await context.PlayerAchievements
                        .Where(a => staticPlayerIds.Contains(a.PlayerId))
                        .ToListAsync();
                    context.PlayerAchievements.RemoveRange(achToDelete);

                    context.Players.RemoveRange(staticPlayers);
                    await context.SaveChangesAsync();
                    logger.LogInformation($"Removed {staticPlayers.Count} static seeded players.");
                }

                logger.LogInformation("Database initialization and cleanup completed.");
            }
            catch (Exception ex)
            {
                logger.LogError(ex, "An error occurred while initializing/cleaning the database.");
            }
        }
    }
}
