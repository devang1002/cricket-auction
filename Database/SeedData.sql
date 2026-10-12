-- ==============================================================================
-- CRICKET HEROES COMPREHENSIVE SEED DATA
-- Default Credentials: admin@cricketheroes.com / Admin@123
-- ==============================================================================

USE CricketHeroesDb;
GO

-- 1. Seed Users (BCrypt hash for 'Admin@123' is $2a$11$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy)
IF NOT EXISTS (SELECT 1 FROM Users WHERE Email = 'admin@cricketheroes.com')
BEGIN
    INSERT INTO Users (Name, Email, Phone, PasswordHash, Role, ProfileImage, IsActive)
    VALUES 
    ('Super Administrator', 'admin@cricketheroes.com', '+91 9876543210', '$2a$11$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'SuperAdmin', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150', 1),
    ('Content Lead', 'editor@cricketheroes.com', '+91 9876543211', '$2a$11$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'ContentManager', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150', 1),
    ('Cricket Enthusiast', 'user@cricketheroes.com', '+91 9876543212', '$2a$11$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'User', 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150', 1);
END
GO

-- 2. Seed Countries
IF NOT EXISTS (SELECT 1 FROM Countries)
BEGIN
    INSERT INTO Countries (CountryName, ShortCode, FlagImage, IsActive)
    VALUES
    ('India', 'IND', 'https://flagcdn.com/w80/in.png', 1),
    ('Australia', 'AUS', 'https://flagcdn.com/w80/au.png', 1),
    ('England', 'ENG', 'https://flagcdn.com/w80/gb-eng.png', 1),
    ('South Africa', 'SA', 'https://flagcdn.com/w80/za.png', 1),
    ('New Zealand', 'NZ', 'https://flagcdn.com/w80/nz.png', 1),
    ('Pakistan', 'PAK', 'https://flagcdn.com/w80/pk.png', 1),
    ('West Indies', 'WI', 'https://flagcdn.com/w80/jm.png', 1),
    ('Sri Lanka', 'SL', 'https://flagcdn.com/w80/lk.png', 1),
    ('Afghanistan', 'AFG', 'https://flagcdn.com/w80/af.png', 1);
END
GO

-- 3. Seed Teams
IF NOT EXISTS (SELECT 1 FROM Teams)
BEGIN
    INSERT INTO Teams (TeamName, ShortName, CountryId, TeamLogo, BannerImage, TeamType, FoundedYear, Captain, Coach, HomeGround, Description, IsActive)
    VALUES
    ('India National Cricket Team', 'IND', 1, 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=200', 'https://images.unsplash.com/photo-1531415074868-036b107e775a?w=1200', 'International', 1932, 'Rohit Sharma', 'Gautam Gambhir', 'Wankhede Stadium, Mumbai', 'Official Indian Men National Cricket Team across all formats.', 1),
    ('Australia Men National Team', 'AUS', 2, 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?w=200', 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=1200', 'International', 1877, 'Pat Cummins', 'Andrew McDonald', 'Melbourne Cricket Ground, Melbourne', 'Reigning World Test Champions and multiple-time ODI World Champions.', 1),
    ('England Cricket Team', 'ENG', 3, 'https://images.unsplash.com/photo-1517649763962-0c623266ddc0?w=200', 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=1200', 'International', 1877, 'Ben Stokes', 'Brendon McCullum', 'Lord''s Cricket Ground, London', 'Pioneers of aggressive Bazball cricket in Test and White ball arenas.', 1),
    ('Mumbai Indians', 'MI', 1, 'https://images.unsplash.com/photo-1518609878373-06d740f60d8b?w=200', 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=1200', 'Franchise', 2008, 'Hardik Pandya', 'Mahela Jayawardene', 'Wankhede Stadium', '5-time IPL Champions with legendary legacy.', 1),
    ('Chennai Super Kings', 'CSK', 1, 'https://images.unsplash.com/photo-1534447677768-be436bb09401?w=200', 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=1200', 'Franchise', 2008, 'Ruturaj Gaikwad', 'Stephen Fleming', 'MA Chidambaram Stadium', '5-time IPL Champions renowned for calmness under pressure.', 1),
    ('Royal Challengers Bengaluru', 'RCB', 1, 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?w=200', 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=1200', 'Franchise', 2008, 'Faf du Plessis', 'Andy Flower', 'M. Chinnaswamy Stadium', 'High octane franchise featuring cricket royalty.', 1);
END
GO

-- 4. Seed Tournaments
IF NOT EXISTS (SELECT 1 FROM Tournaments)
BEGIN
    INSERT INTO Tournaments (TournamentName, ShortName, TournamentType, CountryId, StartDate, EndDate, Logo, BannerImage, Description, Season, IsActive)
    VALUES
    ('ICC Champions Trophy 2026', 'CT 2026', 'ICC', 1, '2026-02-15', '2026-03-08', 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=200', 'https://images.unsplash.com/photo-1531415074868-036b107e775a?w=1200', 'Premier 8-nation ODI cricket extravaganza.', '2026', 1),
    ('Indian Premier League 2026', 'IPL 2026', 'League', 1, '2026-03-25', '2026-05-31', 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?w=200', 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=1200', 'The world biggest and most prestigious T20 franchise league.', '2026', 1),
    ('ICC Men T20 World Cup', 'T20 WC', 'ICC', 2, '2026-10-10', '2026-11-15', 'https://images.unsplash.com/photo-1517649763962-0c623266ddc0?w=200', 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=1200', 'Global championship of 20-over international cricket.', '2026', 1);
END
GO

-- 5. Seed Players
IF NOT EXISTS (SELECT 1 FROM Players)
BEGIN
    INSERT INTO Players (FullName, ShortName, DisplayName, DateOfBirth, Nationality, CountryId, CurrentTeamId, ProfileImage, BannerImage, PlayingRole, BattingStyle, BowlingStyle, JerseyNumber, DebutDate, IsRetired, IsActive, Biography)
    VALUES
    ('Virat Kohli', 'V. Kohli', 'Virat Kohli', '1988-11-05', 'Indian', 1, 1, 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300', 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=1200', 'Batsman', 'RightHand', 'RightArmMedium', 18, '2008-08-18', 0, 1, 'Modern master batsman with over 80 international centuries and unmatched chase master record in white-ball cricket.'),
    ('Rohit Gurunath Sharma', 'R. Sharma', 'Rohit Sharma', '1987-04-30', 'Indian', 1, 1, 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300', 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=1200', 'Batsman', 'RightHand', 'RightArmSpin', 45, '2007-06-23', 0, 1, 'Hitman of world cricket, holds record for three ODI double hundreds and T20 World Cup winning captain.'),
    ('Jasprit Jasbirsingh Bumrah', 'J. Bumrah', 'Jasprit Bumrah', '1993-12-06', 'Indian', 1, 1, 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=300', 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=1200', 'Bowler', 'RightHand', 'RightArmFast', 93, '2016-01-23', 0, 1, 'Generational fast bowling phenomenon with lethal yorkers, unorthodox action and mastery in all three formats.'),
    ('Mahendra Singh Dhoni', 'MS Dhoni', 'MS Dhoni', '1981-07-07', 'Indian', 1, 5, 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=300', 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=1200', 'WicketKeeper', 'RightHand', 'RightArmMedium', 7, '2004-12-23', 1, 1, 'Legendary captain cool who won all three ICC white-ball trophies (T20 WC 2007, ODI WC 2011, Champions Trophy 2013).'),
    ('Sachin Ramesh Tendulkar', 'S. Tendulkar', 'Sachin Tendulkar', '1973-04-24', 'Indian', 1, 1, 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=300', 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=1200', 'Batsman', 'RightHand', 'RightArmSpin', 10, '1989-11-15', 1, 1, 'The God of Cricket with 100 international centuries, 34,357 international runs, and unmatched 24-year global career.'),
    ('Patrick James Cummins', 'P. Cummins', 'Pat Cummins', '1993-05-08', 'Australian', 2, 2, 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=300', 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=1200', 'Bowler', 'RightHand', 'RightArmFast', 30, '2011-10-13', 0, 1, 'World Cup and WTC winning Australian captain and world premier Test strike bowler.'),
    ('Travis Richard Head', 'T. Head', 'Travis Head', '1993-12-29', 'Australian', 2, 2, 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=300', 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=1200', 'Batsman', 'LeftHand', 'RightArmSpin', 62, '2016-01-26', 0, 1, 'Explosive top-order match winner and player of the match in World Test Championship & ODI World Cup finals.'),
    ('Benjamin Andrew Stokes', 'B. Stokes', 'Ben Stokes', '1991-06-04', 'English', 3, 3, 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=300', 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=1200', 'AllRounder', 'LeftHand', 'RightArmFast', 55, '2011-08-25', 0, 1, 'One of cricket finest all-rounders, architect of the 2019 World Cup and Headingley 2019 Miracle.');
END
GO

-- 6. Seed Career Stats
IF NOT EXISTS (SELECT 1 FROM PlayerCareerStats)
BEGIN
    -- Virat Kohli (ID 1)
    INSERT INTO PlayerCareerStats (PlayerId, MatchFormat, Matches, Innings, Runs, HighestScore, BattingAverage, StrikeRate, Hundreds, Fifties, Fours, Sixes, NotOuts, Overs, Maidens, Wickets, BestBowling, BowlingAverage, BowlingEconomy, BowlingStrikeRate, Catches)
    VALUES 
    (1, 'ODI', 295, 283, 13906, 183, 58.18, 93.54, 50, 72, 1302, 151, 44, 110.2, 0, 5, '1/15', 133.00, 6.22, 132.4, 152),
    (1, 'TEST', 113, 191, 8848, 254, 49.15, 55.56, 29, 30, 991, 26, 11, 29.1, 3, 0, '0/0', 0.00, 2.88, 0.0, 111),
    (1, 'T20I', 125, 117, 4188, 122, 48.69, 137.04, 1, 38, 369, 124, 31, 24.4, 0, 4, '1/13', 51.00, 8.05, 37.0, 54),

    -- Rohit Sharma (ID 2)
    (2, 'ODI', 265, 257, 10866, 264, 49.16, 92.44, 31, 57, 1014, 331, 36, 100.1, 2, 9, '2/27', 64.00, 5.21, 66.7, 95),
    (2, 'TEST', 59, 101, 4137, 212, 45.46, 56.40, 12, 17, 456, 84, 10, 60.0, 4, 2, '1/26', 112.00, 3.80, 180.0, 62),
    (2, 'T20I', 159, 151, 4231, 121, 32.05, 140.89, 5, 32, 383, 205, 19, 11.2, 0, 1, '1/22', 113.00, 9.97, 68.0, 65),

    -- Jasprit Bumrah (ID 3)
    (3, 'ODI', 89, 88, 79, 16, 8.77, 60.30, 0, 0, 8, 1, 39, 745.2, 55, 149, '6/19', 23.55, 4.59, 30.8, 28),
    (3, 'TEST', 36, 36, 259, 34, 12.33, 48.50, 0, 0, 32, 6, 15, 1150.4, 285, 159, '6/27', 20.69, 2.74, 45.3, 14),
    (3, 'T20I', 70, 69, 11, 7, 3.66, 61.11, 0, 0, 1, 0, 5, 255.3, 12, 89, '3/7', 17.74, 6.27, 17.2, 16),

    -- MS Dhoni (ID 4)
    (4, 'ODI', 350, 297, 10773, 183, 50.57, 87.56, 10, 73, 826, 229, 84, 6.0, 0, 1, '1/14', 31.00, 5.16, 36.0, 321),
    (4, 'TEST', 90, 144, 4876, 224, 38.09, 59.11, 6, 33, 544, 78, 16, 16.0, 1, 0, '0/0', 0.00, 4.18, 0.0, 256),
    (4, 'T20I', 98, 85, 1617, 56, 37.60, 126.13, 0, 2, 116, 52, 42, 0.0, 0, 0, '0/0', 0.00, 0.00, 0.0, 57);
END
GO

-- 7. Seed Dynamic Cricket Hero Scores
IF NOT EXISTS (SELECT 1 FROM HeroScores)
BEGIN
    INSERT INTO HeroScores (PlayerId, OverallScore, PerformanceScore, ConsistencyScore, RecentFormScore, MatchImpactScore, AwardsScore, BigMatchScore)
    VALUES
    (1, 96.50, 98.00, 96.00, 95.00, 98.00, 97.00, 95.00), -- Virat Kohli
    (2, 94.20, 95.00, 92.00, 96.00, 95.00, 93.00, 96.00), -- Rohit Sharma
    (3, 95.80, 97.00, 96.00, 98.00, 98.00, 92.00, 97.00), -- Jasprit Bumrah
    (4, 97.00, 94.00, 97.00, 90.00, 99.00, 99.00, 99.00), -- MS Dhoni
    (5, 99.00, 100.00, 99.00, 85.00, 100.00, 100.00, 98.00), -- Sachin Tendulkar
    (6, 92.40, 93.00, 92.00, 94.00, 93.00, 90.00, 94.00), -- Pat Cummins
    (7, 91.00, 92.00, 88.00, 95.00, 94.00, 88.00, 96.00), -- Travis Head
    (8, 91.80, 90.00, 89.00, 91.00, 96.00, 91.00, 97.00); -- Ben Stokes
END
GO

-- 8. Seed Hero Score Configuration Engine
IF NOT EXISTS (SELECT 1 FROM HeroScoreConfigs)
BEGIN
    INSERT INTO HeroScoreConfigs (ConfigName, PerformanceWeight, ConsistencyWeight, RecentFormWeight, MatchImpactWeight, AwardsWeight, BigMatchWeight, IsActive)
    VALUES ('PCL Global Hero Index Formula v2', 30.00, 20.00, 20.00, 15.00, 10.00, 5.00, 1);
END
GO

-- 9. Seed ICC Rankings
IF NOT EXISTS (SELECT 1 FROM PlayerRankings)
BEGIN
    INSERT INTO PlayerRankings (PlayerId, Category, Format, Rank, RatingPoints, MatchesPlayed, BestRating)
    VALUES
    (1, 'Batting', 'ODI', 1, 887, 295, 911),
    (2, 'Batting', 'ODI', 2, 852, 265, 885),
    (7, 'Batting', 'ODI', 3, 824, 75, 840),
    (3, 'Bowling', 'TEST', 1, 895, 36, 908),
    (6, 'Bowling', 'TEST', 2, 868, 62, 914),
    (8, 'AllRounder', 'TEST', 1, 412, 105, 497);
END
GO

-- 10. Seed Achievements
IF NOT EXISTS (SELECT 1 FROM PlayerAchievements)
BEGIN
    INSERT INTO PlayerAchievements (PlayerId, Title, Description, AchievementDate, Category, ImageUrl)
    VALUES
    (1, '50 ODI Centuries Record', 'Surpassed Sachin Tendulkar to become the first batsman in cricket history to record 50 One Day International centuries.', '2023-11-15', 'World Record', 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=400'),
    (1, 'ICC Player of the Decade', 'Awarded the Sir Garfield Sobers Trophy for the ICC Male Cricketer of the Decade (2011-2020).', '2020-12-28', 'ICC Award', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400'),
    (2, '264 Highest Individual ODI Score', 'Smashing 264 runs off 173 balls against Sri Lanka at Eden Gardens, the highest score in ODI history.', '2014-11-13', 'World Record', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400'),
    (3, 'Fastest Indian Pacer to 150 Test Wickets', 'Reached 150 Test scalps in just 34 matches with the best bowling strike rate in modern cricket.', '2024-02-04', 'Milestone', 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400'),
    (4, 'Only Captain with 3 ICC Trophies', 'Led India to T20 World Cup 2007, ODI World Cup 2011, and ICC Champions Trophy 2013 glory.', '2013-06-23', 'Major Trophy', 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=400');
END
GO

-- 11. Seed Records
IF NOT EXISTS (SELECT 1 FROM CricketRecords)
BEGIN
    INSERT INTO CricketRecords (Title, Category, Format, RecordHolderPlayerId, RecordValue, Description, EstablishedDate)
    VALUES
    ('Most International Centuries', 'Batting', 'ALL', 5, '100 Centuries', 'Sachin Tendulkar holds the timeless record of 100 international 100s across Tests and ODIs.', '2012-03-16'),
    ('Most ODI Hundreds', 'Batting', 'ODI', 1, '50 Hundreds', 'Virat Kohli leads the all-time ODI century chart.', '2023-11-15'),
    ('Highest Individual ODI Score', 'Batting', 'ODI', 2, '264 Runs', 'Rohit Sharma blistering 264 at Eden Gardens, Kolkata.', '2014-11-13'),
    ('Most International Runs', 'Batting', 'ALL', 5, '34,357 Runs', 'Sachin Tendulkar all-time international aggregates.', '2013-11-16');
END
GO

-- 12. Seed News
IF NOT EXISTS (SELECT 1 FROM News)
BEGIN
    INSERT INTO News (Title, Slug, Summary, Content, FeaturedImage, Category, Author, Status, ViewCount)
    VALUES
    ('Virat Kohli & Rohit Sharma Gear Up for Epic ICC Champions Trophy Campaign', 'virat-kohli-rohit-sharma-icc-champions-trophy-2026', 'Indian stalwarts sharpen tactics as preparations intensify for the upcoming 8-team blockbuster tournament in the subcontinent.', 'The Indian team has gathered in Mumbai for a specialized conditioning camp ahead of the Champions Trophy. Captain Rohit Sharma praised the squad balance and highlighted the importance of fast bowling depth spearheaded by Jasprit Bumrah.', 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=800', 'International', 'CricHeroes News Desk', 'Published', 1420),
    ('Jasprit Bumrah Ranked #1 Test Bowler Worldwide in Latest ICC Rankings', 'jasprit-bumrah-ranked-number-one-test-bowler-icc-rankings', 'Exceptional spells and unparalleled bowling strike rates keep Bumrah comfortably perched at the pinnacle of Test cricket rankings.', 'With an average hovering near 20.69 and lethal spells across SENA countries, Jasprit Bumrah continues to redefine modern pace bowling excellence according to ICC analysts.', 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=800', 'Test', 'Staff Reporter', 'Published', 980),
    ('IPL 2026 Mega Tournament: Schedule and Squad Composition Announced', 'ipl-2026-mega-tournament-schedule-squad-composition', '10 franchise teams ready for two months of high-intensity cricket action under floodlights.', 'The governing council has confirmed venues and prime time double-headers starting late March, promising cutting-edge DRS technology and smart ball tracking.', 'https://images.unsplash.com/photo-1531415074868-036b107e775a?w=800', 'IPL', 'IPL Analyst', 'Published', 2450);
END
GO

-- 13. Seed Matches
IF NOT EXISTS (SELECT 1 FROM Matches)
BEGIN
    INSERT INTO Matches (TournamentId, MatchType, Season, Team1Id, Team2Id, Venue, MatchDate, StartTime, Status, TossWinnerTeamId, TossDecision, WinnerTeamId, ResultSummary, PlayerOfMatchId, CurrentInningsNumber, TotalOvers, TargetRuns)
    VALUES
    (1, 'ODI', '2026', 1, 2, 'Wankhede Stadium, Mumbai', CAST(SYSUTCDATETIME() AS DATE), '14:30:00', 'Live', 1, 'Bat', NULL, 'Match in Progress - India batting in 1st Innings', 1, 1, 50, NULL),
    (1, 'ODI', '2026', 1, 3, 'Eden Gardens, Kolkata', DATEADD(DAY, 4, CAST(SYSUTCDATETIME() AS DATE)), '14:30:00', 'Upcoming', NULL, NULL, NULL, 'Match scheduled to start at 2:30 PM IST', NULL, 1, 50, NULL),
    (2, 'T20', '2026', 4, 5, 'Wankhede Stadium, Mumbai', DATEADD(DAY, -2, CAST(SYSUTCDATETIME() AS DATE)), '19:30:00', 'Completed', 4, 'Bat', 4, 'Mumbai Indians won by 14 runs', 2, 2, 20, 204);
END
GO

-- 14. Seed Match Innings & Live Timeline
IF NOT EXISTS (SELECT 1 FROM MatchInnings)
BEGIN
    -- Match 1 (Live) 1st Innings: India batting vs Australia
    INSERT INTO MatchInnings (MatchId, InningsNumber, BattingTeamId, BowlingTeamId, TotalRuns, Wickets, Overs, Extras, Byes, LegByes, Wides, NoBalls, IsCompleted)
    VALUES
    (1, 1, 1, 2, 214, 2, 35.4, 12, 2, 4, 5, 1, 0),
    -- Match 3 (Completed) Innings
    (3, 1, 4, 5, 203, 5, 20.0, 10, 1, 2, 6, 1, 1),
    (3, 2, 5, 4, 189, 8, 20.0, 8, 0, 3, 4, 1, 1);
END
GO

-- 15. Seed Batting & Bowling Performances for Live Match
IF NOT EXISTS (SELECT 1 FROM BattingPerformances)
BEGIN
    -- Live Match: Rohit Sharma 84 (76), Virat Kohli 92* (88), Travis Head bowling
    INSERT INTO BattingPerformances (InningsId, MatchId, PlayerId, BattingPosition, Runs, BallsFaced, Fours, Sixes, StrikeRate, DismissalType, BowlerId, FielderId, IsNotOut)
    VALUES
    (1, 1, 2, 1, 84, 76, 9, 3, 110.52, 'Caught', 6, 7, 0),
    (1, 1, 1, 3, 92, 88, 8, 2, 104.54, 'Not Out', NULL, NULL, 1);

    INSERT INTO BowlingPerformances (InningsId, MatchId, PlayerId, Overs, Maidens, RunsConceded, Wickets, Economy, Wides, NoBalls, DotBalls)
    VALUES
    (1, 1, 6, 8.0, 1, 42, 1, 5.25, 2, 0, 28),
    (1, 1, 7, 5.4, 0, 36, 0, 6.35, 1, 0, 14);
END
GO

-- 16. Seed BallByBall
IF NOT EXISTS (SELECT 1 FROM BallByBall)
BEGIN
    INSERT INTO BallByBall (MatchId, InningsId, OverNumber, BallNumber, BatsmanId, BowlerId, NonStrikerId, RunsScored, Extras, ExtraType, IsWicket, DismissalType, Commentary)
    VALUES
    (1, 1, 35, 1, 1, 7, 2, 1, 0, 'None', 0, NULL, 'Kohli pushes gently to cover-point for a quick single.'),
    (1, 1, 35, 2, 2, 7, 1, 4, 0, 'None', 0, NULL, 'FOUR! Rohit Sharma pulls with supreme elegance through mid-wicket!'),
    (1, 1, 35, 3, 2, 7, 1, 0, 0, 'None', 0, NULL, 'Defended solidly on the front foot back to the bowler.'),
    (1, 1, 35, 4, 2, 7, 1, 6, 0, 'None', 0, NULL, 'SIX! What a magnificent lofted drive straight over long-on fence!'),
    (1, 1, 35, 5, 2, 7, 1, 1, 0, 'None', 0, NULL, 'Pushed down to long-off for a single, keeps the strike ticking.'),
    (1, 1, 35, 6, 1, 7, 2, 2, 0, 'None', 0, NULL, 'Driven through extra cover gap, batters hustle back for two runs.');
END
GO

-- 17. Seed AppSettings
IF NOT EXISTS (SELECT 1 FROM AppSettings)
BEGIN
    INSERT INTO AppSettings (SettingKey, SettingValue, Category, Description)
    VALUES
    ('AppName', 'Cricket Heroes', 'Branding', 'Global web application title'),
    ('Tagline', 'Discover. Compare. Celebrate Cricket Heroes.', 'Branding', 'Global application tagline'),
    ('PrimaryColor', '#f59e0b', 'Theme', 'Primary accent amber gold color'),
    ('SecondaryColor', '#10b981', 'Theme', 'Secondary cricket green color'),
    ('DefaultPageSize', '20', 'Pagination', 'Default pagination size for lists'),
    ('FileUploadLimitMb', '10', 'Storage', 'Maximum image upload size in MB');
END
GO
