# Shared Windows executable discovery. Changes affect this process only.

function Find-CqExecutable {
    param([string]$Name, [string[]]$Candidates = @())
    foreach ($candidate in $Candidates) {
        if ($candidate -and $candidate -notlike '*\WindowsApps\*' -and
            (Test-Path -LiteralPath $candidate -PathType Leaf)) {
            return (Resolve-Path -LiteralPath $candidate).Path
        }
    }
    foreach ($command in @(Get-Command $Name -CommandType Application -All -ErrorAction SilentlyContinue)) {
        if ($command.Source -notlike '*\WindowsApps\*') { return $command.Source }
    }
    return $null
}

function Get-CqVersion {
    param([string]$Executable, [string[]]$Arguments)
    $ErrorActionPreference = 'Continue'
    $output = @(& $Executable @Arguments 2>&1 | ForEach-Object { "$_" })
    return [pscustomobject]@{ Text = ($output -join "`n"); ExitCode = $LASTEXITCODE }
}

function Add-CqPath {
    param([string]$Directory)
    if (($env:PATH -split ';') -notcontains $Directory) { $env:PATH = "$Directory;$env:PATH" }
}

function Initialize-CqJava {
    $jdk = $env:JAVA_HOME
    if ($jdk -and -not (Test-Path -LiteralPath (Join-Path $jdk 'bin\java.exe') -PathType Leaf)) {
        throw "JAVA_HOME is invalid: $jdk"
    }
    if (-not $jdk) {
        foreach ($scope in 'User', 'Machine') {
            $candidate = [Environment]::GetEnvironmentVariable('JAVA_HOME', $scope)
            if ($candidate -and (Test-Path -LiteralPath (Join-Path $candidate 'bin\java.exe') -PathType Leaf)) {
                $jdk = $candidate
                break
            }
        }
    }
    $candidates = @()
    if ($jdk) { $candidates += (Join-Path $jdk 'bin\java.exe') }
    $java = Find-CqExecutable -Name 'java.exe' -Candidates $candidates
    if (-not $java) { throw 'Java 21 was not found. Install a JDK and set JAVA_HOME.' }
    $version = Get-CqVersion -Executable $java -Arguments @('-version')
    if ($version.ExitCode -ne 0 -or $version.Text -notmatch 'version "21\.') {
        throw "Java 21 is required. Selected: $java`n$($version.Text)"
    }
    if (-not $jdk) { $jdk = Split-Path (Split-Path $java -Parent) -Parent }
    if (-not (Test-Path -LiteralPath (Join-Path $jdk 'bin\javac.exe') -PathType Leaf)) {
        throw "A JDK is required, including javac.exe: $jdk"
    }
    $env:JAVA_HOME = $jdk
    Add-CqPath (Join-Path $jdk 'bin')
    return $java
}

function Initialize-CqNode {
    # PATH first: a version manager (fnm, nvm-windows) puts the selected Node there.
    # Program Files is only the fallback for a terminal opened before installation.
    $node = Find-CqExecutable -Name 'node.exe'
    if (-not $node) { $node = Find-CqExecutable -Name 'node.exe' -Candidates @("$env:ProgramFiles\nodejs\node.exe") }
    if (-not $node) { throw 'Node.js was not found. Install Node 22 and reopen the terminal.' }
    $version = Get-CqVersion -Executable $node -Arguments @('--version')
    if ($version.ExitCode -ne 0) { throw "Cannot run Node: $node" }
    if ($version.Text -notmatch '^v22\.') {
        Write-Warning "Node 22 is recommended; selected $($version.Text) ($node)."
    }
    $nodeDirectory = Split-Path $node -Parent
    Add-CqPath $nodeDirectory
    $npm = Find-CqExecutable -Name 'npm.cmd' -Candidates @((Join-Path $nodeDirectory 'npm.cmd'))
    if (-not $npm) { throw 'npm.cmd was not found beside Node or in PATH.' }
    return $npm
}

function Get-CqPython {
    if ($env:CYBERQUEST_PYTHON) {
        $python = $env:CYBERQUEST_PYTHON
        if ($python -like '*\WindowsApps\*' -or -not (Test-Path -LiteralPath $python -PathType Leaf)) {
            throw 'CYBERQUEST_PYTHON must name a real python.exe outside WindowsApps.'
        }
        $python = (Resolve-Path -LiteralPath $python).Path
    } else {
        $python = Find-CqExecutable -Name 'python.exe'
        if (-not $python) {
            $launcher = Find-CqExecutable -Name 'py.exe' -Candidates @("$env:windir\py.exe")
            if ($launcher) {
                $location = Get-CqVersion -Executable $launcher -Arguments @('-3', '-I', '-c', 'import sys; print(sys.executable)')
                if ($location.ExitCode -eq 0) {
                    $candidate = $location.Text.Trim()
                    if ($candidate -notlike '*\WindowsApps\*' -and (Test-Path -LiteralPath $candidate -PathType Leaf)) {
                        $python = (Resolve-Path -LiteralPath $candidate).Path
                    }
                }
            }
        }
    }
    if (-not $python) { throw 'Real Python 3 was not found. Set CYBERQUEST_PYTHON to its full python.exe path.' }
    $version = Get-CqVersion -Executable $python -Arguments @('--version')
    if ($version.ExitCode -ne 0 -or $version.Text -notmatch '^Python 3\.') {
        throw "Python 3 is required. Selected: $python"
    }
    return $python
}

function Get-CqGitBash {
    if ($env:CYBERQUEST_GIT_BASH) {
        if (-not (Test-Path -LiteralPath $env:CYBERQUEST_GIT_BASH -PathType Leaf) -or
            $env:CYBERQUEST_GIT_BASH -like '*\WindowsApps\*') {
            throw 'CYBERQUEST_GIT_BASH must name Git Bash bash.exe, not the WSL launcher.'
        }
        $bash = (Resolve-Path -LiteralPath $env:CYBERQUEST_GIT_BASH).Path
    } else {
        $candidates = @("$env:ProgramFiles\Git\bin\bash.exe", "$env:LOCALAPPDATA\Programs\Git\bin\bash.exe")
        $git = Find-CqExecutable -Name 'git.exe'
        if ($git) {
            $gitRoot = Split-Path (Split-Path $git -Parent) -Parent
            $candidates += (Join-Path $gitRoot 'bin\bash.exe')
            $candidates += (Join-Path $gitRoot 'usr\bin\bash.exe')
        }
        $bash = $null
        foreach ($candidate in $candidates) {
            if (Test-Path -LiteralPath $candidate -PathType Leaf) {
                $bash = (Resolve-Path -LiteralPath $candidate).Path
                break
            }
        }
    }
    if (-not $bash) { throw 'Git Bash was not found. Install Git for Windows or set CYBERQUEST_GIT_BASH.' }
    $bashDirectory = Split-Path $bash -Parent
    $gitDirectory = Split-Path $bashDirectory -Parent
    if (-not (Test-Path -LiteralPath (Join-Path $bashDirectory 'cygpath.exe') -PathType Leaf) -and
        -not (Test-Path -LiteralPath (Join-Path $gitDirectory 'usr\bin\cygpath.exe') -PathType Leaf)) {
        throw "Selected shell is not Git Bash (cygpath.exe is missing): $bash"
    }
    return $bash
}

function Invoke-CqCommand {
    param([string]$Executable, [string[]]$Arguments, [string]$Label)
    $ErrorActionPreference = 'Continue'
    & $Executable @Arguments
    if ($LASTEXITCODE -ne 0) { throw "$Label failed with exit code $LASTEXITCODE." }
}

function Assert-CqPortFree {
    param([int]$Port)
    $listener = New-Object Net.Sockets.TcpListener([Net.IPAddress]::Loopback, $Port)
    try { $listener.Start() } catch { throw "Loopback port $Port is already occupied or unavailable." }
    finally { $listener.Stop() }
}
