[CmdletBinding()]
param(
  [string]$ApiBaseUrl = '/api',
  [string]$OutputDirectory = 'release',
  [switch]$Demo,
  [switch]$SkipTests,
  [switch]$KeepStaging
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

$projectRoot = Split-Path -Parent $PSScriptRoot
$packageJson = Get-Content -LiteralPath (Join-Path $projectRoot 'package.json') -Raw | ConvertFrom-Json
$version = [string]$packageJson.version
$mode = if ($Demo) { 'demo' } else { 'real' }
$timestamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$outputRoot = Join-Path $projectRoot $OutputDirectory
$staging = Join-Path $outputRoot ".staging-$timestamp"
$dist = Join-Path $projectRoot 'dist/build/h5'
$previousApiBase = $env:VITE_API_BASE_URL

if (-not $Demo -and [string]::IsNullOrWhiteSpace($ApiBaseUrl)) {
  throw 'ApiBaseUrl cannot be empty for a real-API build'
}
if (-not $Demo -and $ApiBaseUrl -notmatch '^(/|https?://)') {
  throw 'ApiBaseUrl must start with / or http(s)://'
}

Push-Location $projectRoot
try {
  if (-not (Test-Path -LiteralPath $outputRoot)) {
    New-Item -ItemType Directory -Path $outputRoot | Out-Null
  }
  if (Test-Path -LiteralPath $staging) {
    Remove-Item -LiteralPath $staging -Recurse -Force
  }
  New-Item -ItemType Directory -Path $staging | Out-Null

  if (-not $SkipTests) {
    Write-Host '==> npm test'
    npm test
    if ($LASTEXITCODE -ne 0) { throw "npm test failed with exit code $LASTEXITCODE" }
  }

  if ($Demo) {
    $env:VITE_API_BASE_URL = ''
    Write-Host '==> npm run build:h5:demo'
    npm run build:h5:demo
  } else {
    $env:VITE_API_BASE_URL = $ApiBaseUrl
    Write-Host "==> npm run build:h5 (VITE_API_BASE_URL=$ApiBaseUrl)"
    npm run build:h5
  }
  if ($LASTEXITCODE -ne 0) { throw "Build failed with exit code $LASTEXITCODE" }

  $indexPath = Join-Path $dist 'index.html'
  if (-not (Test-Path -LiteralPath $indexPath -PathType Leaf)) {
    throw "Missing build output: $indexPath"
  }

  Copy-Item -Path (Join-Path $dist '*') -Destination $staging -Recurse -Force

  $nginxConfig = Join-Path $projectRoot 'deploy/nginx-psych-assessment-h5.conf'
  if (Test-Path -LiteralPath $nginxConfig) {
    Copy-Item -LiteralPath $nginxConfig -Destination (Join-Path $staging 'nginx.conf.example') -Force
  }
  $deploymentDoc = Join-Path $projectRoot 'docs/deployment.md'
  if (Test-Path -LiteralPath $deploymentDoc) {
    Copy-Item -LiteralPath $deploymentDoc -Destination (Join-Path $staging 'DEPLOYMENT.md') -Force
  }
  $deviceDoc = Join-Path $projectRoot 'docs/device-acceptance.md'
  if (Test-Path -LiteralPath $deviceDoc) {
    Copy-Item -LiteralPath $deviceDoc -Destination (Join-Path $staging 'device-acceptance.md') -Force
  }

  $commit = 'unknown'
  $dirty = $true
  try {
    $commit = ((& git rev-parse --short HEAD 2>$null | Out-String).Trim())
    $dirty = [bool](& git status --porcelain)
  } catch {
    Write-Warning "Unable to read Git metadata: $($_.Exception.Message)"
  }
  if ($dirty) { Write-Warning 'The working tree is not clean; BUILD-INFO.json will record gitDirty=true.' }

  $buildInfo = [ordered]@{
    name = [string]$packageJson.name
    version = $version
    mode = $mode
    apiBaseUrl = if ($Demo) { '' } else { $ApiBaseUrl }
    builtAt = (Get-Date).ToString('o')
    gitCommit = $commit
    gitDirty = $dirty
    node = ((& node.exe --version 2>$null | Out-String).Trim())
    npm = ((& npm --version 2>$null | Out-String).Trim())
  } | ConvertTo-Json -Depth 3
  Set-Content -LiteralPath (Join-Path $staging 'BUILD-INFO.json') -Value $buildInfo -Encoding utf8

  $forbidden = Get-ChildItem -LiteralPath $staging -Recurse -Force -File | Where-Object {
    ($_.Name -eq '.env') -or ($_.Name -like '.env.*') -or ($_.Name -like '*.local') -or ($_.Extension -eq '.map') -or ($_.FullName -match '[\\/]node_modules[\\/]')
  }
  if ($forbidden) {
    throw "Forbidden files found in package: $($forbidden.FullName -join ', ')"
  }

  $checksumLines = foreach ($file in (Get-ChildItem -LiteralPath $staging -Recurse -File | Sort-Object FullName)) {
    $relative = [IO.Path]::GetRelativePath($staging, $file.FullName).Replace('\', '/')
    $hash = (Get-FileHash -LiteralPath $file.FullName -Algorithm SHA256).Hash.ToLowerInvariant()
    "$hash  $relative"
  }
  $checksumText = (($checksumLines -join "`n") + "`n")
  Set-Content -LiteralPath (Join-Path $staging 'SHA256SUMS.txt') -Value $checksumText -Encoding utf8 -NoNewline

  $zipName = "$($packageJson.name)-v$version-$mode-$timestamp.zip"
  $zipPath = Join-Path $outputRoot $zipName
  if (Test-Path -LiteralPath $zipPath) { Remove-Item -LiteralPath $zipPath -Force }
  Compress-Archive -Path (Join-Path $staging '*') -DestinationPath $zipPath -CompressionLevel Optimal

  $zipHash = (Get-FileHash -LiteralPath $zipPath -Algorithm SHA256).Hash.ToLowerInvariant()
  Set-Content -LiteralPath "$zipPath.sha256" -Value "$zipHash  $zipName`n" -Encoding utf8 -NoNewline

  $sizeKiB = [Math]::Round((Get-Item -LiteralPath $zipPath).Length / 1KB, 1)
  Write-Host ''
  Write-Host "Package: $zipPath"
  Write-Host "SHA256:  $zipHash"
  Write-Host "Size:    $sizeKiB KiB"
  Write-Host "Info:    $((Get-Content -LiteralPath (Join-Path $staging 'BUILD-INFO.json') -Raw).Trim())"
} finally {
  if (-not $KeepStaging -and (Test-Path -LiteralPath $staging)) {
    Remove-Item -LiteralPath $staging -Recurse -Force
  }
  $env:VITE_API_BASE_URL = $previousApiBase
  Pop-Location
}
