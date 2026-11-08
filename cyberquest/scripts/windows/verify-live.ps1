<#
.SYNOPSIS
    Verifica API-ul, importul before/after si guardrail-ul, fara scanare Nmap.

.DESCRIPTION
    Porneste propria instanta pe loopback, implicit pe portul 18080, cu baza,
    pairing.key, iesiri Nmap si loguri temporare. Nu foloseste profilul dev sau
    adaptorul mock si nu modifica data\cyberquest.db in modul implicit.
    Necesita JDK 21, app\target\cyberquest.jar si engine\target\classes.

.PARAMETER UseCurrentDb
    Exceptie explicita: foloseste baza curenta; cheia ramane temporara. Cere introducerea exacta
    a textului USE CURRENT DB; nu exista optiune Force. Refuza o aplicatie
    CyberQuest deja pornita, o baza ocupata sau scanari ramase running.
    Importurile raman in istoric. Necesita un python.exe real pentru citirea SQLite.

.EXAMPLE
    powershell -NoProfile -ExecutionPolicy Bypass -File scripts\windows\verify-live.ps1
#>
[CmdletBinding()]
param(
    [ValidateRange(1024, 65535)]
    [int]$Port = 18080,
    [ValidateRange(15, 600)]
    [int]$StartupTimeoutSeconds = 90,
    [switch]$UseCurrentDb
)

Set-StrictMode -Version 2.0
$ErrorActionPreference = 'Stop'
$repo = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..\..')).Path
$appProcess = $null
$client = $null
$tempDirectory = $null
$stdout = $null
$stderr = $null
$exitCode = 1
$canClean = $true

function Find-Java {
    $candidates = @()
    foreach ($jdk in @($env:JAVA_HOME,
        [Environment]::GetEnvironmentVariable('JAVA_HOME', 'User'),
        [Environment]::GetEnvironmentVariable('JAVA_HOME', 'Machine'))) {
        if ($jdk) { $candidates += (Join-Path $jdk 'bin\java.exe') }
    }
    $candidates += @(Get-Command java.exe -CommandType Application -ErrorAction SilentlyContinue |
        Select-Object -ExpandProperty Source)
    foreach ($candidate in ($candidates | Select-Object -Unique)) {
        if (-not (Test-Path -LiteralPath $candidate -PathType Leaf)) { continue }
        # java -version writes to stderr; capture both streams without treating it as a failure.
        $previous = $ErrorActionPreference
        $ErrorActionPreference = 'Continue'
        try { $version = (& $candidate -version 2>&1 | Out-String) }
        finally { $ErrorActionPreference = $previous }
        if ($LASTEXITCODE -eq 0 -and $version -match 'version "21\.') { return $candidate }
    }
    throw 'JDK 21 negasit. Seteaza JAVA_HOME (terminal, User sau Machine), apoi ruleaza din nou.'
}

function Assert-CurrentDbAvailable {
    param([string]$Database, [switch]$SkipScanCheck)
    if (-not (Test-Path -LiteralPath $Database -PathType Leaf)) {
        throw "-UseCurrentDb cere o baza existenta: $Database"
    }
    $javaProcesses = @(Get-CimInstance Win32_Process -Filter "Name='java.exe' OR Name='javaw.exe'")
    foreach ($candidate in $javaProcesses) {
        if (-not $candidate.CommandLine -or $candidate.CommandLine -match '(?i)cyberquest|spring-boot:run') {
            throw "-UseCurrentDb refuzat: opreste aplicatia Java/CyberQuest (PID $($candidate.ProcessId)); nu pot exclude accesul simultan la baza."
        }
    }
    $handle = $null
    try {
        $handle = [IO.File]::Open($Database, [IO.FileMode]::Open, [IO.FileAccess]::Read, [IO.FileShare]::None)
    } catch {
        throw '-UseCurrentDb refuzat: baza este ocupata sau nu poate fi citita exclusiv. Opreste aplicatia curenta.'
    } finally {
        if ($handle) { $handle.Dispose() }
    }
    if ($SkipScanCheck) { return }
    $python = Get-Command python.exe -CommandType Application -ErrorAction SilentlyContinue |
        Where-Object { $_.Source -notlike '*\WindowsApps\*' } | Select-Object -First 1
    if (-not $python) {
        throw '-UseCurrentDb cere python.exe real in PATH, nu python3 sau aliasul Microsoft Store.'
    }
    $query = 'import pathlib,sqlite3,sys; c=sqlite3.connect(pathlib.Path(sys.argv[1]).resolve().as_uri()+"?mode=ro",uri=True); print(c.execute("SELECT COUNT(*) FROM scans WHERE status=''running''").fetchone()[0]); c.close()'
    # Send Python source on stdin: Windows PowerShell's native -c quoting can strip quotes.
    $count = $query | & $python.Source '-I' '-' $Database
    if ($LASTEXITCODE -ne 0 -or "$count" -notmatch '^\d+$') {
        throw '-UseCurrentDb refuzat: verificarea SQLite read-only nu a reusit.'
    }
    if ([long]$count -ne 0) {
        throw '-UseCurrentDb refuzat: exista scanari running. Rezolva-le prin fluxul normal al aplicatiei inainte de verificare.'
    }
}

function Get-ApiJson {
    param([string]$Path)
    $response = $client.GetAsync($baseUrl + $Path).GetAwaiter().GetResult()
    try {
        $body = $response.Content.ReadAsStringAsync().GetAwaiter().GetResult()
        if (-not $response.IsSuccessStatusCode) {
            throw "GET $Path -> HTTP $([int]$response.StatusCode): $body"
        }
        return ($body | ConvertFrom-Json)
    } finally { $response.Dispose() }
}

function Import-Fixture {
    param([string]$Fixture)
    $multipart = New-Object System.Net.Http.MultipartFormDataContent
    $response = $null
    try {
        $bytes = [IO.File]::ReadAllBytes($Fixture)
        $part = New-Object System.Net.Http.ByteArrayContent -ArgumentList (,$bytes)
        $part.Headers.ContentType = New-Object System.Net.Http.Headers.MediaTypeHeaderValue('application/xml')
        $multipart.Add($part, 'file', [IO.Path]::GetFileName($Fixture))
        $response = $client.PostAsync($baseUrl + '/api/scans/import', $multipart).GetAwaiter().GetResult()
        $body = $response.Content.ReadAsStringAsync().GetAwaiter().GetResult()
        if ([int]$response.StatusCode -ne 201) {
            throw "Import $Fixture -> HTTP $([int]$response.StatusCode): $body"
        }
        $scan = $body | ConvertFrom-Json
        if ($scan.status -cne 'done' -or [long]$scan.scan_id -le 0) {
            throw "Importul nu a produs o scanare done cu ID valid: $body"
        }
        return $scan
    } finally {
        if ($response) { $response.Dispose() }
        $multipart.Dispose()
    }
}

$checks = New-Object System.Collections.Generic.List[object]

function Add-Check {
    param([string]$Name, [bool]$Passed, [string]$Detail)
    $checks.Add([pscustomobject]@{ Verificare = $Name; Rezultat = $(if ($Passed) { 'PASS' } else { 'FAIL' }); Detaliu = $Detail })
}

function Test-Equal {
    param([string]$Name, $Expected, $Actual)
    Add-Check $Name ("$Expected" -ceq "$Actual") "asteptat $Expected, primit $Actual"
}

# guard-check offline (GuardCheckCommand: exit 0 = permis, 2 = refuzat; prima linie "ALLOWED OK" / "DENIED <cod>").
function Test-GuardCase {
    param([string]$Label, [string]$ExpectedLine, [int]$ExpectedExit, [string[]]$Arguments)
    $previous = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    try {
        $output = @(& $java '-Dfile.encoding=UTF-8' '-cp' $engineClasses `
            'ro.cyberquest.engine.guard.GuardCheckCommand' @Arguments 2>&1 | ForEach-Object { "$_" })
        $code = $LASTEXITCODE
    } finally { $ErrorActionPreference = $previous }
    $first = if ($output.Count -gt 0) { $output[0] } else { '' }
    Add-Check "guard: $Label" ($code -eq $ExpectedExit -and $first -ceq $ExpectedLine) `
        "asteptat '$ExpectedLine' (exit $ExpectedExit), primit '$first' (exit $code)"
}

try {
    if ($Port -in @(8080, 8765, 5174)) {
        throw 'Alege un port separat de 8080/8765/5174, de exemplu -Port 18080.'
    }
    $jar = Join-Path $repo 'app\target\cyberquest.jar'
    $engineClasses = Join-Path $repo 'engine\target\classes'
    foreach ($required in @($jar, (Join-Path $engineClasses 'ro\cyberquest\engine\guard\GuardCheckCommand.class'))) {
        if (-not (Test-Path -LiteralPath $required -PathType Leaf)) {
            throw "Lipseste $required. Construieste mai intai cu scripts\windows\run.cmd sau .\mvnw.cmd -DskipTests package, apoi opreste instanta de verificat."
        }
    }
    $beforeFixture = Join-Path $repo 'lab\before.xml'
    $afterFixture = Join-Path $repo 'lab\after.xml'
    foreach ($fixture in @($beforeFixture, $afterFixture)) {
        if (-not (Test-Path -LiteralPath $fixture -PathType Leaf)) { throw "Lipseste captura: $fixture" }
    }
    $java = Find-Java

    # Guardrail-ul offline nu depinde de instanta pornita mai jos: ruleaza mereu.
    # Echipa ca in aplicatie: CYBERQUEST_TEAM_NAME suprascrie cyberquest.team-name (implicit devspark).
    $team = if ($env:CYBERQUEST_TEAM_NAME) { $env:CYBERQUEST_TEAM_NAME } else { 'devspark' }
    $expectedSsid = "RSH-$team"
    $context = @('--subnet', '172.20.10.0/28', '--ssid', $expectedSsid, '--team', $team)
    Test-GuardCase 'tinta valida 172.20.10.4' 'ALLOWED OK' 0 (@('172.20.10.4') + $context + @('--confirm'))
    Test-GuardCase 'IP public 8.8.8.8' 'DENIED PUBLIC_IP' 2 (@('8.8.8.8') + $context + @('--confirm'))
    Test-GuardCase 'retea privata din afara 192.168.50.10' 'DENIED OUT_OF_SCOPE' 2 (@('192.168.50.10') + $context + @('--confirm'))
    Test-GuardCase '/24 fata de subreteaua /28' 'DENIED OUT_OF_SCOPE' 2 (@('172.20.10.0/24') + $context + @('--confirm'))
    Test-GuardCase 'fara confirmare' 'DENIED CONFIRM_REQUIRED' 2 (@('172.20.10.4') + $context)
    Test-GuardCase 'SSID gresit RSH-12' 'DENIED NOT_TEAM_HOTSPOT' 2 @('172.20.10.4', '--subnet', '172.20.10.0/28', '--ssid', 'RSH-12', '--team', $team, '--confirm')

    # Probe the chosen port; never attach to or stop an existing listener.
    $probe = New-Object System.Net.Sockets.TcpListener([Net.IPAddress]::Loopback, $Port)
    try { $probe.Start() }
    catch { throw "Portul $Port este ocupat sau indisponibil. Alege alt -Port; niciun proces nu a fost oprit." }
    finally { $probe.Stop() }

    $currentDb = Join-Path $repo 'data\cyberquest.db'
    if ($UseCurrentDb) {
        Assert-CurrentDbAvailable $currentDb -SkipScanCheck
        Write-Warning '-UseCurrentDb va adauga doua scanari si notificari in istoricul real. Cheia de pairing ramane temporara.'
        try { $confirmation = Read-Host 'Pentru a continua scrie exact USE CURRENT DB' }
        catch { throw '-UseCurrentDb necesita confirmare interactiva explicita; nu poate fi confirmat automat.' }
        if ($confirmation -cne 'USE CURRENT DB') { throw 'Confirmarea lipseste sau este diferita. Baza curenta nu a fost modificata.' }
        # Recheck after the prompt, immediately before starting our process.
        Assert-CurrentDbAvailable $currentDb
    }

    $tempRoot = [IO.Path]::GetFullPath([IO.Path]::GetTempPath())
    $tempDirectory = Join-Path $tempRoot ('cyberquest-verify-' + [Guid]::NewGuid().ToString('N'))
    $tempDirectory = (New-Item -ItemType Directory -Path $tempDirectory).FullName
    $createdDirectory = [IO.Path]::GetFullPath($tempDirectory)
    $database = Join-Path $tempDirectory 'cyberquest.db'
    $pairingKey = Join-Path $tempDirectory 'pairing.key'
    if ($UseCurrentDb) {
        $database = $currentDb
    }
    $stdout = Join-Path $tempDirectory 'app.stdout.log'
    $stderr = Join-Path $tempDirectory 'app.stderr.log'
    $baseUrl = "http://127.0.0.1:$Port"
    Add-Type -AssemblyName System.Net.Http
    $handler = New-Object System.Net.Http.HttpClientHandler
    $handler.UseProxy = $false
    $client = New-Object System.Net.Http.HttpClient -ArgumentList $handler
    $client.Timeout = [TimeSpan]::FromSeconds(15)
    $client.DefaultRequestHeaders.Add('X-CyberQuest-Confirm', '1')
    $javaArguments = @('-Dfile.encoding=UTF-8', '-jar', $jar,
        '--server.address=127.0.0.1', "--server.port=$Port", '--spring.profiles.active=verify',
        "--spring.datasource.url=jdbc:sqlite:$database`?foreign_keys=on&journal_mode=WAL&busy_timeout=5000",
        "--cyberquest.pairing.key-file=$pairingKey",
        "--cyberquest.nmap.output-dir=$(Join-Path $tempDirectory 'live-scans')",
        "--cyberquest.content-dir=$(Join-Path $repo 'content')",
        '--cyberquest.network.adapter=auto')
    # Start-Process joins ArgumentList on Windows. Quote each Java argument, including paths with spaces.
    $quotedArguments = ($javaArguments | ForEach-Object { '"' + $_ + '"' }) -join ' '
    Write-Output "Instanta separata: $baseUrl; baza: $database"
    $appProcess = Start-Process -FilePath $java -ArgumentList $quotedArguments -WorkingDirectory $repo `
        -WindowStyle Hidden -RedirectStandardOutput $stdout -RedirectStandardError $stderr -PassThru
    $deadline = [DateTime]::UtcNow.AddSeconds($StartupTimeoutSeconds)
    $network = $null
    $lastReadinessError = 'niciun listener propriu'
    while ([DateTime]::UtcNow -lt $deadline) {
        $appProcess.Refresh()
        if ($appProcess.HasExited) { throw "Instanta proprie s-a oprit: exit $($appProcess.ExitCode)." }
        try {
            $listeners = @(Get-NetTCPConnection -State Listen -ErrorAction Stop |
                Where-Object { $_.LocalPort -eq $Port })
        } catch {
            throw "Nu pot verifica proprietarul portului $Port prin Get-NetTCPConnection: $($_.Exception.Message)"
        }
        if ($listeners.Count -gt 0) {
            $foreign = @($listeners | Where-Object { $_.OwningProcess -ne $appProcess.Id })
            if ($foreign.Count -gt 0) { throw "Portul $Port a fost ocupat de alt proces; nu trimit cereri catre el." }
            try { $network = Get-ApiJson '/api/network/info'; break }
            catch { $lastReadinessError = $_.Exception.Message }
        }
        Start-Sleep -Milliseconds 500
    }
    if (-not $network) { throw "Instanta proprie nu a devenit gata in $StartupTimeoutSeconds secunde: $lastReadinessError" }
    $hasFields = $null -ne $network.PSObject.Properties['subnet'] -and $null -ne $network.PSObject.Properties['is_team_hotspot']
    Add-Check 'GET /api/network/info (adaptor real)' $hasFields ("subnet=$($network.subnet), ssid=$($network.ssid), " +
        "is_team_hotspot=$($network.is_team_hotspot), expected_ssid=$($network.expected_ssid)")
    Test-Equal 'network/info: expected_ssid' $expectedSsid $network.expected_ssid
    if (-not $network.is_team_hotspot) {
        Write-Warning 'Reteaua activa nu este hotspot-ul echipei; scanarea live ar fi refuzata. Verificarea continua cu importuri offline.'
    }

    $before = Import-Fixture $beforeFixture
    $after = Import-Fixture $afterFixture
    Test-Equal "import lab\before.xml (scan $($before.scan_id)): scor" 0 $before.network_score
    Test-Equal "import lab\after.xml (scan $($after.scan_id)): scor" 55 $after.network_score
    $comparison = Get-ApiJson "/api/scans/$($before.scan_id)/compare/$($after.scan_id)"
    Test-Equal 'compare: score_before -> score_after' '0 -> 55' "$($comparison.score_before) -> $($comparison.score_after)"
    Test-Equal 'compare: score_trend' 'up' $comparison.score_trend
    Test-Equal 'compare: findings_resolved' 5 @($comparison.findings_resolved).Count
    Test-Equal 'compare: findings_new' 0 @($comparison.findings_new).Count
    Test-Equal 'compare: findings_unverified' 0 @($comparison.findings_unverified).Count
} catch {
    Add-Check 'executie' $false $_.Exception.Message
    Write-Error ("VERIFY FAILED: " + $_.Exception.Message) -ErrorAction Continue
    foreach ($log in @($stdout, $stderr)) {
        if ($log -and (Test-Path -LiteralPath $log)) {
            Write-Output "Ultimele linii din ${log}:"
            Get-Content -LiteralPath $log -Tail 60
        }
    }
} finally {
    if ($client) { $client.Dispose() }
    if ($appProcess) {
        try {
            if (-not $appProcess.HasExited) {
                $appProcess.Kill()
                if (-not $appProcess.WaitForExit(10000)) { throw 'Procesul propriu nu s-a oprit in 10 secunde.' }
            }
            $appProcess.Dispose()
        } catch {
            Write-Warning "Nu pot opri instanta proprie: $($_.Exception.Message). Pastrez fisierele din $tempDirectory."
            $canClean = $false
            $exitCode = 1
        }
    }
    if ($canClean -and $tempDirectory -and (Test-Path -LiteralPath $tempDirectory)) {
        try {
            $resolved = (Resolve-Path -LiteralPath $tempDirectory).Path
            $rootPrefix = [IO.Path]::GetFullPath([IO.Path]::GetTempPath()).TrimEnd('\') + '\'
            if ($resolved -cne $createdDirectory -or
                -not $resolved.StartsWith($rootPrefix, [StringComparison]::OrdinalIgnoreCase) -or
                [IO.Path]::GetFileName($resolved) -notmatch '^cyberquest-verify-[a-f0-9]{32}$') {
                throw 'Directorul temporar nu mai corespunde celui creat; nu sterg nimic.'
            }
            Remove-Item -LiteralPath $resolved -Recurse -Force
        } catch { Write-Warning "Nu pot curata directorul temporar: $($_.Exception.Message)"; $canClean = $false }
    }
}

Write-Output ''
$checks | Format-Table Verificare, Rezultat, Detaliu -AutoSize -Wrap | Out-String -Width 200 | Write-Output
$failed = @($checks | Where-Object { $_.Rezultat -eq 'FAIL' }).Count
$passed = @($checks | Where-Object { $_.Rezultat -eq 'PASS' }).Count
if ($checks.Count -gt 0 -and $failed -eq 0 -and $canClean) {
    Write-Output "VERIFY SUCCESS: $passed PASS, 0 FAIL. Nu a fost pornita nicio scanare Nmap."
    $exitCode = 0
} else {
    Write-Output "VERIFY FAILED: $passed PASS, $failed FAIL."
    $exitCode = 1
}
exit $exitCode
