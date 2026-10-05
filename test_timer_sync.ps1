$loginBody = @{ usernameOrEmail = 'admin'; password = 'Admin@123' } | ConvertTo-Json
$loginRes = Invoke-RestMethod -Uri 'http://localhost:5000/api/auth/login' -Method Post -Body $loginBody -ContentType 'application/json'
$token = $loginRes.data.token
$headers = @{ Authorization = "Bearer $token" }

Write-Host "Testing timer disable (isDisabled=true)..."
$resDisable = Invoke-RestMethod -Uri 'http://localhost:5000/api/auctions/2/timer?secondsRemaining=0&isPaused=true&isDisabled=true' -Method Post -Headers $headers
Write-Host "Disable response:" ($resDisable | ConvertTo-Json -Compress)

$state1 = Invoke-RestMethod -Uri 'http://localhost:5000/api/bids/live/2' -Method Get -Headers $headers
Write-Host "State after Disable: isTimerDisabled=$($state1.data.isTimerDisabled), remainingTimerSeconds=$($state1.data.remainingTimerSeconds), isTimerPaused=$($state1.data.isTimerPaused)"

Write-Host "Testing timer enable (isDisabled=false)..."
$resEnable = Invoke-RestMethod -Uri 'http://localhost:5000/api/auctions/2/timer?secondsRemaining=20&isPaused=false&isDisabled=false' -Method Post -Headers $headers
Write-Host "Enable response:" ($resEnable | ConvertTo-Json -Compress)

$state2 = Invoke-RestMethod -Uri 'http://localhost:5000/api/bids/live/2' -Method Get -Headers $headers
Write-Host "State after Enable: isTimerDisabled=$($state2.data.isTimerDisabled), remainingTimerSeconds=$($state2.data.remainingTimerSeconds), isTimerPaused=$($state2.data.isTimerPaused)"
