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
                        var playersCol = db.GetCollection<MongoDB.Bson.BsonDocument>("Auction_Players");
                        var filter = MongoDB.Driver.Builders<MongoDB.Bson.BsonDocument>.Filter.Exists("IsRetired", false);
                        var update = MongoDB.Driver.Builders<MongoDB.Bson.BsonDocument>.Update.Set("IsRetired", false);
                        await playersCol.UpdateManyAsync(filter, update);

                        var filterNat = MongoDB.Driver.Builders<MongoDB.Bson.BsonDocument>.Filter.Exists("Nationality", false);
                        var updateNat = MongoDB.Driver.Builders<MongoDB.Bson.BsonDocument>.Update.Set("Nationality", "Indian");
                        await playersCol.UpdateManyAsync(filterNat, updateNat);
                    }
                }
                catch (Exception mEx)
                {
                    logger.LogWarning(mEx, "Could not run MongoDB auto-backfill for Auction_Players");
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

                // 5. Ensure Realistic Career Stats and Hero Scores for Cricket Heroes Directory
                await SeedPlayerStatsAndHeroScoresAsync(context, logger);

                logger.LogInformation("Database initialization completed safely without deleting any user teams, tournaments, or players.");
            }
            catch (Exception ex)
            {
                logger.LogError(ex, "An error occurred while initializing the database.");
            }
        }

        private static async Task SeedPlayerStatsAndHeroScoresAsync(CricketHeroesDbContext context, ILogger logger)
        {
            try
            {
                var allPlayers = await context.Players.ToListAsync();
                if (!allPlayers.Any()) return;

                var playerIds = allPlayers.Select(p => p.Id).ToList();
                var allCareerStats = await context.PlayerCareerStats.Where(cs => playerIds.Contains(cs.PlayerId)).ToListAsync();
                var allHeroScores = await context.HeroScores.Where(h => playerIds.Contains(h.PlayerId)).ToListAsync();

                var statsMap = allCareerStats.GroupBy(cs => cs.PlayerId).ToDictionary(g => g.Key, g => g.ToList());
                var heroMap = allHeroScores.ToDictionary(h => h.PlayerId);

                logger.LogInformation("Calculating player stats and Hero Scores strictly from platform match data for {Count} players...", allPlayers.Count);

                var battingPerfs = await context.BattingPerformances.ToListAsync();
                var bowlingPerfs = await context.BowlingPerformances.ToListAsync();

                var battingMap = battingPerfs.GroupBy(bp => bp.PlayerId).ToDictionary(g => g.Key, g => g.ToList());
                var bowlingMap = bowlingPerfs.GroupBy(bp => bp.PlayerId).ToDictionary(g => g.Key, g => g.ToList());

                foreach (var player in allPlayers)
                {
                    battingMap.TryGetValue(player.Id, out var pBatting);
                    bowlingMap.TryGetValue(player.Id, out var pBowling);

                    // Strictly platform match performance calculations
                    int totalRuns = pBatting?.Sum(b => b.Runs) ?? 0;
                    int totalWickets = pBowling?.Sum(b => b.Wickets) ?? 0;
                    int totalHundreds = pBatting?.Count(b => b.Runs >= 100) ?? 0;
                    int totalFifties = pBatting?.Count(b => b.Runs >= 50 && b.Runs < 100) ?? 0;
                    int totalMatches = (pBatting?.Select(b => b.InningsId).Concat(pBowling?.Select(b => b.InningsId) ?? Enumerable.Empty<int>()) ?? Enumerable.Empty<int>()).Distinct().Count();

                    int ballsFaced = pBatting?.Sum(b => b.BallsFaced) ?? 0;
                    int outs = pBatting?.Count(b => !b.IsNotOut) ?? 0;
                    decimal batAvg = outs > 0 ? Math.Round((decimal)totalRuns / outs, 2) : (totalRuns > 0 ? (decimal)totalRuns : 0m);
                    decimal strikeRate = ballsFaced > 0 ? Math.Round(((decimal)totalRuns / ballsFaced) * 100m, 2) : 0m;

                    decimal overs = pBowling?.Sum(b => b.Overs) ?? 0m;
                    int runsConceded = pBowling?.Sum(b => b.RunsConceded) ?? 0;
                    decimal econ = overs > 0 ? Math.Round((decimal)runsConceded / overs, 2) : 0m;
                    decimal bowlAvg = totalWickets > 0 ? Math.Round((decimal)runsConceded / totalWickets, 2) : 0m;

                    decimal heroScoreVal = totalMatches == 0
                        ? 50.0m
                        : Math.Min(99.0m, Math.Max(50.0m, 50.0m + (totalRuns / 20m) + (totalWickets * 1.5m) + (totalMatches * 0.5m)));
                    string perfLevel = totalMatches == 0
                        ? "Uncapped"
                        : (heroScoreVal >= 90m ? "Legend" : (heroScoreVal >= 80m ? "Elite" : "Emerging"));

                    // Populate or update PlayerCareerStats (Format "T20")
                    if (!statsMap.TryGetValue(player.Id, out var pStats) || !pStats.Any())
                    {
                        var t20Stat = new PlayerCareerStat
                        {
                            PlayerId = player.Id,
                            Format = "T20",
                            Matches = totalMatches,
                            Innings = pBatting?.Count ?? 0,
                            Runs = totalRuns,
                            HighestScore = pBatting?.Any() == true ? pBatting.Max(b => b.Runs) : 0,
                            BattingAverage = batAvg,
                            BattingStrikeRate = strikeRate,
                            Hundreds = totalHundreds,
                            Fifties = totalFifties,
                            Wickets = totalWickets,
                            EconomyRate = econ,
                            BowlingAverage = bowlAvg,
                            FourWickets = pBowling?.Count(b => b.Wickets == 4) ?? 0,
                            FiveWickets = pBowling?.Count(b => b.Wickets >= 5) ?? 0
                        };
                        await context.PlayerCareerStats.AddAsync(t20Stat);
                    }
                    else
                    {
                        foreach (var primaryStat in pStats)
                        {
                            primaryStat.Matches = totalMatches;
                            primaryStat.Innings = pBatting?.Count ?? 0;
                            primaryStat.Runs = totalRuns;
                            primaryStat.HighestScore = pBatting?.Any() == true ? pBatting.Max(b => b.Runs) : 0;
                            primaryStat.BattingAverage = batAvg;
                            primaryStat.BattingStrikeRate = strikeRate;
                            primaryStat.Hundreds = totalHundreds;
                            primaryStat.Fifties = totalFifties;
                            primaryStat.Wickets = totalWickets;
                            primaryStat.EconomyRate = econ;
                            primaryStat.BowlingAverage = bowlAvg;
                            primaryStat.FourWickets = pBowling?.Count(b => b.Wickets == 4) ?? 0;
                            primaryStat.FiveWickets = pBowling?.Count(b => b.Wickets >= 5) ?? 0;
                            context.PlayerCareerStats.Update(primaryStat);
                        }
                    }

                    // Populate or update HeroScore
                    if (!heroMap.TryGetValue(player.Id, out var heroDoc))
                    {
                        var newScore = new HeroScore
                        {
                            PlayerId = player.Id,
                            TotalScore = heroScoreVal,
                            PerformanceScore = heroScoreVal,
                            ConsistencyScore = heroScoreVal,
                            RecentFormScore = heroScoreVal,
                            MatchImpactScore = heroScoreVal,
                            AwardsScore = 75.0m,
                            BigMatchImpactScore = heroScoreVal,
                            PerformanceLevel = perfLevel,
                            RecentForm = totalMatches > 0 ? "Active" : "Uncapped",
                            CareerImpact = totalMatches > 0 ? "Tournament Player" : "Uncapped",
                            LastCalculatedAt = DateTime.UtcNow
                        };
                        await context.HeroScores.AddAsync(newScore);
                    }
                    else
                    {
                        heroDoc.TotalScore = heroScoreVal;
                        heroDoc.PerformanceScore = heroScoreVal;
                        heroDoc.ConsistencyScore = heroScoreVal;
                        heroDoc.RecentFormScore = heroScoreVal;
                        heroDoc.MatchImpactScore = heroScoreVal;
                        heroDoc.PerformanceLevel = perfLevel;
                        heroDoc.RecentForm = totalMatches > 0 ? "Active" : "Uncapped";
                        heroDoc.CareerImpact = totalMatches > 0 ? "Tournament Player" : "Uncapped";
                        heroDoc.LastCalculatedAt = DateTime.UtcNow;
                        context.HeroScores.Update(heroDoc);
                    }
                }

                await context.SaveChangesAsync();
                logger.LogInformation("Successfully backfilled career stats and Hero Scores for all cricket players!");
            }
            catch (Exception ex)
            {
                logger.LogError(ex, "Failed to backfill player career stats in DbInitializer");
            }
        }
    }
}

