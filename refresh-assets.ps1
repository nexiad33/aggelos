# Ενημερώνει τις λίστες "images" στο js/content.js ανάλογα με τα αρχεία
# που υπάρχουν στους φακέλους assets/img/projects/<φάκελος>/.
#
# Χρήση (από τον φάκελο version-3):
#   .\refresh-assets.ps1            -> ενημερώνει το content.js
#   .\refresh-assets.ps1 -DryRun    -> δείχνει τι θα άλλαζε, χωρίς να γράψει
#
# Κανόνες:
#  - Κάθε έργο στο content.js αντιστοιχεί στον φάκελο που αναφέρουν οι
#    υπάρχουσες φωτογραφίες του. Οι φωτογραφίες ταξινομούνται φυσικά (1, 2, ... 10).
#  - Φάκελος χωρίς αντίστοιχο έργο αναφέρεται στο τέλος: πρέπει να προσθέσεις
#    χειροκίνητα ένα { ... } στο content.js (δείτε τα σχόλια του αρχείου).

param([switch]$DryRun)

$root     = $PSScriptRoot
$content  = Join-Path $root 'js\content.js'
$projects = Join-Path $root 'assets\img\projects'
$exts     = '.jpg', '.jpeg', '.png', '.webp', '.avif', '.gif'
$utf8     = New-Object System.Text.UTF8Encoding($false)

$text = [System.IO.File]::ReadAllText($content, $utf8)
$used = @{}
$nl = if ($text.Contains("`r`n")) { "`r`n" } else { "`n" }

$pattern = '(?s)("?images"?:\s*\[)(.*?)(\r?\n\s*\])'
$new = [regex]::Replace($text, $pattern, {
    param($m)
    $body = $m.Groups[2].Value
    $first = [regex]::Match($body, 'assets/img/projects/([^/"]+)/')
    if (-not $first.Success) { return $m.Value }

    $folder = $first.Groups[1].Value
    $dir = Join-Path $projects $folder
    if (-not (Test-Path $dir)) {
        Write-Warning "Ο φάκελος '$folder' δεν υπάρχει. Το έργο μένει όπως ήταν."
        return $m.Value
    }
    $used[$folder] = $true

    $files = Get-ChildItem $dir -File |
        Where-Object { $exts -contains $_.Extension.ToLower() } |
        Sort-Object { [regex]::Replace($_.Name, '\d+', { param($d) $d.Value.PadLeft(10, '0') }) }

    if (-not $files) {
        Write-Warning "Ο φάκελος '$folder' δεν έχει φωτογραφίες. Το έργο μένει όπως ήταν."
        return $m.Value
    }

    $indent = [regex]::Match($body, '\n(\s*)"').Groups[1].Value
    if (-not $indent) { $indent = '        ' }
    $lines = $files | ForEach-Object { "$nl$indent`"assets/img/projects/$folder/$($_.Name)`"," }
    $m.Groups[1].Value + ($lines -join '') + $m.Groups[3].Value
})

if ($new -ceq $text) {
    Write-Host 'Καμία αλλαγή: οι λίστες είναι ήδη ενημερωμένες.'
} elseif ($DryRun) {
    Write-Host 'DryRun: το content.js θα άλλαζε (δεν γράφτηκε τίποτα).'
} else {
    [System.IO.File]::WriteAllText($content, $new, $utf8)
    Write-Host 'Το content.js ενημερώθηκε.'
}

$orphans = Get-ChildItem $projects -Directory | Where-Object { -not $used.ContainsKey($_.Name) }
foreach ($o in $orphans) {
    Write-Warning "Ο φάκελος '$($o.Name)' δεν ανήκει σε κανένα έργο. Πρόσθεσε ένα { ... } στο content.js."
}
