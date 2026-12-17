param([Parameter(Mandatory=$true)][string]$BaselineDirectory)
$ErrorActionPreference = 'Stop'
function Install-Checked([string]$Installer, [string]$Arguments) {
  $process = Start-Process -FilePath $Installer -ArgumentList $Arguments -PassThru
  if (-not $process.WaitForExit(180000)) { $process.Kill(); throw 'Installer timed out' }
  if ($process.ExitCode -ne 0) { throw "Installer failed: $($process.ExitCode)" }
}
$old = @(Get-ChildItem $BaselineDirectory -Filter *.exe -Recurse)
$new = @(Get-ChildItem 'src-tauri/target/release/bundle/nsis' -Filter *.exe)
if ($old.Count -ne 1 -or $new.Count -ne 1) { throw 'Expected exactly one old and new NSIS installer' }
$installDir = Join-Path $env:RUNNER_TEMP 'Golale Upgrade Test'
Install-Checked $old[0].FullName "/S /D=$installDir"
$registry = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\Golale'
$previousVersion = (Get-ItemProperty $registry).DisplayVersion
if ([version]$previousVersion -ge [version](Get-Content 'package.json' | ConvertFrom-Json).version) { throw "Baseline must be older: $previousVersion" }

# Create a real SQLite fixture at the application's data location, and retain its hash.
$dataDir = Join-Path $env:APPDATA 'com.golale.academy'
New-Item -ItemType Directory -Force $dataDir | Out-Null
$db = Join-Path $dataDir 'golale.db'
$env:GOLALE_UPGRADE_TEST_DB = $db
@'
import os, sqlite3
with sqlite3.connect(os.environ['GOLALE_UPGRADE_TEST_DB']) as db:
    db.execute('create table upgrade_probe (value text)')
    db.execute('insert into upgrade_probe values (?)', ('owner-data-must-survive',))
'@ | python -
if ($LASTEXITCODE -ne 0) { throw 'Failed to create SQLite fixture' }
$before = (Get-FileHash $db).Hash
$expectedVersion = (Get-Content 'package.json' | ConvertFrom-Json).version
# The bundler may restore/repatch its build EXE after packaging; compare the
# installed file to the actual compressed payload, not the mutable build output.
$payloadDirectory = Join-Path $env:RUNNER_TEMP 'golale-expected-payload'
& 7z x $new[0].FullName "-o$payloadDirectory" -y | Out-Null
if ($LASTEXITCODE -ne 0) { throw 'Unable to extract new NSIS payload for comparison' }
$payloads = @(Get-ChildItem $payloadDirectory -Filter golale.exe -Recurse)
if ($payloads.Count -ne 1) { throw "Expected one app payload, found $($payloads.Count)" }
$payload = $payloads[0].FullName
$expectedBinary = (Get-FileHash $payload).Hash

# Upgrade, then repair/reinstall the same version, without running an uninstaller.
foreach ($attempt in 1..2) {
  Install-Checked $new[0].FullName '/S'
  if ((Get-ItemProperty $registry).DisplayVersion -ne $expectedVersion) { throw 'Version registration was not updated' }
  if ((Get-FileHash (Join-Path $installDir 'golale.exe')).Hash -ne $expectedBinary) { throw "Installed binary differs: registered=$((Get-ItemProperty $registry).InstallLocation); expected=$expectedBinary; actual=$((Get-FileHash (Join-Path $installDir 'golale.exe')).Hash); payload=$payload; installedVersion=$((Get-Item (Join-Path $installDir 'golale.exe')).VersionInfo.ProductVersion); sourceVersion=$((Get-Item $payload).VersionInfo.ProductVersion)" }
  $desktopShortcut = Join-Path ([Environment]::GetFolderPath('Desktop')) 'Golale.lnk'
  if (-not (Test-Path $desktopShortcut)) { throw 'Desktop shortcut was not created' }
  $shell = New-Object -ComObject WScript.Shell
  if ($shell.CreateShortcut($desktopShortcut).TargetPath -ne (Join-Path $installDir 'golale.exe')) { throw 'Desktop shortcut points to wrong executable' }
  if ((Get-FileHash $db).Hash -ne $before) { throw 'Upgrade modified or deleted the SQLite database' }
}
Write-Host "PASS: $previousVersion -> $expectedVersion, same-version repair, custom install path, and unchanged SQLite data"
