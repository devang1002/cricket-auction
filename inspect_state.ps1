$connStr = "Server=localhost;Database=CricketAuctionDb;Trusted_Connection=True;TrustServerCertificate=True;"
$conn = New-Object Microsoft.Data.SqlClient.SqlConnection($connStr)
if (-not $conn) {
    $conn = New-Object System.Data.SqlClient.SqlConnection($connStr)
}
$conn.Open()

$cmd = $conn.CreateCommand()
$cmd.CommandText = "SELECT Id, Username, FullName, RoleType, TeamId FROM Users"
$adapter = New-Object System.Data.SqlClient.SqlDataAdapter($cmd)
$ds = New-Object System.Data.DataSet
$adapter.Fill($ds) | Out-Null
Write-Output "=== USERS ==="
$ds.Tables[0] | Format-Table -AutoSize

$cmd.CommandText = "SELECT Id, TeamName, ShortCode, CurrentPurse FROM Teams"
$ds2 = New-Object System.Data.DataSet
$adapter.SelectCommand = $cmd
$adapter.Fill($ds2) | Out-Null
Write-Output "=== TEAMS ==="
$ds2.Tables[0] | Format-Table -AutoSize

$cmd.CommandText = "SELECT Id, Name, Status, CurrentPlayerId, CurrentWinningTeamId, CurrentBid FROM Auctions"
$ds3 = New-Object System.Data.DataSet
$adapter.SelectCommand = $cmd
$adapter.Fill($ds3) | Out-Null
Write-Output "=== AUCTIONS ==="
$ds3.Tables[0] | Format-Table -AutoSize

$cmd.CommandText = "SELECT TOP 10 Id, AuctionId, PlayerId, TeamId, BidAmount, BidSequence, BidTime, IsValid FROM AuctionBids ORDER BY Id DESC"
$ds4 = New-Object System.Data.DataSet
$adapter.SelectCommand = $cmd
$adapter.Fill($ds4) | Out-Null
Write-Output "=== RECENT BIDS ==="
$ds4.Tables[0] | Format-Table -AutoSize

$conn.Close()
