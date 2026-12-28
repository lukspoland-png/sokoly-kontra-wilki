# Pakuje nagrania z folderów glosy\ i muzyka\ do plików, które wczytuje gra. Uruchamia to PODMIEN-GLOSY.bat (działa na każdym Windowsie, nic nie instaluje).
$ErrorActionPreference = 'Stop'
$g = Split-Path -Parent $PSScriptRoot
$typy = '.mp3', '.wav', '.ogg', '.m4a'
$linie = New-Object System.Collections.Generic.List[string]; $byly = @{}; $suma = 0
foreach ($f in Get-ChildItem -LiteralPath (Join-Path $g 'glosy') -Directory | Sort-Object Name) {
  foreach ($p in Get-ChildItem -LiteralPath $f.FullName -File | Where-Object { $typy -contains $_.Extension.ToLower() } | Sort-Object @{ e = { if ($_.Extension.ToLower() -eq '.mp3') { 1 } else { 0 } } }, Name) {
    # nazwa pliku mówi, kiedy żołnierz to krzyknie: granat-1, granat-2, wrog-1...
    if ($p.BaseName -notmatch '^[A-Za-z]+-\d+$') { Write-Host "POMIJAM $($f.Name)\$($p.Name): nazwa powinna wygladac jak granat-1" -ForegroundColor Yellow; continue }
    $k = "$($f.Name)/$($p.BaseName)"
    if ($byly[$k]) { Write-Host "POMIJAM $($f.Name)\$($p.Name): jest juz $($byly[$k]), biore tamto nagranie" -ForegroundColor Yellow; continue }
    $byly[$k] = $p.Name; $suma += $p.Length; $linie.Add('"' + $k + '":"' + [Convert]::ToBase64String([IO.File]::ReadAllBytes($p.FullName)) + '"')
  }
}
if ($linie.Count -eq 0) { Write-Host 'Nie ma zadnych nagran w folderze glosy.' -ForegroundColor Red; exit 1 }
$utf = New-Object System.Text.UTF8Encoding $false
[IO.File]::WriteAllText((Join-Path $g 'dane\glosy.js'), "GRA_DANE('glosy',{p:{`n" + ($linie -join ",`n") + "}});`n", $utf)
Write-Host ("Gotowe: {0} okrzykow, {1} KB." -f $linie.Count, [math]::Round($suma / 1KB))
if ($suma -gt 4MB) { Write-Host 'Uwaga: nagrania sa duze, gra bedzie je dlugo pobierac. Najlepiej zapisz je jako mp3.' -ForegroundColor Yellow }
$m = Join-Path $g 'muzyka\menu.mp3'
if (Test-Path -LiteralPath $m) { [IO.File]::WriteAllText((Join-Path $g 'dane\muzyka.js'), "GRA_DANE('muzyka',{od:0.5,dl:76.8,mp3:`"" + [Convert]::ToBase64String([IO.File]::ReadAllBytes($m)) + "`"});`n", $utf) }
# dźwięk do napisu HEADSHOT!
$h = Join-Path $g 'dzwieki\headshot.mp3'
if (Test-Path -LiteralPath $h) { [IO.File]::WriteAllText((Join-Path $g 'dane\headshot.js'), "GRA_DANE('headshot',{mp3:`"" + [Convert]::ToBase64String([IO.File]::ReadAllBytes($h)) + "`"});`n", $utf) }
# zapowiedzi z megafonu: osobny plik dla każdej mapy, żeby pobierał się tylko tam, gdzie jest potrzebny
$z = Join-Path $g 'zapowiedzi'
if (Test-Path -LiteralPath $z) { foreach ($f in Get-ChildItem -LiteralPath $z -Directory) { $w = @(Get-ChildItem -LiteralPath $f.FullName -File | Where-Object { $typy -contains $_.Extension.ToLower() } | Sort-Object Name | ForEach-Object { '"' + [Convert]::ToBase64String([IO.File]::ReadAllBytes($_.FullName)) + '"' }); [IO.File]::WriteAllText((Join-Path $g "dane\zapowiedzi-$($f.Name).js"), "GRA_DANE('zapowiedzi-$($f.Name)',{l:[`n" + ($w -join ",`n") + "]});`n", $utf); Write-Host ("Zapowiedzi {0}: {1}." -f $f.Name, $w.Count) } }
