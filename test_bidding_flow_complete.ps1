$baseUrl = "http://localhost:5000/api"

function Login-User($username, $password) {
    $body = @{ usernameOrEmail = $username; password = $password } | ConvertTo-Json
    $res = Invoke-RestMethod -Uri "$baseUrl/auth/login" -Method Post -Body $body -ContentType "application/json"
    return $res.data.token
}

$devuToken = Login-User "manager_devu" "Admin@123"
$premToken = Login-User "manager_prem" "Admin@123"

$live = (Invoke-RestMethod -Uri "$baseUrl/bids/live/2" -Method Get).data
$targetPlayerId = $live.currentPlayer.id

Write-Output "--- Current State: Player $($live.currentPlayer.displayName) (ID: $targetPlayerId), Current Bid: $($live.currentBid), Leader: $($live.currentWinningTeamName) ---"

# Step 1: Devu bids
$b1 = $live.nextValidBid
Write-Output "1. Devu bids $b1..."
$res1 = Invoke-RestMethod -Uri "$baseUrl/bids/place" -Method Post -Body (@{ auctionId = 2; playerId = $targetPlayerId; bidAmount = $b1 } | ConvertTo-Json) -ContentType "application/json" -Headers @{ Authorization = "Bearer $devuToken" }
Write-Output "   Devu 1st Bid Success: $($res1.message)"

# Step 2: Devu tries to bid again immediately (self-bid block test)
$live2 = (Invoke-RestMethod -Uri "$baseUrl/bids/live/2" -Method Get).data
$b2 = $live2.nextValidBid
Write-Output "2. Devu attempts immediate self-bid of $b2 while already holding highest bid..."
try {
    $res2 = Invoke-RestMethod -Uri "$baseUrl/bids/place" -Method Post -Body (@{ auctionId = 2; playerId = $targetPlayerId; bidAmount = $b2 } | ConvertTo-Json) -ContentType "application/json" -Headers @{ Authorization = "Bearer $devuToken" }
    Write-Output "   Unexpected Success: $($res2.message)"
} catch {
    $stream = $_.Exception.Response.GetResponseStream()
    $reader = New-Object System.IO.StreamReader($stream)
    $errorJson = $reader.ReadToEnd()
    Write-Output "   Properly Blocked: $errorJson"
}

# Step 3: Prem outbids Devu
Write-Output "3. Prem outbids Devu with $b2..."
$res3 = Invoke-RestMethod -Uri "$baseUrl/bids/place" -Method Post -Body (@{ auctionId = 2; playerId = $targetPlayerId; bidAmount = $b2 } | ConvertTo-Json) -ContentType "application/json" -Headers @{ Authorization = "Bearer $premToken" }
Write-Output "   Prem Counter-Bid Success: $($res3.message)"

# Step 4: Devu places 2nd bid now that Prem is the highest bidder
$live4 = (Invoke-RestMethod -Uri "$baseUrl/bids/live/2" -Method Get).data
$b4 = $live4.nextValidBid
Write-Output "4. Devu places 2nd bid of $b4 (Leader is currently: $($live4.currentWinningTeamName))..."
$res4 = Invoke-RestMethod -Uri "$baseUrl/bids/place" -Method Post -Body (@{ auctionId = 2; playerId = $targetPlayerId; bidAmount = $b4 } | ConvertTo-Json) -ContentType "application/json" -Headers @{ Authorization = "Bearer $devuToken" }
Write-Output "   Devu 2nd Bid Success: $($res4.message)"
