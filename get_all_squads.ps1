$baseUrl = "http://localhost:5000/api"
$res = Invoke-RestMethod -Uri "$baseUrl/teams?pageSize=100" -Method Get
$teams = $res.data.items

foreach ($team in $teams) {
    $purseCr = [math]::Round(($team.currentPurse / 10000000), 2)
    $spentCr = [math]::Round(($team.spentAmount / 10000000), 2)
    Write-Output "================================================================================"
    Write-Output "🏆 FRANCHISE: $($team.teamName) [$($team.shortCode)] (ID: $($team.id))"
    Write-Output "   Purse Remaining: Rs $purseCr Cr | Spent: Rs $spentCr Cr | Squad Count: $($team.playersBoughtCount)/$($team.maxSquadSize)"
    Write-Output "================================================================================"
    try {
        $squadRes = Invoke-RestMethod -Uri "$baseUrl/teams/$($team.id)/squad" -Method Get
        $squad = $squadRes.data
        if (-not $squad -or $squad.Count -eq 0) {
            Write-Output "   (No players in squad yet)"
        } else {
            foreach ($p in $squad) {
                $role = switch ($p.playerType) { 1 {'Batsman'} 2 {'Bowler'} 3 {'AllRounder'} 4 {'WicketKeeper'} default {'Player'} }
                $cap = ""
                if ($p.isCaptain) { $cap = " 👑 [CAPTAIN]" }
                if ($p.isViceCaptain) { $cap = " 🥈 [VICE-CAPTAIN]" }
                $os = if ($p.isOverseas) { "✈️ (Overseas)" } else { "🇮🇳 (Domestic)" }
                $priceCr = [math]::Round(($p.boughtPrice / 10000000), 2)
                Write-Output "   • $($p.playerName)$cap"
                Write-Output "     Role: $role | $os | Bought Price: Rs $priceCr Cr | Status: $(if($p.isRetained){'Retained'}else{'Auction Buy'})"
            }
        }
    } catch {
        Write-Output "   (Error fetching squad: $_)"
    }
    Write-Output ""
}
