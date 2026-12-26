# Met Hôtel Minuit dans la version Microsoft de KING DUCK.
# Exemple : .\Assembler.ps1 -Jeu "C:\...\HotelMinuit" -Version 1.1.0 -Sortie "C:\...\MICROSOFT_STORE\1.1.0\contenu"
# Ne télécharge rien, ne modifie ni le dossier du jeu ni Windows.
param([Parameter(Mandatory)][string]$Jeu, [Parameter(Mandatory)][ValidatePattern('^\d+\.\d+\.\d+$')][string]$Version, [Parameter(Mandatory)][string]$Sortie)
$ErrorActionPreference = 'Stop'
$ici = Join-Path $PSScriptRoot 'KING_DUCK'
if (-not (Test-Path (Join-Path $ici 'KING_DUCK.exe'))) { throw 'Dossier KING_DUCK introuvable à côté de ce script.' }
if (-not (Test-Path (Join-Path $Jeu 'Hotel_Minuit.exe'))) { throw 'Hotel_Minuit.exe introuvable dans le dossier du jeu.' }
if ((Test-Path $Sortie) -and (Get-ChildItem $Sortie -Force | Select-Object -First 1)) { throw 'Le dossier de sortie doit être vide.' }
New-Item -ItemType Directory -Force $Sortie | Out-Null
Copy-Item (Join-Path $ici '*') $Sortie -Recurse
New-Item -ItemType Directory -Force (Join-Path $Sortie 'jeu') | Out-Null
Copy-Item (Join-Path $Jeu '*') (Join-Path $Sortie 'jeu') -Recurse
$f = Join-Path $Sortie 'magasin.json'
$t = [IO.File]::ReadAllText($f, [Text.Encoding]::UTF8).Replace('"version": "0.0.0"', '"version": "' + $Version + '"')
[IO.File]::WriteAllText($f, $t, (New-Object Text.UTF8Encoding $false))
if ((Get-Content $f -Raw | ConvertFrom-Json).jeux.minuit.version -ne $Version) { throw 'La version n''a pas été écrite.' }
Write-Output "Prêt : $Sortie"
Write-Output 'Programme principal : KING_DUCK.exe    Jeu : jeu\Hotel_Minuit.exe'
