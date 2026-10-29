using System;
using System.Linq;
using MongoDB.Driver;
using MongoDB.Bson;

var client = new MongoClient("mongodb+srv://devangprajapati055_db_user:Devang@123@cluster0.bwa4fur.mongodb.net/?appName=Cluster0");
var db = client.GetDatabase("CricketEcosystemDb");

Console.WriteLine("--- TEAMS ---");
var teams = db.GetCollection<BsonDocument>("Teams").Find(new BsonDocument()).ToList();
foreach(var t in teams) {
    Console.WriteLine($"Id: {t.GetValue("Id", -1)}, Name: {t.GetValue("TeamName", "")}, SeasonId: {t.GetValue("SeasonId", -1)}, Status: {t.GetValue("Status", false)}, Owner: {t.GetValue("OwnerName", "")}, CurrentPurse: {t.GetValue("CurrentPurse", 0)}");
}

Console.WriteLine("\n--- USERS ---");
var users = db.GetCollection<BsonDocument>("Users").Find(new BsonDocument()).ToList();
foreach(var u in users) {
    Console.WriteLine($"Id: {u.GetValue("Id", -1)}, Username: {u.GetValue("Username", "")}, Email: {u.GetValue("Email", "")}, RoleType: {u.GetValue("RoleType", -1)}, TeamId: {u.GetValue("TeamId", BsonNull.Value)}");
}

Console.WriteLine("\n--- AUCTIONS ---");
var auctions = db.GetCollection<BsonDocument>("Auctions").Find(new BsonDocument()).ToList();
foreach(var a in auctions) {
    Console.WriteLine($"Id: {a.GetValue("Id", -1)}, Name: {a.GetValue("Name", "")}, SeasonId: {a.GetValue("SeasonId", -1)}, Status: {a.GetValue("Status", -1)}, CurrentPlayerId: {a.GetValue("CurrentPlayerId", BsonNull.Value)}, CurrentBid: {a.GetValue("CurrentBid", 0)}, CurrentWinningTeamId: {a.GetValue("CurrentWinningTeamId", BsonNull.Value)}");
}
