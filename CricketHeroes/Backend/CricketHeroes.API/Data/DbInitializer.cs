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

                // 4. Countries
                var countriesList = new List<Country>
                {
                    new Country { CountryName = "India", ShortCode = "IND", FlagImage = "https://flagcdn.com/w80/in.png" },
                    new Country { CountryName = "Australia", ShortCode = "AUS", FlagImage = "https://flagcdn.com/w80/au.png" },
                    new Country { CountryName = "England", ShortCode = "ENG", FlagImage = "https://flagcdn.com/w80/gb-eng.png" },
                    new Country { CountryName = "South Africa", ShortCode = "SA", FlagImage = "https://flagcdn.com/w80/za.png" },
                    new Country { CountryName = "Pakistan", ShortCode = "PAK", FlagImage = "https://flagcdn.com/w80/pk.png" },
                    new Country { CountryName = "New Zealand", ShortCode = "NZ", FlagImage = "https://flagcdn.com/w80/nz.png" },
                    new Country { CountryName = "Afghanistan", ShortCode = "AFG", FlagImage = "https://flagcdn.com/w80/af.png" },
                    new Country { CountryName = "West Indies", ShortCode = "WI", FlagImage = "https://flagcdn.com/w80/jm.png" }
                };

                foreach (var c in countriesList)
                {
                    if (!await context.Countries.AnyAsync(x => x.ShortCode == c.ShortCode))
                    {
                        await context.Countries.AddAsync(c);
                    }
                }
                await context.SaveChangesAsync();

                var dbCountries = await context.Countries.ToListAsync();
                var ind = dbCountries.FirstOrDefault(c => c.ShortCode == "IND") ?? dbCountries.First();
                var aus = dbCountries.FirstOrDefault(c => c.ShortCode == "AUS") ?? dbCountries.First();
                var eng = dbCountries.FirstOrDefault(c => c.ShortCode == "ENG") ?? dbCountries.First();
                var sa = dbCountries.FirstOrDefault(c => c.ShortCode == "SA") ?? dbCountries.First();
                var nz = dbCountries.FirstOrDefault(c => c.ShortCode == "NZ") ?? dbCountries.First();
                var afg = dbCountries.FirstOrDefault(c => c.ShortCode == "AFG") ?? dbCountries.First();
                var wi = dbCountries.FirstOrDefault(c => c.ShortCode == "WI") ?? dbCountries.First();

                // 5. Teams & Franchises
                var teamsList = new List<Team>
                {
                    new Team { TeamName = "India National Cricket Team", ShortName = "IND", CountryId = ind.Id, TeamType = "International", FoundedYear = 1932, Captain = "Rohit Sharma", Coach = "Gautam Gambhir", HomeGround = "Wankhede Stadium, Mumbai", TeamLogo = "https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=200" },
                    new Team { TeamName = "Australia National Cricket Team", ShortName = "AUS", CountryId = aus.Id, TeamType = "International", FoundedYear = 1877, Captain = "Pat Cummins", Coach = "Andrew McDonald", HomeGround = "Melbourne Cricket Ground", TeamLogo = "https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=200" },
                    new Team { TeamName = "England National Cricket Team", ShortName = "ENG", CountryId = eng.Id, TeamType = "International", FoundedYear = 1877, Captain = "Jos Buttler", Coach = "Brendon McCullum", HomeGround = "Lord's Cricket Ground, London", TeamLogo = "https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=200" },
                    new Team { TeamName = "South Africa National Cricket Team", ShortName = "SA", CountryId = sa.Id, TeamType = "International", FoundedYear = 1889, Captain = "Temba Bavuma", Coach = "Rob Walter", HomeGround = "Wanderers Stadium, Johannesburg", TeamLogo = "https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=200" },
                    new Team { TeamName = "New Zealand National Cricket Team", ShortName = "NZ", CountryId = nz.Id, TeamType = "International", FoundedYear = 1930, Captain = "Kane Williamson", Coach = "Gary Stead", HomeGround = "Eden Park, Auckland", TeamLogo = "https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=200" },
                    new Team { TeamName = "Chennai Super Kings", ShortName = "CSK", CountryId = ind.Id, TeamType = "Franchise", FoundedYear = 2008, Captain = "Ruturaj Gaikwad", Coach = "Stephen Fleming", HomeGround = "MA Chidambaram Stadium, Chennai", TeamLogo = "https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=200" },
                    new Team { TeamName = "Mumbai Indians", ShortName = "MI", CountryId = ind.Id, TeamType = "Franchise", FoundedYear = 2008, Captain = "Hardik Pandya", Coach = "Mahela Jayawardene", HomeGround = "Wankhede Stadium, Mumbai", TeamLogo = "https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=200" },
                    new Team { TeamName = "Royal Challengers Bengaluru", ShortName = "RCB", CountryId = ind.Id, TeamType = "Franchise", FoundedYear = 2008, Captain = "Faf du Plessis", Coach = "Andy Flower", HomeGround = "M. Chinnaswamy Stadium, Bengaluru", TeamLogo = "https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=200" },
                    new Team { TeamName = "Kolkata Knight Riders", ShortName = "KKR", CountryId = ind.Id, TeamType = "Franchise", FoundedYear = 2008, Captain = "Shreyas Iyer", Coach = "Chandrakant Pandit", HomeGround = "Eden Gardens, Kolkata", TeamLogo = "https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=200" },
                    new Team { TeamName = "Sunrisers Hyderabad", ShortName = "SRH", CountryId = ind.Id, TeamType = "Franchise", FoundedYear = 2013, Captain = "Pat Cummins", Coach = "Daniel Vettori", HomeGround = "Rajiv Gandhi Stadium, Hyderabad", TeamLogo = "https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=200" },
                    new Team { TeamName = "Gujarat Titans", ShortName = "GT", CountryId = ind.Id, TeamType = "Franchise", FoundedYear = 2022, Captain = "Shubman Gill", Coach = "Ashish Nehra", HomeGround = "Narendra Modi Stadium, Ahmedabad", TeamLogo = "https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=200" },
                    new Team { TeamName = "Rajasthan Royals", ShortName = "RR", CountryId = ind.Id, TeamType = "Franchise", FoundedYear = 2008, Captain = "Sanju Samson", Coach = "Rahul Dravid", HomeGround = "Sawai Mansingh Stadium, Jaipur", TeamLogo = "https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=200" },
                    new Team { TeamName = "Delhi Capitals", ShortName = "DC", CountryId = ind.Id, TeamType = "Franchise", FoundedYear = 2008, Captain = "Rishabh Pant", Coach = "Hemang Badani", HomeGround = "Arun Jaitley Stadium, Delhi", TeamLogo = "https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=200" },
                    new Team { TeamName = "Lucknow Super Giants", ShortName = "LSG", CountryId = ind.Id, TeamType = "Franchise", FoundedYear = 2022, Captain = "KL Rahul", Coach = "Justin Langer", HomeGround = "BRSABV Ekana Cricket Stadium, Lucknow", TeamLogo = "https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=200" },
                    new Team { TeamName = "Punjab Kings", ShortName = "PBKS", CountryId = ind.Id, TeamType = "Franchise", FoundedYear = 2008, Captain = "Sam Curran", Coach = "Ricky Ponting", HomeGround = "PCA Stadium, Mohali", TeamLogo = "https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=200" }
                };

                foreach (var t in teamsList)
                {
                    if (!await context.Teams.AnyAsync(x => x.ShortName == t.ShortName))
                    {
                        await context.Teams.AddAsync(t);
                    }
                }
                await context.SaveChangesAsync();

                // 6. Ensure Tournaments
                if (!await context.Tournaments.AnyAsync())
                {
                    var t20Wc = new Tournament
                    {
                        TournamentName = "ICC Men's T20 World Cup 2026",
                        ShortName = "T20 WC 2026",
                        TournamentType = "International",
                        Format = "T20",
                        CountryId = ind.Id,
                        StartDate = DateTime.UtcNow.AddDays(-10),
                        EndDate = DateTime.UtcNow.AddDays(20),
                        Season = "2026",
                        Description = "The premier global twenty20 cricket spectacle.",
                        Logo = "https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=300"
                    };
                    var ipl = new Tournament
                    {
                        TournamentName = "Indian Premier League 2026",
                        ShortName = "IPL 2026",
                        TournamentType = "Franchise",
                        Format = "T20",
                        CountryId = ind.Id,
                        StartDate = DateTime.UtcNow.AddDays(15),
                        EndDate = DateTime.UtcNow.AddDays(75),
                        Season = "2026",
                        Description = "The grandest cricket carnival on the planet.",
                        Logo = "https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=300"
                    };
                    await context.Tournaments.AddRangeAsync(t20Wc, ipl);
                    await context.SaveChangesAsync();
                }

                // 7. Seed 30 Complete Superstar Players
                await Ensure30SuperstarPlayersAsync(context, dbCountries, logger);

                logger.LogInformation("Database seeded successfully with 30 Cricket Heroes superstars.");
            }
            catch (Exception ex)
            {
                logger.LogError(ex, "An error occurred while seeding the database.");
            }
        }

        private static async Task Ensure30SuperstarPlayersAsync(CricketHeroesDbContext context, List<Country> countries, ILogger logger)
        {
            var ind = countries.FirstOrDefault(c => c.ShortCode == "IND")?.Id ?? 1;
            var aus = countries.FirstOrDefault(c => c.ShortCode == "AUS")?.Id ?? 2;
            var eng = countries.FirstOrDefault(c => c.ShortCode == "ENG")?.Id ?? 3;
            var sa = countries.FirstOrDefault(c => c.ShortCode == "SA")?.Id ?? 4;
            var nz = countries.FirstOrDefault(c => c.ShortCode == "NZ")?.Id ?? 5;
            var afg = countries.FirstOrDefault(c => c.ShortCode == "AFG")?.Id ?? ind;
            var wi = countries.FirstOrDefault(c => c.ShortCode == "WI")?.Id ?? ind;

            var teams = await context.Teams.ToListAsync();
            var tInd = teams.FirstOrDefault(t => t.ShortName == "IND")?.Id;
            var tAus = teams.FirstOrDefault(t => t.ShortName == "AUS")?.Id;
            var tEng = teams.FirstOrDefault(t => t.ShortName == "ENG")?.Id;
            var tSa = teams.FirstOrDefault(t => t.ShortName == "SA")?.Id;
            var tNz = teams.FirstOrDefault(t => t.ShortName == "NZ")?.Id;
            var tCsk = teams.FirstOrDefault(t => t.ShortName == "CSK")?.Id;
            var tMi = teams.FirstOrDefault(t => t.ShortName == "MI")?.Id;
            var tRcb = teams.FirstOrDefault(t => t.ShortName == "RCB")?.Id;
            var tKkr = teams.FirstOrDefault(t => t.ShortName == "KKR")?.Id;
            var tSrh = teams.FirstOrDefault(t => t.ShortName == "SRH")?.Id;
            var tGt = teams.FirstOrDefault(t => t.ShortName == "GT")?.Id;
            var tRr = teams.FirstOrDefault(t => t.ShortName == "RR")?.Id;
            var tDc = teams.FirstOrDefault(t => t.ShortName == "DC")?.Id;
            var tLsg = teams.FirstOrDefault(t => t.ShortName == "LSG")?.Id;
            var tPbks = teams.FirstOrDefault(t => t.ShortName == "PBKS")?.Id;

            var playerDefs = new List<(
                string fullName, string shortName, string displayName, int countryId, string nationality,
                string role, string batStyle, string bowlStyle, int jersey, decimal heroScore, string level, string form,
                int runs, int wkts, int matches, int hundreds, int fifties, string bio, string img, List<int?> teamIds
            )>
            {
                // 1. Virat Kohli
                ("Virat Kohli", "V Kohli", "Virat Kohli (King Kohli)", ind, "Indian", "Batsman", "Right Handed Bat", "Right-arm Medium", 18, 96.8m, "Legendary", "In Unstoppable Form", 27100, 4, 530, 80, 140, "Widely regarded as one of the greatest batsmen in cricket history with 80 international centuries.", "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=500", new List<int?> { tInd, tRcb }),
                
                // 2. Rohit Sharma
                ("Rohit Sharma", "R Sharma", "Rohit Sharma (Hitman)", ind, "Indian", "Batsman", "Right Handed Bat", "Right-arm Offbreak", 45, 94.2m, "Legendary", "In Unstoppable Form", 19200, 9, 485, 48, 105, "World record holder for highest ODI individual score (264) and most international sixes.", "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=500", new List<int?> { tInd, tMi }),
                
                // 3. Jasprit Bumrah
                ("Jasprit Bumrah", "J Bumrah", "Jasprit Bumrah (Boom Boom)", ind, "Indian", "Bowler", "Right Handed Bat", "Right-arm Fast", 93, 97.4m, "Legendary", "In Unstoppable Form", 450, 410, 195, 0, 0, "Premier all-format pace bowler recognized globally for unplayable yorkers and lethal reverse swing.", "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=500", new List<int?> { tInd, tMi }),
                
                // 4. MS Dhoni
                ("Mahendra Singh Dhoni", "MS Dhoni", "MS Dhoni (Captain Cool)", ind, "Indian", "Wicket Keeper", "Right Handed Bat", "Right-arm Medium", 7, 95.0m, "Legendary", "Steady", 17200, 1, 538, 16, 108, "Legendary finisher and captain who won T20 WC 2007, CWC 2011, and Champions Trophy 2013.", "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=500", new List<int?> { tInd, tCsk }),
                
                // 5. Pat Cummins
                ("Pat Cummins", "P Cummins", "Pat Cummins (The Silencer)", aus, "Australian", "Bowler", "Right Handed Bat", "Right-arm Fast", 30, 93.5m, "Legendary", "In Unstoppable Form", 2400, 490, 210, 0, 8, "World Cup and WTC winning Australian captain and leading fast bowler.", "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=500", new List<int?> { tAus, tSrh }),
                
                // 6. Hardik Pandya
                ("Hardik Pandya", "H Pandya", "Hardik Pandya (Kung Fu Pandya)", ind, "Indian", "All-Rounder", "Right Handed Bat", "Right-arm Fast Medium", 33, 89.6m, "Elite", "High Impact", 5800, 190, 220, 1, 28, "Explosive seam-bowling all-rounder, known for clutched T20 World Cup death bowling.", "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=500", new List<int?> { tInd, tMi }),
                
                // 7. Suryakumar Yadav
                ("Suryakumar Yadav", "SK Yadav", "Suryakumar Yadav (SKY / Mr. 360)", ind, "Indian", "Batsman", "Right Handed Bat", "Right-arm Medium", 63, 92.4m, "Elite", "In Unstoppable Form", 7100, 0, 180, 5, 42, "ICC #1 T20 batsman renowned for outrageous 360-degree boundary hitting all around the park.", "https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=500", new List<int?> { tInd, tMi }),
                
                // 8. Shubman Gill
                ("Shubman Gill", "S Gill", "Shubman Gill (The Prince)", ind, "Indian", "Batsman", "Right Handed Bat", "Right-arm Offbreak", 77, 88.5m, "Elite", "Steady", 5400, 0, 130, 11, 24, "Graceful opening batsman with an ODI double hundred and orange cap glory.", "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=500", new List<int?> { tInd, tGt }),
                
                // 9. Rishabh Pant
                ("Rishabh Pant", "R Pant", "Rishabh Pant (Spidey Pant)", ind, "Indian", "Wicket Keeper", "Left Handed Bat", "None", 17, 87.2m, "Elite", "High Impact", 4950, 0, 145, 6, 26, "Fearless wicketkeeper-batsman who spearheaded the historic Gabba Test conquest.", "https://images.unsplash.com/photo-1501196354995-cbb51c65aaea?w=500", new List<int?> { tInd, tDc }),
                
                // 10. Ravindra Jadeja
                ("Ravindra Jadeja", "R Jadeja", "Ravindra Jadeja (Sir Jadeja)", ind, "Indian", "All-Rounder", "Left Handed Bat", "Slow Left-arm Orthodox", 8, 91.8m, "Legendary", "High Impact", 6400, 580, 335, 4, 32, "Three-dimensional match winner with supreme fielding athleticism and world-class spin.", "https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=500", new List<int?> { tInd, tCsk }),
                
                // 11. KL Rahul
                ("K L Rahul", "KL Rahul", "KL Rahul (Classy KL)", ind, "Indian", "Wicket Keeper", "Right Handed Bat", "Right-arm Medium", 1, 86.4m, "Elite", "Steady", 8600, 0, 215, 17, 54, "Versatile top-order wicketkeeper-batter with impeccable technique and classical strokes.", "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=500", new List<int?> { tInd, tLsg }),
                
                // 12. Mohammed Shami
                ("Mohammed Shami", "M Shami", "Mohammed Shami (Lalaji / Seam King)", ind, "Indian", "Bowler", "Right Handed Bat", "Right-arm Fast", 11, 90.8m, "Elite", "High Impact", 820, 460, 190, 0, 2, "Seam presentation master and ICC World Cup leading wicket-taker (24 wickets in 7 matches).", "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=500", new List<int?> { tInd, tGt }),
                
                // 13. Kuldeep Yadav
                ("Kuldeep Yadav", "K Yadav", "Kuldeep Yadav (Chinaman Wizard)", ind, "Indian", "Bowler", "Left Handed Bat", "Left-arm Wrist Spin", 23, 88.0m, "Elite", "High Impact", 310, 305, 140, 0, 0, "Rare left-arm wrist spin wizard with multiple international hat-tricks.", "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=500", new List<int?> { tInd, tDc }),
                
                // 14. Yashasvi Jaiswal
                ("Yashasvi Jaiswal", "Y Jaiswal", "Yashasvi Jaiswal (The Prodigy)", ind, "Indian", "Batsman", "Left Handed Bat", "Right-arm Legbreak", 64, 86.9m, "Elite", "In Unstoppable Form", 3100, 0, 50, 5, 12, "Electric left-handed prodigy with double tons in Tests and fastest 13-ball IPL fifty.", "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=500", new List<int?> { tInd, tRr }),
                
                // 15. Axar Patel
                ("Axar Patel", "A Patel", "Axar Patel (Bapu)", ind, "Indian", "All-Rounder", "Left Handed Bat", "Slow Left-arm Orthodox", 20, 85.5m, "Elite", "High Impact", 3300, 230, 140, 0, 14, "Accurate left-arm spinner and dependable lower-order power-hitter.", "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=500", new List<int?> { tInd, tDc }),
                
                // 16. Travis Head
                ("Travis Head", "T Head", "Travis Head (The Destroyer)", aus, "Australian", "Batsman", "Left Handed Bat", "Right-arm Offbreak", 62, 93.1m, "Legendary", "In Unstoppable Form", 6700, 35, 160, 12, 30, "Explosive left-hander who smashed winning centuries in both the WTC Final and 2023 CWC Final.", "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=500", new List<int?> { tAus, tSrh }),
                
                // 17. Mitchell Starc
                ("Mitchell Starc", "M Starc", "Mitchell Starc (Starc Express)", aus, "Australian", "Bowler", "Left Handed Bat", "Left-arm Fast", 56, 92.5m, "Legendary", "High Impact", 2100, 690, 260, 0, 11, "Two-time World Cup winner and the fastest bowler to 150, 200, and 250 ODI wickets.", "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=500", new List<int?> { tAus, tKkr }),
                
                // 18. Glenn Maxwell
                ("Glenn Maxwell", "G Maxwell", "Glenn Maxwell (The Big Show)", aus, "Australian", "All-Rounder", "Right Handed Bat", "Right-arm Offbreak", 32, 90.2m, "Elite", "High Impact", 7400, 170, 250, 7, 36, "Unbelievable match-turner with an epic 201* off 128 balls with cramps against Afghanistan in 2023.", "https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=500", new List<int?> { tAus, tRcb }),
                
                // 19. David Warner
                ("David Warner", "D Warner", "David Warner (The Bull)", aus, "Australian", "Batsman", "Left Handed Bat", "Right-arm Legbreak", 31, 91.0m, "Legendary", "Steady", 18900, 4, 385, 49, 102, "Aggressive left-handed opener, Triple centurion in Tests, and Sunrisers IPL winning captain.", "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=500", new List<int?> { tAus, tDc }),
                
                // 20. Steve Smith
                ("Steve Smith", "S Smith", "Steve Smith (Smudge)", aus, "Australian", "Batsman", "Right Handed Bat", "Right-arm Legbreak", 49, 93.0m, "Legendary", "Steady", 16400, 65, 330, 44, 76, "Modern batting savant with a Test average near 60 and iconic Ashes dominance.", "https://images.unsplash.com/photo-1501196354995-cbb51c65aaea?w=500", new List<int?> { tAus, tDc }),
                
                // 21. Jos Buttler
                ("Jos Buttler", "J Buttler", "Jos Buttler (Jos the Boss)", eng, "English", "Wicket Keeper", "Right Handed Bat", "None", 63, 92.0m, "Elite", "In Unstoppable Form", 11400, 0, 340, 19, 65, "England's T20 World Cup-winning captain and one of the most destructive white-ball wicketkeepers.", "https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=500", new List<int?> { tEng, tRr }),
                
                // 22. Ben Stokes
                ("Ben Stokes", "B Stokes", "Ben Stokes (Big Match Ben)", eng, "English", "All-Rounder", "Left Handed Bat", "Right-arm Fast Medium", 55, 93.8m, "Legendary", "High Impact", 10300, 310, 260, 18, 52, "Hero of the 2019 World Cup Final, Headingley Ashes classic, and 2022 T20 World Cup Final.", "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=500", new List<int?> { tEng, tCsk }),
                
                // 23. Jofra Archer
                ("Jofra Archer", "J Archer", "Jofra Archer (The Lightning)", eng, "English", "Bowler", "Right Handed Bat", "Right-arm Fast", 22, 87.0m, "Elite", "High Impact", 410, 200, 95, 0, 0, "Thunderous pace bowler who bowled the legendary 2019 World Cup Super Over to win the title.", "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=500", new List<int?> { tEng, tMi }),
                
                // 24. Joe Root
                ("Joe Root", "J Root", "Joe Root (The Master)", eng, "English", "Batsman", "Right Handed Bat", "Right-arm Offbreak", 66, 94.0m, "Legendary", "Steady", 19800, 70, 360, 36, 105, "England's all-time greatest Test century scorer and pillar of modern red-ball batting.", "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=500", new List<int?> { tEng, tRr }),
                
                // 25. Kane Williamson
                ("Kane Williamson", "K Williamson", "Kane Williamson (Captain Kane)", nz, "New Zealander", "Batsman", "Right Handed Bat", "Right-arm Offbreak", 22, 93.2m, "Legendary", "Steady", 18300, 75, 365, 33, 98, "Revered New Zealand captain who won the inaugural World Test Championship in 2021.", "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=500", new List<int?> { tNz, tGt }),
                
                // 26. Trent Boult
                ("Trent Boult", "T Boult", "Trent Boult (The Lightning Yorker)", nz, "New Zealander", "Bowler", "Right Handed Bat", "Left-arm Fast", 18, 91.5m, "Legendary", "High Impact", 950, 620, 260, 0, 0, "Master of inswinging yorkers in powerplays and New Zealand's greatest modern left-arm quick.", "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=500", new List<int?> { tNz, tRr }),
                
                // 27. Heinrich Klaasen
                ("Heinrich Klaasen", "H Klaasen", "Heinrich Klaasen (Monster Striker)", sa, "South African", "Wicket Keeper", "Right Handed Bat", "Right-arm Offbreak", 45, 91.0m, "Elite", "In Unstoppable Form", 5100, 0, 135, 6, 28, "The world's most devastating middle-overs spin hitter boasting strike rates above 180.", "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=500", new List<int?> { tSa, tSrh }),
                
                // 28. Kagiso Rabada
                ("Kagiso Rabada", "K Rabada", "Kagiso Rabada (KG Rabada)", sa, "South African", "Bowler", "Left Handed Bat", "Right-arm Fast", 25, 91.2m, "Legendary", "High Impact", 1200, 530, 230, 0, 0, "Speed machine with one of the best strike rates in Test and T20 cricket history.", "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=500", new List<int?> { tSa, tPbks }),
                
                // 29. Rashid Khan
                ("Rashid Khan", "R Khan", "Rashid Khan (The Spin Magician)", afg, "Afghan", "All-Rounder", "Right Handed Bat", "Right-arm Legbreak", 19, 95.5m, "Legendary", "In Unstoppable Form", 2400, 610, 240, 0, 8, "Global T20 spin icon who revolutionized leg spin bowling with lightning arm-speed and vicious googlies.", "https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=500", new List<int?> { tGt }),
                
                // 30. Andre Russell
                ("Andre Russell", "A Russell", "Andre Russell (Dre Russ)", wi, "West Indian", "All-Rounder", "Right Handed Bat", "Right-arm Fast", 12, 92.8m, "Elite", "High Impact", 9100, 430, 450, 2, 38, "T20 giant and 2-time IPL MVP renowned for towering sixes and ferocious 145km/h bowling spells.", "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=500", new List<int?> { tKkr })
            };

            foreach (var def in playerDefs)
            {
                var existingPlayer = await context.Players
                    .Include(p => p.PlayerTeams)
                    .Include(p => p.HeroScore)
                    .Include(p => p.CareerStats)
                    .FirstOrDefaultAsync(p => p.FullName == def.fullName || p.DisplayName.StartsWith(def.shortName));

                if (existingPlayer == null)
                {
                    var player = new Player
                    {
                        FullName = def.fullName,
                        ShortName = def.shortName,
                        DisplayName = def.displayName,
                        DateOfBirth = new DateTime(1990, 1, 1),
                        Nationality = def.nationality,
                        CountryId = def.countryId,
                        ProfileImage = def.img,
                        BannerImage = "https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=1200",
                        PlayingRole = def.role,
                        BattingStyle = def.batStyle,
                        BowlingStyle = def.bowlStyle,
                        JerseyNumber = def.jersey,
                        DebutDate = new DateTime(2010, 1, 1),
                        IsRetired = def.fullName.Contains("Dhoni") || def.fullName.Contains("Warner"),
                        IsActive = true,
                        Biography = def.bio,
                        CreatedAt = DateTime.UtcNow
                    };

                    await context.Players.AddAsync(player);
                    await context.SaveChangesAsync();

                    // Career Stats
                    await context.PlayerCareerStats.AddRangeAsync(
                        new PlayerCareerStat { PlayerId = player.Id, Format = "TEST", Matches = (int)(def.matches * 0.3), Innings = (int)(def.matches * 0.5), Runs = (int)(def.runs * 0.45), Wickets = (int)(def.wkts * 0.45), Hundreds = (int)(def.hundreds * 0.6), Fifties = (int)(def.fifties * 0.5), HighestScore = def.role == "Bowler" ? 45 : 180, BattingAverage = def.role == "Bowler" ? 14.5m : 45.2m, BowlingAverage = def.role == "Batsman" ? 0 : 23.4m, EconomyRate = def.role == "Batsman" ? 0 : 3.2m },
                        new PlayerCareerStat { PlayerId = player.Id, Format = "ODI", Matches = (int)(def.matches * 0.4), Innings = (int)(def.matches * 0.38), Runs = (int)(def.runs * 0.35), Wickets = (int)(def.wkts * 0.35), Hundreds = (int)(def.hundreds * 0.3), Fifties = (int)(def.fifties * 0.35), HighestScore = def.role == "Bowler" ? 35 : 150, BattingAverage = def.role == "Bowler" ? 16.0m : 48.0m, BowlingAverage = def.role == "Batsman" ? 0 : 25.0m, EconomyRate = def.role == "Batsman" ? 0 : 4.8m },
                        new PlayerCareerStat { PlayerId = player.Id, Format = "T20", Matches = (int)(def.matches * 0.3), Innings = (int)(def.matches * 0.28), Runs = (int)(def.runs * 0.2), Wickets = (int)(def.wkts * 0.2), Hundreds = (int)(def.hundreds * 0.1), Fifties = (int)(def.fifties * 0.15), HighestScore = def.role == "Bowler" ? 25 : 110, BattingAverage = def.role == "Bowler" ? 18.0m : 34.5m, BattingStrikeRate = 145.0m, BowlingAverage = def.role == "Batsman" ? 0 : 19.5m, EconomyRate = def.role == "Batsman" ? 0 : 7.2m }
                    );

                    // Hero Score
                    await context.HeroScores.AddAsync(new HeroScore
                    {
                        PlayerId = player.Id,
                        TotalScore = def.heroScore,
                        PerformanceScore = def.heroScore + 1.2m,
                        ConsistencyScore = def.heroScore - 0.8m,
                        RecentFormScore = def.heroScore,
                        MatchImpactScore = def.heroScore + 0.5m,
                        AwardsScore = def.heroScore - 1.0m,
                        BigMatchImpactScore = def.heroScore,
                        PerformanceLevel = def.level,
                        RecentForm = def.form,
                        CareerImpact = def.heroScore >= 92 ? "All-Time Great" : "Match Winner",
                        LastCalculatedAt = DateTime.UtcNow
                    });

                    // PlayerTeams mappings
                    foreach (var tid in def.teamIds.Where(x => x.HasValue))
                    {
                        await context.PlayerTeams.AddAsync(new PlayerTeam
                        {
                            PlayerId = player.Id,
                            TeamId = tid!.Value,
                            StartDate = DateTime.UtcNow.AddYears(-5),
                            IsCurrentTeam = true
                        });
                    }

                    await context.SaveChangesAsync();
                }
                else
                {
                    // Update team mappings if missing
                    foreach (var tid in def.teamIds.Where(x => x.HasValue))
                    {
                        if (!existingPlayer.PlayerTeams.Any(pt => pt.TeamId == tid!.Value))
                        {
                            await context.PlayerTeams.AddAsync(new PlayerTeam
                            {
                                PlayerId = existingPlayer.Id,
                                TeamId = tid!.Value,
                                StartDate = DateTime.UtcNow.AddYears(-5),
                                IsCurrentTeam = true
                            });
                        }
                    }
                    await context.SaveChangesAsync();
                }
            }
        }
    }
}
