param([switch]$FrontendOnly, [switch]$NoBrowser)
$ErrorActionPreference = 'Stop'
$projectPath = $PSScriptRoot
$frontendPath = Join-Path $projectPath 'web'
$backendPath = Join-Path $projectPath 'api'
$logPath = Join-Path $projectPath '.logs'

function Find-Executable([string]$name, [string[]]$candidates) {
    $command = Get-Command $name -ErrorAction SilentlyContinue
    if ($command) { return $command.Source }
    foreach ($candidate in $candidates) {
        if (Test-Path -LiteralPath $candidate -PathType Leaf) { return $candidate }
    }
    throw "Nie znaleziono $name. Zainstaluj zaleznosc opisana w README.md."
}

$nodePath = Find-Executable 'node.exe' @('C:\Program Files\nodejs\node.exe')
$nodeVersion = [version]((& $nodePath --version).Trim().TrimStart('v'))
if ($nodeVersion -lt [version]'24.12.0') { throw 'Wymagany Node.js 24.12 lub nowszy.' }
if (!(Test-Path -LiteralPath (Join-Path $frontendPath 'node_modules/next/dist/bin/next'))) {
    $npmPath = Join-Path (Split-Path -Parent $nodePath) 'node_modules/npm/bin/npm-cli.js'
    if (!(Test-Path -LiteralPath $npmPath)) { throw 'Nie znaleziono npm obok Node.js.' }
    Write-Output 'Instalowanie bibliotek frontendu: npm ci...'
    Push-Location $frontendPath
    try {
        & $nodePath $npmPath ci --cache (Join-Path $projectPath '.cache/npm') --no-audit --no-fund
        if ($LASTEXITCODE -ne 0) { throw 'npm ci nie powiodlo sie.' }
    } finally { Pop-Location }
}
if (!(Test-Path -LiteralPath (Join-Path $frontendPath '.env.local'))) {
    'NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8080/api' | Set-Content -LiteralPath (Join-Path $frontendPath '.env.local') -Encoding utf8
}
New-Item -ItemType Directory -Path $logPath -Force | Out-Null

if (!$FrontendOnly) {
    $backendExe = Join-Path $backendPath 'bin\happy-voucher.exe'
    $listener = Get-NetTCPConnection -LocalPort 8080 -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($listener) {
        $existing = Get-Process -Id $listener.OwningProcess -ErrorAction SilentlyContinue
        if (!$existing -or $existing.Path -ne $backendExe) { throw 'Port 8080 jest zajety przez inna aplikacje.' }
        $health = Invoke-RestMethod 'http://127.0.0.1:8080/health' -TimeoutSec 3
        if ($health.status -ne 'ok') { throw 'Dzialajacy backend nie odpowiada poprawnie.' }
        $existing.Id | Set-Content (Join-Path $logPath 'backend.pid')
        Write-Output 'Backend juz dziala.'
    } else {
    $goPath = Find-Executable 'go.exe' @('C:\Program Files\Go\bin\go.exe', 'C:\Go\bin\go.exe', (Join-Path $projectPath '.tools/go/bin/go.exe'), (Join-Path $env:LOCALAPPDATA 'HappyVoucher/tools/go-1.27.4/go/bin/go.exe'))
    $gccPath = Find-Executable 'gcc.exe' @('C:\msys64\ucrt64\bin\gcc.exe', 'C:\msys64\mingw64\bin\gcc.exe', (Join-Path $env:LOCALAPPDATA 'HappyVoucher/tools/gcc-16.2.0/mingw64/bin/gcc.exe'))
    $env:PATH = (Split-Path -Parent $gccPath) + ';' + (Split-Path -Parent $goPath) + ';' + $env:PATH
    $env:CGO_ENABLED = '1'
    $env:GOTOOLCHAIN = 'local'
    $env:WEB_ORIGIN = 'http://127.0.0.1:3000'
    $env:LISTEN_ADDR = '127.0.0.1:8080'
    if (!$env:GOCACHE) { $env:GOCACHE = Join-Path $projectPath '.cache/go-build' }
    if (!$env:GOMODCACHE) { $env:GOMODCACHE = Join-Path $projectPath '.cache/go-mod' }
    $binPath = Join-Path $backendPath 'bin'
    New-Item -ItemType Directory -Path $binPath -Force | Out-Null
    Push-Location $backendPath
    try {
        Write-Output 'Przygotowanie bibliotek backendu: go mod tidy...'
        & $goPath mod tidy
        if ($LASTEXITCODE -ne 0) { throw 'go mod tidy nie powiodlo sie. Sprawdz dostep do internetu.' }
        & $goPath build -o (Join-Path $binPath 'happy-voucher.exe') ./cmd/server
        if ($LASTEXITCODE -ne 0) { throw 'Kompilacja backendu nie powiodla sie.' }
    } finally { Pop-Location }
    $backendProcess = Start-Process -FilePath (Join-Path $binPath 'happy-voucher.exe') -WorkingDirectory $backendPath -WindowStyle Hidden -RedirectStandardOutput (Join-Path $logPath 'backend.log') -RedirectStandardError (Join-Path $logPath 'backend-error.log') -PassThru
    $backendProcess.Id | Set-Content (Join-Path $logPath 'backend.pid')
    $healthy = $false
    for ($attempt = 0; $attempt -lt 20; $attempt++) {
        $backendProcess.Refresh()
        if ($backendProcess.HasExited) { throw 'Backend zakonczyl prace. Sprawdz .logs/backend-error.log.' }
        try {
            $health = Invoke-RestMethod 'http://127.0.0.1:8080/health' -TimeoutSec 1
            if ($health.status -eq 'ok') { $healthy = $true; break }
        } catch { Start-Sleep -Milliseconds 250 }
    }
    if (!$healthy) { throw 'Backend nie odpowiedzial na /health. Sprawdz logi.' }
    Write-Output 'API: http://127.0.0.1:8080/health'
    }
}

$listener = Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
if ($listener) {
    $existing = Get-CimInstance Win32_Process -Filter "ProcessId = $($listener.OwningProcess)" -ErrorAction SilentlyContinue
    if (!$existing -or !$existing.CommandLine -or !$existing.CommandLine.Contains($frontendPath)) { throw 'Port 3000 jest zajety przez inna aplikacje.' }
    $listener.OwningProcess | Set-Content (Join-Path $logPath 'frontend.pid')
    Write-Output 'Frontend juz dziala.'
} else {
    $nextPath = Join-Path $frontendPath 'node_modules/next/dist/bin/next'
    $arguments = '"' + $nextPath + '" dev --webpack --hostname 127.0.0.1 --port 3000'
    $frontendProcess = Start-Process -FilePath $nodePath -ArgumentList $arguments -WorkingDirectory $frontendPath -WindowStyle Hidden -RedirectStandardOutput (Join-Path $logPath 'frontend.log') -RedirectStandardError (Join-Path $logPath 'frontend-error.log') -PassThru
    $frontendProcess.Id | Set-Content (Join-Path $logPath 'frontend.pid')
    Write-Output "Frontend PID: $($frontendProcess.Id)"
}
Write-Output 'Strona: http://127.0.0.1:3000/'
Write-Output 'Panel: http://127.0.0.1:3000/admin'
if ($FrontendOnly) { Write-Warning 'Uruchomiono tylko frontend. Dane API wymagaja dzialajacego backendu.' }

# Browser tabs open only after both pages respond, for BAT and direct PS use.
$processId = [int](Get-Content -LiteralPath (Join-Path $logPath 'frontend.pid') -Raw).Trim()
foreach ($url in @('http://127.0.0.1:3000/', 'http://127.0.0.1:3000/admin')) {
    $ready = $false
    $deadline = [DateTime]::UtcNow.AddSeconds(90)
    do {
        $process = Get-Process -Id $processId -ErrorAction SilentlyContinue
        if (!$process) { throw 'Frontend zakonczyl prace. Sprawdz .logs/frontend-error.log.' }
        try {
            $response = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 2
            if ($response.StatusCode -eq 200) { $ready = $true; break }
        } catch { Start-Sleep -Milliseconds 300 }
    } while ([DateTime]::UtcNow -lt $deadline)
    if (!$ready) { throw "Strona $url nie odpowiedziala na czas. Sprawdz logi." }
}
if (!$NoBrowser) {
    Start-Process -FilePath 'http://127.0.0.1:3000/'
    Start-Process -FilePath 'http://127.0.0.1:3000/admin'
}
