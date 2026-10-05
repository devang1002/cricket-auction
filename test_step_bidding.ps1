$baseUrl = "http://localhost:5000/api"

function Login-User($username, $password) {
    $body = @{ usernameOrEmail = $username; password = $password } | ConvertTo-Json
    $res = Invoke-RestMethod -Uri "$baseUrl/auth/login" -Method Post -Body $body -ContentType "application/json"
    return $res.data.token
}

Write-Output "1. Logging in as Devu Manager..."
$devuToken = Login-User "manager_devu" "Admin@123"

Write-Output "2. Logging in as Prem Manager..."
$premToken = Login-User "manager_prem" "Admin@123"

# Check live state for Auction 2
$liveState = (Invoke-RestMethod -Uri "$baseUrl/bids/live/2" -Method Get).data
Write-Output "Auction 2 Current Player: $($liveState.currentPlayer.displayName) (ID: $($liveState.currentPlayer.id)), Current Bid: $($liveState.currentBid), Winning Team: $($liveState.currentWinningTeamName)"

$playerId = $liveState.currentPlayer.id

# Step 1: Devu bids Next Minimum Bid
$nextMin = $liveState.nextValidBid
if (-not $nextMin -or $nextMin -eq 0) { $nextMin = 10000000 }
Write-Output "--- STEP 1: Devu Manager bids $nextMin ---"
try {
    $bidBody = @{ auctionId = 2; playerId = $playerId; bidAmount = $nextMin } | ConvertTo-Json
    $res1 = Invoke-RestMethod -Uri "$baseUrl/bids/place" -Method Post -Body $bidBody -ContentType "application/json" -Headers @{ Authorization = "Bearer $devuToken" }
    Write-Output "Step 1 Success: $($res1.message)"
} catch {
    Write-Output "Step 1 Error: $_"
}

# Step 2: Prem bids next
$liveState2 = (Invoke-RestMethod -Uri "$baseUrl/bids/live/2" -Method Get).data
$nextMin2 = $liveState2.nextValidBid
Write-Output "--- STEP 2: Prem Manager bids $nextMin2 (Current Leader: $($liveState2.currentWinningTeamName)) ---"
try {
    $bidBody = @{ auctionId = 2; playerId = $playerId; bidAmount = $nextMin2 } | ConvertTo-Json
    $res2 = Invoke-RestMethod -Uri "$baseUrl/bids/place" -Method Post -Body $bidBody -ContentType "application/json" -Headers @{ Authorization = "Bearer $premToken" }
    Write-Output "Step 2 Success: $($res2.message)"
} catch {
    Write-Output "Step 2 Error: $_"
}

# Step 3: Devu bids again (Second time bid!)
$liveState3 = (Invoke-RestMethod -Uri "$baseUrl/bids/live/2" -Method Get).data
$nextMin3 = $liveState3.nextValidBid
Write-Output "--- STEP 3: Devu Manager bids SECOND TIME $nextMin3 (Current Leader: $($liveState3.currentWinningTeamName)) ---"
try {
    $bidBody = @{ auctionId = 2; playerId = $playerId; bidAmount = $nextMin3 } | ConvertTo-Json
    $res3 = Invoke-RestMethod -Uri "$baseUrl/bids/place" -Method Post -Body $bidBody -ContentType "application/json" -Headers @{ Authorization = "Bearer $devuToken" }
    Write-Output "Step 3 Success: $($res3.message)"
} catch {
    Write-Output "Step 3 Error: $_"
}

# Step 4: Prem bids again (Second time bid!)
$liveState4 = (Invoke-RestMethod -Uri "$baseUrl/bids/live/2" -Method Get).data
$nextMin4 = $liveState4.nextValidBid
Write-Output "--- STEP 4: Prem Manager bids SECOND TIME $nextMin4 (Current Leader: $($liveState4.currentWinningTeamName)) ---"
try {
    $bidBody = @{ auctionId = 2; playerId = $playerId; bidAmount = $nextMin4 } | ConvertTo-Json
    $res4 = Invoke-RestMethod -Uri "$baseUrl/bids/place" -Method Post -Body $bidBody -ContentType "application/json" -Headers @{ Authorization = "Bearer $premToken" }
    Write-Output "Step 4 Success: $($res4.message)"
} catch {
    Write-Output "Step 4 Error: $_"
}
