<#
.SYNOPSIS
    CyberQuest - verificare READ-ONLY a mediului Windows (laptopul principal pentru test, scanare live si demo).

.DESCRIPTION
    Nu instaleaza nimic, nu modifica nimic si nu scaneaza nimic. Citeste doar:
    Java 21 / JAVA_HOME, Node 22, Git + Git Bash, Python, nmap + Npcap, administrator, Docker (optional),
    gitleaks, reteaua activa (SSID, subretea, gateway), VPN, porturile 8080 / 8765 / 5174 si proprietarul
    lui data\pairing.key. Pentru fiecare lipsa afiseaza comanda winget (o rulezi tu).

    Cod de iesire: 0 daca nu exista nicio problema de tip LIPSA, 1 altfel.

.PARAMETER TeamName
    Numele echipei (cyberquest.team-name). Hotspot-ul acceptat este exact "RSH-" + TeamName.

.EXAMPLE
    powershell -NoProfile -ExecutionPolicy Bypass -File scripts\windows\check-env.ps1
#>
[CmdletBinding()]
param(
    # Ca aplicatia: CYBERQUEST_TEAM_NAME suprascrie cyberquest.team-name (implicit devspark).
    [string]$TeamName = $(if ($env:CYBERQUEST_TEAM_NAME) { $env:CYBERQUEST_TEAM_NAME } else { 'devspark' })
)

$ErrorActionPreference = 'Continue'
$repo = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$results = New-Object System.Collections.Generic.List[object]

function Add-Result {
    param([string]$Area, [string]$Status, [string]$Detail, [string]$NeededFor, [string]$Fix)
    $results.Add([pscustomobject]@{
        Zona = $Area; Stare = $Status; Detaliu = $Detail; Pentru = $NeededFor; Remediere = $Fix
    })
}

function Find-Exe {
    param([string]$Name, [string[]]$Candidates)
    foreach ($c in $Candidates) {
        if ($c -and (Test-Path -LiteralPath $c -PathType Leaf)) { return $c }
    }
    $cmd = Get-Command $Name -CommandType Application -ErrorAction SilentlyContinue |
        Where-Object { $_.Source -notlike '*\WindowsApps\*' } | Select-Object -First 1
    if ($cmd) { return $cmd.Source }
    return $null
}

function Invoke-Text {
    param([string]$Exe, [string[]]$Arguments)
    try {
        $out = & $Exe @Arguments 2>&1 | ForEach-Object { "$_" }
        return ($out -join "`n")
    } catch {
        return ''
    }
}

# ---------------------------------------------------------------- Java 21 si JAVA_HOME
$machineJavaHome = [Environment]::GetEnvironmentVariable('JAVA_HOME', 'Machine')
$userJavaHome = [Environment]::GetEnvironmentVariable('JAVA_HOME', 'User')
$javaHome = $env:JAVA_HOME
if ($javaHome) {
    if (Test-Path -LiteralPath (Join-Path $javaHome 'bin\java.exe')) {
        Add-Result 'JAVA_HOME' 'OK' $javaHome 'build, app' ''
    } else {
        Add-Result 'JAVA_HOME' 'LIPSA' "$javaHome nu contine bin\java.exe" 'build, app' 'Seteaza JAVA_HOME la directorul JDK 21 (ex. C:\Program Files\Eclipse Adoptium\jdk-21...)'
    }
} elseif ($machineJavaHome -or $userJavaHome) {
    Add-Result 'JAVA_HOME' 'ATENTIE' "setat in sistem ($machineJavaHome$userJavaHome), dar nu in acest terminal" 'build, app' 'Inchide si redeschide terminalul / VS Code'
    $javaHome = if ($userJavaHome) { $userJavaHome } else { $machineJavaHome }
} else {
    Add-Result 'JAVA_HOME' 'LIPSA' 'nesetat' 'build, app' 'winget install EclipseAdoptium.Temurin.21.JDK  (apoi seteaza JAVA_HOME si redeschide terminalul)'
}
$javaCandidates = @()
if ($javaHome) { $javaCandidates += (Join-Path $javaHome 'bin\java.exe') }
$java = Find-Exe 'java' $javaCandidates
if ($java) {
    $v = Invoke-Text $java @('-version')
    if ($v -match 'version "21\.') {
        Add-Result 'Java' 'OK' (($v -split "`n")[0]) 'build, app' ''
    } else {
        Add-Result 'Java' 'LIPSA' ("nu este 21: " + (($v -split "`n")[0])) 'build, app' 'winget install EclipseAdoptium.Temurin.21.JDK'
    }
} else {
    Add-Result 'Java' 'LIPSA' 'java.exe negasit' 'build, app' 'winget install EclipseAdoptium.Temurin.21.JDK'
}

# ---------------------------------------------------------------- Node 22
# Intai PATH (fnm / nvm-windows pun acolo versiunea selectata), apoi Program Files.
$node = Find-Exe 'node' @()
if (-not $node) { $node = Find-Exe 'node' @("$env:ProgramFiles\nodejs\node.exe") }
if ($node) {
    $nv = (Invoke-Text $node @('--version')).Trim()
    if ($nv -match '^v22\.') {
        Add-Result 'Node' 'OK' "$nv ($node)" 'frontend' ''
    } else {
        Add-Result 'Node' 'ATENTIE' "$nv ($node); proiectul cere Node 22 (pe Node 25+ pica SeniorLearnPage.test.tsx: localStorage nativ)" 'frontend' 'fnm install 22 ; fnm default 22 si fnm env in $PROFILE (sau nvm-windows: nvm install 22 ; nvm use 22), apoi redeschide terminalul'
    }
    if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
        Add-Result 'Node in PATH' 'ATENTIE' 'node nu este in PATH-ul acestui terminal' 'frontend' 'Redeschide terminalul sau adauga C:\Program Files\nodejs in PATH'
    }
} else {
    Add-Result 'Node' 'LIPSA' 'node.exe negasit' 'frontend' 'winget install CoreyButler.NVMforWindows ; apoi: nvm install 22 ; nvm use 22'
}

# ---------------------------------------------------------------- Git si Git Bash
$git = Find-Exe 'git' @("$env:ProgramFiles\Git\cmd\git.exe")
if ($git) {
    Add-Result 'Git' 'OK' ((Invoke-Text $git @('--version')).Trim()) 'tot' ''
} else {
    Add-Result 'Git' 'LIPSA' 'git negasit' 'tot' 'winget install Git.Git'
}
$gitBash = "$env:ProgramFiles\Git\bin\bash.exe"
if (Test-Path -LiteralPath $gitBash) {
    Add-Result 'Git Bash' 'OK' $gitBash 'scripts\*.sh' ''
} else {
    Add-Result 'Git Bash' 'LIPSA' 'C:\Program Files\Git\bin\bash.exe lipseste' 'scripts\*.sh' 'winget install Git.Git'
}
$bashInPath = Get-Command bash -ErrorAction SilentlyContinue | Select-Object -First 1
if ($bashInPath -and $bashInPath.Source -like '*\WindowsApps\*') {
    Add-Result 'bash din PATH' 'ATENTIE' "$($bashInPath.Source) = lansatorul WSL, nu Git Bash" 'scripts\*.sh' "Ruleaza scripturile cu `"$gitBash`" sau cu scripts\windows\check.cmd"
}

# ---------------------------------------------------------------- Python
$python = Find-Exe 'python' @()
if ($python) {
    Add-Result 'Python' 'OK' ((Invoke-Text $python @('--version')).Trim() + " ($python)") 'validatoare, check.sh' ''
} else {
    Add-Result 'Python' 'LIPSA' 'python.exe negasit (in afara stub-ului Microsoft Store)' 'validatoare, check.sh' 'winget install Python.Python.3.12'
}
$py3 = Get-Command python3 -ErrorAction SilentlyContinue | Select-Object -First 1
if ($py3 -and $py3.Source -like '*\WindowsApps\*') {
    Add-Result 'python3 din PATH' 'ATENTIE' 'stub Microsoft Store (nu ruleaza Python)' 'check.sh, a11' 'Foloseste python explicit sau scripts\windows\check.cmd (python3 temporar)'
}

# ---------------------------------------------------------------- nmap si Npcap
$nmap = Find-Exe 'nmap' @("${env:ProgramFiles(x86)}\Nmap\nmap.exe", "$env:ProgramFiles\Nmap\nmap.exe")
if ($nmap) {
    $nmv = ((Invoke-Text $nmap @('--version')) -split "`n" | Where-Object { $_ -like 'Nmap version*' } | Select-Object -First 1)
    Add-Result 'nmap' 'OK' "$nmv ($nmap)" 'scanare live' ''
} else {
    Add-Result 'nmap' 'LIPSA' 'nmap.exe negasit (PATH, Program Files (x86)\Nmap, Program Files\Nmap)' 'scanare live' 'winget install Insecure.Nmap  (apoi Npcap, vezi randul Npcap)'
}
$npcapService = Get-Service -Name npcap -ErrorAction SilentlyContinue
$npcapDll = Test-Path -LiteralPath "$env:windir\System32\Npcap\wpcap.dll"
if ($npcapService -or $npcapDll) {
    $adminOnly = $null
    foreach ($key in 'HKLM:\SYSTEM\CurrentControlSet\Services\npcap\Parameters', 'HKLM:\SOFTWARE\WOW6432Node\Npcap', 'HKLM:\SOFTWARE\Npcap') {
        $p = Get-ItemProperty -Path $key -ErrorAction SilentlyContinue
        if ($p -and ($p.PSObject.Properties.Name -contains 'AdminOnly')) { $adminOnly = $p.AdminOnly; break }
    }
    $state = if ($npcapService) { "serviciu $($npcapService.Status)" } else { 'wpcap.dll prezent' }
    $note = if ($adminOnly -eq 1) { '; restrictionat la administratori' } else { '' }
    Add-Result 'Npcap' 'OK' "$state$note" 'scanare live' ''
} else {
    Add-Result 'Npcap' 'LIPSA' 'driverul Npcap nu este instalat' 'scanare live' 'Instaleaza manual de pe https://npcap.com (installer-ul gratuit nu are mod silentios)'
}

# ---------------------------------------------------------------- administrator
$isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole(
    [Security.Principal.WindowsBuiltInRole]::Administrator)
if ($isAdmin) {
    Add-Result 'Administrator' 'OK' 'terminal elevat' 'scanare live' ''
} else {
    Add-Result 'Administrator' 'ATENTIE' 'terminal fara drepturi de administrator' 'scanare live (-sS/-sU)' 'Pentru scanarea live: Run as administrator. Porneste aplicatia mereu in acelasi mod (vezi pairing.key)'
}

# ---------------------------------------------------------------- Docker (optional) si gitleaks
$docker = Find-Exe 'docker' @("$env:ProgramFiles\Docker\Docker\resources\bin\docker.exe")
if ($docker) {
    Add-Result 'Docker' 'OK' ((Invoke-Text $docker @('--version')).Trim()) 'laborator (optional)' ''
} else {
    Add-Result 'Docker' 'ATENTIE' 'negasit (optional)' 'laborator (optional)' 'winget install Docker.DockerDesktop'
}
$gitleaks = Find-Exe 'gitleaks' @()
if ($gitleaks) {
    Add-Result 'gitleaks' 'OK' ((Invoke-Text $gitleaks @('version')).Trim()) 'check.sh (pas 5)' ''
} else {
    Add-Result 'gitleaks' 'LIPSA' 'negasit' 'check.sh (pas 5)' 'winget install Gitleaks.Gitleaks'
}

# ---------------------------------------------------------------- reteaua activa
$virtual = 'vethernet|hyper-v|wsl|virtualbox|vmware|docker|loopback|bluetooth|vpn|tap-|tun|wireguard|openvpn|zerotier|tailscale'
$routes = @(Get-NetRoute -DestinationPrefix '0.0.0.0/0' -AddressFamily IPv4 -ErrorAction SilentlyContinue |
    Where-Object { $_.InterfaceAlias -notmatch $virtual } |
    Sort-Object { $_.RouteMetric + $_.InterfaceMetric })
$alias = $null
if ($routes.Count -gt 0) {
    $best = $routes[0]
    $alias = $best.InterfaceAlias
    $addr = Get-NetIPAddress -InterfaceIndex $best.InterfaceIndex -AddressFamily IPv4 -ErrorAction SilentlyContinue |
        Where-Object { $_.IPAddress -notlike '169.254.*' } | Select-Object -First 1
    $ipText = if ($addr) { "$($addr.IPAddress)/$($addr.PrefixLength)" } else { '-' }
    Add-Result 'Retea activa' 'OK' "interfata '$alias', IP $ipText, gateway $($best.NextHop)" 'scanare live' ''
    if ($addr -and $addr.PrefixLength -lt 24) {
        Add-Result 'Subretea' 'ATENTIE' "/$($addr.PrefixLength) e mai mare decat /24: tinta live trebuie sa fie cel mult un /24 din ea" 'scanare live' 'Pe hotspot-ul de telefon subreteaua e de obicei /24 sau /28'
    }
} else {
    Add-Result 'Retea activa' 'ATENTIE' 'nicio ruta implicita IPv4 pe o interfata fizica' 'scanare live' 'Conecteaza laptopul la hotspot-ul telefonului'
}

$expected = "RSH-$TeamName"
$wlan = Invoke-Text 'netsh' @('wlan', 'show', 'interfaces')
if ($wlan -match '(?i)location') {
    Add-Result 'SSID' 'ATENTIE' 'netsh cere permisiunea de locatie (Windows 11 24H2+)' 'scanare live' 'Settings > Privacy & security > Location: activeaza Location si "Let desktop apps access your location"'
} else {
    $ssid = $null
    $block = $false
    foreach ($line in ($wlan -split "`r?`n")) {
        $i = $line.IndexOf(':')
        if ($i -lt 0 -or -not $line.Trim()) { $block = $false; continue }
        $key = $line.Substring(0, $i).Trim()
        $raw = $line.Substring($i + 1)
        if ($raw.StartsWith(' ')) { $raw = $raw.Substring(1) }
        if ($alias -and $raw.Trim() -eq $alias) { $block = $true }
        if ($block -and $key -eq 'SSID') { $ssid = $raw; break }
    }
    if ($ssid -ceq $expected) {
        Add-Result 'SSID' 'OK' "'$ssid' = hotspot-ul echipei" 'scanare live' ''
    } elseif ($ssid) {
        Add-Result 'SSID' 'ATENTIE' "'$ssid' nu este exact '$expected' (scanarea live va fi refuzata: NOT_TEAM_HOTSPOT)" 'scanare live' "Conecteaza laptopul la hotspot-ul telefonului cu SSID exact $expected"
    } else {
        Add-Result 'SSID' 'ATENTIE' "interfata activa '$alias' nu e Wi-Fi conectat" 'scanare live' "Conecteaza laptopul (client Wi-Fi) la hotspot-ul telefonului $expected"
    }
}

$vpn = @(Get-NetAdapter -ErrorAction SilentlyContinue | Where-Object {
        $_.Status -eq 'Up' -and ($_.InterfaceDescription -match '(?i)tap-|wireguard|wintun|vpn|anyconnect|fortinet|openvpn|tailscale|zerotier')
    })
if ($vpn.Count -gt 0) {
    Add-Result 'VPN' 'ATENTIE' ("adaptor VPN activ: " + (($vpn | ForEach-Object { $_.Name }) -join ', ')) 'scanare live' 'Deconecteaza VPN-ul inainte de scanarea live'
} else {
    Add-Result 'VPN' 'OK' 'niciun adaptor VPN activ' 'scanare live' ''
}

# ---------------------------------------------------------------- porturi
foreach ($port in 8080, 8765, 5174) {
    $listen = @(Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue)
    $what = switch ($port) { 8080 { 'app' } 8765 { 'agent' } 5174 { 'Vite (dezvoltare)' } }
    if ($listen.Count -eq 0) {
        Add-Result "Port $port" 'OK' 'liber' $what ''
    } else {
        $procIds = ($listen | ForEach-Object { $_.OwningProcess } | Sort-Object -Unique) -join ','
        Add-Result "Port $port" 'ATENTIE' "ocupat (PID $procIds)" $what "Opreste procesul: Stop-Process -Id <PID>  (sau verifica daca e deja CyberQuest)"
    }
}

# ---------------------------------------------------------------- data\pairing.key (ACL doar proprietar)
$key = Join-Path $repo 'data\pairing.key'
if (Test-Path -LiteralPath $key) {
    $owner = $null
    try { $owner = (Get-Acl -LiteralPath $key -ErrorAction Stop).Owner } catch { $owner = $null }
    if (-not $owner) {
        Add-Result 'pairing.key' 'ATENTIE' 'nu pot citi proprietarul (acces refuzat?)' 'pornirea app' 'Porneste aplicatia in acelasi mod in care a creat cheia (cu sau fara administrator)'
    } elseif ($owner -match 'Administrators|Administratori' -and -not $isAdmin) {
        Add-Result 'pairing.key' 'ATENTIE' "proprietar ${owner}: creata dintr-un terminal de administrator; fara administrator aplicatia nu o poate citi" 'pornirea app' 'Porneste aplicatia tot ca administrator (sau, doar daca accepti sa refaci pairing-ul, muta data\pairing.key)'
    } else {
        Add-Result 'pairing.key' 'OK' "proprietar $owner" 'pornirea app' ''
    }
} else {
    Add-Result 'pairing.key' 'OK' 'nu exista inca (se creeaza la prima pornire)' 'pornirea app' ''
}

# ---------------------------------------------------------------- build
$jar = Join-Path $repo 'app\target\cyberquest.jar'
if (Test-Path -LiteralPath $jar) {
    Add-Result 'Build' 'OK' 'app\target\cyberquest.jar exista' 'pornire' ''
} else {
    Add-Result 'Build' 'ATENTIE' 'app\target\cyberquest.jar lipseste' 'pornire' 'scripts\windows\run.cmd (sau .\mvnw.cmd -DskipTests package)'
}

# ---------------------------------------------------------------- raport
Write-Output ''
Write-Output "CyberQuest - verificarea mediului Windows ($env:COMPUTERNAME, $((Get-Date).ToString('yyyy-MM-dd HH:mm')))"
Write-Output "Repo: $repo"
$results | Format-Table Zona, Stare, Detaliu, Pentru -AutoSize -Wrap | Out-String -Width 220 | Write-Output
$fixes = @($results | Where-Object { $_.Stare -ne 'OK' -and $_.Remediere })
if ($fixes.Count -gt 0) {
    Write-Output 'Ce ai de facut (nimic nu a fost instalat sau modificat):'
    foreach ($f in $fixes) { Write-Output ("  [{0}] {1}: {2}" -f $f.Stare, $f.Zona, $f.Remediere) }
}
$missing = @($results | Where-Object { $_.Stare -eq 'LIPSA' }).Count
$warn = @($results | Where-Object { $_.Stare -eq 'ATENTIE' }).Count
Write-Output ''
Write-Output "Rezumat: $missing LIPSA, $warn ATENTIE, $(@($results | Where-Object { $_.Stare -eq 'OK' }).Count) OK."
if ($missing -gt 0) { exit 1 }
exit 0
