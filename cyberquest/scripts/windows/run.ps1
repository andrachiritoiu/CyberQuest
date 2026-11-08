<#
.SYNOPSIS
Build the frontend and executable JAR, then start CyberQuest on loopback.
.PARAMETER WithAgent
Also start the token-protected local scanning API. Requires CYBERQUEST_AGENT_TOKEN.
.PARAMETER SkipFrontend
Keep the existing generated static frontend and only package Maven modules.
.PARAMETER SkipBuild
Use existing JARs without npm, frontend copy, or Maven.
.PARAMETER BuildOnly
Prepare artifacts and exit without starting either Java application.
.PARAMETER Port
Backend loopback port (default 8080). The optional agent always uses 8765.
#>
[CmdletBinding()]
param(
    [switch]$WithAgent,
    [switch]$SkipFrontend,
    [switch]$SkipBuild,
    [switch]$BuildOnly,
    [ValidateRange(1, 65535)][int]$Port = 8080
)

$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'runtime.ps1')
$repo = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$agentProcess = $null
$exitCode = 0
Push-Location -LiteralPath $repo
try {
    $java = Initialize-CqJava
    Write-Host "Java: $java"
    if (-not $SkipBuild) {
        if (-not $SkipFrontend) {
            $npm = Initialize-CqNode
            Write-Host "npm: $npm"
            Push-Location -LiteralPath (Join-Path $repo 'frontend')
            try {
                # npm ci sterge node_modules si cere registry-ul npm. Il rulam doar daca dependintele lipsesc
                # sau sunt mai vechi decat package-lock.json, ca un al doilea build sa mearga si offline.
                $installed = Join-Path $repo 'frontend\node_modules\.package-lock.json'
                $lock = Join-Path $repo 'frontend\package-lock.json'
                if ((Test-Path -LiteralPath $installed -PathType Leaf) -and
                    (Get-Item -LiteralPath $installed).LastWriteTimeUtc -ge (Get-Item -LiteralPath $lock).LastWriteTimeUtc) {
                    Write-Host 'node_modules este la zi cu package-lock.json; omit npm ci.'
                } else {
                    Invoke-CqCommand -Executable $npm -Arguments @('ci') -Label 'npm ci'
                }
                Invoke-CqCommand -Executable $npm -Arguments @('run', 'build') -Label 'Frontend build'
            } finally { Pop-Location }
            $dist = Join-Path $repo 'frontend\dist'
            if (-not (Test-Path -LiteralPath (Join-Path $dist 'index.html') -PathType Leaf)) {
                throw 'Frontend build did not create frontend\dist\index.html.'
            }
            $static = [IO.Path]::GetFullPath((Join-Path $repo 'app\src\main\resources\static'))
            $expectedStatic = $repo.TrimEnd('\') + '\app\src\main\resources\static'
            if ($static -ne $expectedStatic) { throw 'Unsafe generated static directory.' }
            if (Test-Path -LiteralPath $static) {
                $item = Get-Item -LiteralPath $static -Force
                if (($item.Attributes -band [IO.FileAttributes]::ReparsePoint) -ne 0 -or
                    (Resolve-Path -LiteralPath $static).Path -ne $expectedStatic) {
                    throw 'Generated static directory must not be a link.'
                }
                Remove-Item -LiteralPath $static -Recurse -Force
            }
            New-Item -ItemType Directory -Path $static -Force | Out-Null
            Get-ChildItem -LiteralPath $dist -Force | Copy-Item -Destination $static -Recurse -Force
            Write-Host 'Copied frontend/dist into app/src/main/resources/static.'
        }
        Invoke-CqCommand -Executable (Join-Path $repo 'mvnw.cmd') -Arguments @('-DskipTests', 'package') -Label 'Maven package'
    }
    $jar = Join-Path $repo 'app\target\cyberquest.jar'
    if (-not (Test-Path -LiteralPath $jar -PathType Leaf)) {
        throw 'app\target\cyberquest.jar is missing. Run without -SkipBuild first.'
    }
    $nmap = Find-CqExecutable -Name 'nmap.exe' -Candidates @(
        $env:CYBERQUEST_NMAP_EXECUTABLE,
        "${env:ProgramFiles(x86)}\Nmap\nmap.exe",
        "$env:ProgramFiles\Nmap\nmap.exe"
    )
    if ($nmap) { Write-Host "Nmap: $nmap" }
    else { Write-Warning 'Nmap was not found. XML import works offline; live scanning requires Nmap, Npcap and an administrator terminal.' }
    if ($BuildOnly) {
        Write-Host "BUILD READY: $jar"
    } else {
        Assert-CqPortFree $Port
        if ($WithAgent) {
            if ($Port -eq 8765) { throw 'The backend and optional agent cannot both use port 8765.' }
            $token = $env:CYBERQUEST_AGENT_TOKEN
            if (-not $token -or $token.Length -lt 32 -or $token.Length -gt 512 -or $token -match '\s') {
                throw '-WithAgent requires an existing CYBERQUEST_AGENT_TOKEN of 32-512 non-whitespace characters. See agent/README.md.'
            }
            Assert-CqPortFree 8765
            $agentJar = Join-Path $repo 'agent\target\cyberquest-agent.jar'
            if (-not (Test-Path -LiteralPath $agentJar -PathType Leaf)) { throw "Agent JAR is missing: $agentJar" }
            $data = Join-Path $repo 'data'
            New-Item -ItemType Directory -Path $data -Force | Out-Null
            if ($nmap) { $env:CYBERQUEST_NMAP_EXECUTABLE = $nmap }
            $agentOut = Join-Path $data 'windows-agent.stdout.log'
            $agentErr = Join-Path $data 'windows-agent.stderr.log'
            $agentProcess = Start-Process -FilePath $java -ArgumentList @('-Dfile.encoding=UTF-8', '-jar', ('"' + $agentJar + '"')) `
                -WorkingDirectory $repo -WindowStyle Hidden -PassThru -RedirectStandardOutput $agentOut -RedirectStandardError $agentErr
            $ready = $false
            for ($attempt = 0; $attempt -lt 40; $attempt++) {
                if ($agentProcess.HasExited) { throw "Agent exited. Read $agentErr and $agentOut." }
                try {
                    $health = Invoke-RestMethod 'http://127.0.0.1:8765/api/local/health' -TimeoutSec 1
                    if ($health.status -eq 'UP' -and $health.agent -eq 'CyberQuest Local Agent') { $ready = $true; break }
                } catch { }
                Start-Sleep -Milliseconds 250
            }
            if (-not $ready) { throw "Agent did not become ready. Read $agentErr and $agentOut." }
            Write-Host "Local scanning agent: http://127.0.0.1:8765 (PID $($agentProcess.Id)); logs: $agentOut, $agentErr"
        }
        $arguments = @('-Dfile.encoding=UTF-8', '-jar', $jar, '--server.address=127.0.0.1', "--server.port=$Port")
        if ($nmap) { $arguments += "--cyberquest.nmap.binary=$nmap" }
        Write-Host "CyberQuest: http://127.0.0.1:$Port (Ctrl+C stops the application and its optional agent)."
        Invoke-CqCommand -Executable $java -Arguments $arguments -Label 'CyberQuest'
    }
} catch {
    Write-Host "ERROR: $($_.Exception.Message)" -ForegroundColor Red
    $exitCode = 1
} finally {
    if ($agentProcess -and -not $agentProcess.HasExited) {
        $agentProcess.Kill()
        $agentProcess.WaitForExit(5000) | Out-Null
    }
    Pop-Location
}
exit $exitCode
