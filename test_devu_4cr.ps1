$baseUrl = "http://localhost:5000/api"
$body = @{ usernameOrEmail = "manager_devu"; password = "Admin@123" } | ConvertTo-Json
$token = (Invoke-RestMethod -Uri "$baseUrl/auth/login" -Method Post -Body $body -ContentType "application/json").data.token

$live = (Invoke-RestMethod -Uri "$baseUrl/bids/live/2" -Method Get).data
$targetId = $live.currentPlayer.id
Write-Output "Current Player: $($live.currentPlayer.displayName) ($targetId), Current Bid: $($live.currentBid), Leader: $($live.currentWinningTeamName), Next: $($live.nextValidBid)"

$bidBody = @{ auctionId = 2; playerId = $targetId; bidAmount = 40000000 } | ConvertTo-Json
try {
    $res = Invoke-RestMethod -Uri "$baseUrl/bids/place" -Method Post -Body $bidBody -ContentType "application/json" -Headers @{ Authorization = "Bearer $token" }
    Write-Output "Devu Bid Result: $($res.message)"
} catch {
    $stream = $_.Exception.Response.GetResponseStream()
    $reader = New-Object System.IO.StreamReader($stream)
    Write-Output "Devu Bid Error: $($reader.ReadToEnd())"
}
