param([ValidateSet('all','frontend','check','extract')][string]$Mode = 'all')
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'

function Find-Tool([string]$name, [string[]]$candidates) {
    foreach ($candidate in $candidates) {
        if ($candidate -and (Test-Path -LiteralPath $candidate -PathType Leaf)) { return $candidate }
    }
    $command = Get-Command $name -ErrorAction SilentlyContinue
    if ($command) { return $command.Source }
    return $null
}

# No tool installers are downloaded. Use installed tools or copies prepared
# by an earlier run; npm and Go handle application libraries themselves.
function Require-Node {
    $candidates = @('C:\Program Files\nodejs\node.exe')
    if (Test-Path -LiteralPath $script:toolsPath) {
        foreach ($folder in Get-ChildItem -LiteralPath $script:toolsPath -Directory -Filter 'node-*') {
            $candidates += Join-Path $folder.FullName ($folder.Name + '/node.exe')
        }
    }
    $binary = Find-Tool 'node.exe' $candidates
    if (!$binary) { throw 'Brak Node.js. Ten launcher nie pobiera instalatorow narzedzi. Wymagany Node.js 24.12 lub nowszy.' }
    $version = & $binary --version
    if ($LASTEXITCODE -ne 0 -or [version]($version.Trim().TrimStart('v')) -lt [version]'24.12.0') { throw 'Wymagany Node.js 24.12 lub nowszy.' }
    return $binary
}

function Require-Go {
    $binary = Find-Tool 'go.exe' @((Join-Path $script:toolsPath 'go-1.27.4/go/bin/go.exe'), 'C:\Program Files\Go\bin\go.exe', 'C:\Go\bin\go.exe')
    if (!$binary) { throw 'Brak Go. Backend jest napisany w Go i wymaga Go 1.27.4 lub nowszego. npm instaluje biblioteki frontendu.' }
    $version = & $binary version
    if ($LASTEXITCODE -ne 0 -or $version -notmatch 'go(\d+\.\d+(?:\.\d+)?)' -or [version]$Matches[1] -lt [version]'1.27.4') { throw 'Wymagany Go 1.27.4 lub nowszy.' }
    return $binary
}

function Require-Gcc {
    $binary = Find-Tool 'gcc.exe' @((Join-Path $script:toolsPath 'gcc-16.2.0/mingw64/bin/gcc.exe'), 'C:\msys64\ucrt64\bin\gcc.exe', 'C:\msys64\mingw64\bin\gcc.exe')
    if (!$binary) { throw 'Brak GCC wymaganego przez SQLite/CGO. Ten launcher nie pobiera instalatorow narzedzi.' }
    return $binary
}

function Get-Project {
    $lines = [IO.File]::ReadAllLines($env:HV_LAUNCHER)
    $index = [Array]::IndexOf($lines, '# HAPPY_VOUCHER_PACKAGE')
    if ($index -lt 0) { throw 'Brak projektu wewnatrz pliku. Uruchom wygenerowany HappyVoucher.bat.' }
    $hash = $env:HV_PACKAGE_SHA256
    if ($hash -notmatch '^[a-f0-9]{64}$') { throw 'Uszkodzona paczka projektu.' }
    $destination = Join-Path $script:installPath ('releases/' + $hash.Substring(0, 12))
    $marker = Join-Path $destination 'package.complete'
    if (!(Test-Path -LiteralPath $marker)) {
        Write-Host 'Rozpakowywanie projektu zawartego w pliku BAT...'
        $bytes = [Convert]::FromBase64String(($lines[($index + 1)..($lines.Length - 1)] -join ''))
        $sha = [Security.Cryptography.SHA256]::Create()
        try { $actual = ([BitConverter]::ToString($sha.ComputeHash($bytes))).Replace('-', '').ToLowerInvariant() }
        finally { $sha.Dispose() }
        if ($actual -ne $hash) { throw 'Paczka projektu jest uszkodzona (SHA256).' }
        $archive = Join-Path $script:cachePath ('project-' + $hash.Substring(0, 12) + '.zip')
        [IO.File]::WriteAllBytes($archive, $bytes)
        Expand-Archive -LiteralPath $archive -DestinationPath $destination -Force
        if (!(Test-Path -LiteralPath (Join-Path $destination 'web/package.json')) -or !(Test-Path -LiteralPath (Join-Path $destination 'api/go.mod')) -or !(Test-Path -LiteralPath (Join-Path $destination 'start.ps1'))) { throw 'Niekompletna paczka projektu.' }
        $hash | Set-Content -LiteralPath $marker -Encoding ascii
    }
    return $destination
}

function Wait-Frontend([string]$projectPath, [string]$url = 'http://127.0.0.1:3000/admin') {
    $pidFile = Join-Path $projectPath '.logs/frontend.pid'
    if (!(Test-Path -LiteralPath $pidFile)) { throw 'Nie znaleziono procesu frontendu. Sprawdz logi projektu.' }
    $process = Get-Process -Id ([int](Get-Content -LiteralPath $pidFile -Raw).Trim()) -ErrorAction SilentlyContinue
    if (!$process) { throw 'Frontend nie dziala. Sprawdz .logs/frontend-error.log w katalogu projektu.' }
    $deadline = [DateTime]::UtcNow.AddSeconds(90)
    do {
        $process.Refresh()
        if ($process.HasExited) { throw 'Frontend zakonczyl prace. Sprawdz .logs/frontend-error.log w katalogu projektu.' }
        try {
            $response = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 2
            if ($response.StatusCode -eq 200) { return }
        } catch { Start-Sleep -Milliseconds 300 }
    } while ([DateTime]::UtcNow -lt $deadline)
    throw 'Frontend nie odpowiedzial na czas. Sprawdz logi w katalogu projektu.'
}

# Upgrade only processes belonging to older releases of this same package.
# Never stop a process just because it occupies a port.
function Stop-OlderRelease([string]$currentProject) {
    $root = [IO.Path]::GetFullPath((Join-Path $script:installPath 'releases')) + '\'
    foreach ($release in Get-ChildItem -LiteralPath $root -Directory) {
        $path = [IO.Path]::GetFullPath($release.FullName)
        if ($path -eq [IO.Path]::GetFullPath($currentProject)) { continue }
        if (!$path.StartsWith($root, [StringComparison]::OrdinalIgnoreCase)) { throw 'Nieprawidlowa sciezka wydania.' }
        $services = @('frontend')
        if ($Mode -ne 'frontend') { $services += 'backend' }
        foreach ($service in $services) {
            $pidFile = Join-Path $path ".logs/$service.pid"
            if (!(Test-Path -LiteralPath $pidFile)) { continue }
            $serviceId = 0
            if (![int]::TryParse((Get-Content -LiteralPath $pidFile -Raw).Trim(), [ref]$serviceId)) { continue }
            $process = Get-Process -Id $serviceId -ErrorAction SilentlyContinue
            if (!$process) { continue }
            if ($service -eq 'backend') {
                if ($process.Path -ne (Join-Path $path 'api/bin/happy-voucher.exe')) { continue }
            } else {
                $details = Get-CimInstance Win32_Process -Filter "ProcessId = $serviceId" -ErrorAction SilentlyContinue
                if (!$details -or !$details.CommandLine -or !$details.CommandLine.Contains((Join-Path $path 'web')) -or [IO.Path]::GetFileName($process.Path) -ne 'node.exe') { continue }
                for ($depth = 0; $depth -lt 8; $depth++) {
                    $parent = Get-CimInstance Win32_Process -Filter "ProcessId = $($details.ParentProcessId)" -ErrorAction SilentlyContinue
                    if (!$parent -or $parent.Name -ne 'node.exe' -or !$parent.CommandLine -or !$parent.CommandLine.Contains((Join-Path $path 'web'))) { break }
                    $serviceId = [int]$parent.ProcessId
                    $details = $parent
                }
            }
            Write-Host "Zatrzymywanie poprzedniego wydania: $service..."
            & "$env:SystemRoot/System32/taskkill.exe" /PID $serviceId /T /F | Out-Null
        }
    }
}

try {
    if (![Environment]::Is64BitOperatingSystem -or $env:PROCESSOR_ARCHITECTURE -eq 'ARM64') { throw 'Ta paczka wymaga 64-bitowego Windows na procesorze Intel lub AMD.' }
    $script:installPath = if ($env:HV_INSTALL_ROOT) { [IO.Path]::GetFullPath($env:HV_INSTALL_ROOT) } else { Join-Path $env:LOCALAPPDATA 'HappyVoucher' }
    $script:toolsPath = Join-Path $script:installPath 'tools'
    $script:cachePath = Join-Path $script:installPath 'cache'
    foreach ($folder in @($script:cachePath, $script:toolsPath)) { New-Item -ItemType Directory -Path $folder -Force | Out-Null }
    $projectPath = Get-Project
    Write-Host "Projekt: $projectPath"
    if ($Mode -eq 'extract') { Write-Host 'Projekt rozpakowany. Nie pobierano ani nie uruchamiano narzedzi.'; exit 0 }
    if ($Mode -eq 'check') {
        foreach ($tool in @('Node', 'Go', 'Gcc')) {
            try { $found = & ('Require-' + $tool); Write-Host "$tool : $found" }
            catch { Write-Host "$tool : $($_.Exception.Message)" }
        }
        Write-Host 'Odczyt pliku i paczki projektu: OK'
        exit 0
    }
    $env:GOTOOLCHAIN = 'local'
    $nodePath = Require-Node
    $env:PATH = (Split-Path -Parent $nodePath) + ';' + $env:PATH
    if ($Mode -ne 'frontend') {
        $goPath = Require-Go
        $gccPath = Require-Gcc
        $env:PATH = (Split-Path -Parent $gccPath) + ';' + (Split-Path -Parent $goPath) + ';' + $env:PATH
    }
    $frontendPath = Join-Path $projectPath 'web'
    if (!(Test-Path -LiteralPath (Join-Path $frontendPath 'node_modules/next/dist/bin/next'))) {
        Write-Host 'Instalowanie zaleznosci frontendu...'
        $npm = Join-Path (Split-Path -Parent $nodePath) 'node_modules/npm/bin/npm-cli.js'
        if (!(Test-Path -LiteralPath $npm)) { throw 'Ta instalacja Node.js nie zawiera npm.' }
        Push-Location $frontendPath
        try {
            & $nodePath $npm ci --cache (Join-Path $script:cachePath 'npm') --no-audit --no-fund
            if ($LASTEXITCODE -ne 0) { throw 'Nie udalo sie zainstalowac zaleznosci npm. Sprawdz internet i uruchom plik ponownie.' }
        } finally { Pop-Location }
    }
    $env:GOCACHE = Join-Path $script:cachePath 'go-build'
    $env:GOMODCACHE = Join-Path $script:cachePath 'go-mod'
    if (!(Test-Path -LiteralPath $env:GOMODCACHE)) {
        $releasesPath = Join-Path $script:installPath 'releases'
        foreach ($release in Get-ChildItem -LiteralPath $releasesPath -Directory) {
            $existingCache = Join-Path $release.FullName '.cache/go-mod'
            if (Test-Path -LiteralPath $existingCache) { $env:GOMODCACHE = $existingCache; break }
        }
    }
    Stop-OlderRelease $projectPath
    if ($Mode -eq 'frontend') { & (Join-Path $projectPath 'start.ps1') -FrontendOnly -NoBrowser }
    else {
        $env:DATABASE_PATH = Join-Path $script:installPath 'data/happy-voucher.db'
        & (Join-Path $projectPath 'start.ps1') -NoBrowser
    }
    Wait-Frontend $projectPath
    Wait-Frontend $projectPath 'http://127.0.0.1:3000/'
    Write-Host ''
    Write-Host 'Happy-Voucher odpowiada. Panel: http://127.0.0.1:3000/admin' -ForegroundColor Green
    Write-Host 'Logowanie nadal wymaga uprawnionego konta Firebase.'
    if (!$env:HV_NO_BROWSER) {
        Start-Process -FilePath 'http://127.0.0.1:3000/'
        Start-Process -FilePath 'http://127.0.0.1:3000/admin'
    }
    exit 0
} catch {
    Write-Host ''
    Write-Host $_.Exception.Message -ForegroundColor Red
    exit 1
}
