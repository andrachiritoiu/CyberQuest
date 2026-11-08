<#
.SYNOPSIS
Run existing check.sh and A11 with explicit Git Bash and a temporary python3 shim.
.DESCRIPTION
Optional overrides: CYBERQUEST_GIT_BASH and CYBERQUEST_PYTHON (full executable paths).
No global environment changes, dependency installation, or gate suppression.
#>
[CmdletBinding()]
param()
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'runtime.ps1')
$repo = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$temporary = $null
$exitCode = 1
try {
    $java = Initialize-CqJava
    $bash = Get-CqGitBash
    $python = Get-CqPython
    Write-Host "Java: $java"
    Write-Host "Git Bash: $bash"
    Write-Host "Python: $python"
    $tempRoot = [IO.Path]::GetFullPath([IO.Path]::GetTempPath()).TrimEnd('\')
    $temporary = Join-Path $tempRoot ('cyberquest-windows-check-' + [Guid]::NewGuid().ToString('N'))
    New-Item -ItemType Directory -Path $temporary | Out-Null
    $shim = @'
#!/usr/bin/env bash
set -u
real_python="$(cygpath -u "$CYBERQUEST_REAL_PYTHON")" || exit 1
exec "$real_python" "$@"
'@
    [IO.File]::WriteAllText((Join-Path $temporary 'python3'), ($shim.Replace("`r`n", "`n") + "`n"), (New-Object Text.UTF8Encoding($false)))
    $env:CYBERQUEST_REAL_PYTHON = $python
    $env:CYBERQUEST_PYTHON_SHIM = $temporary
    $env:CYBERQUEST_CHECK_ROOT = $repo
    $bridge = (Join-Path $PSScriptRoot 'check-bridge.sh').Replace('\', '/')
    $ErrorActionPreference = 'Continue'
    & $bash --noprofile --norc $bridge
    $exitCode = if ($LASTEXITCODE -eq 0) { 0 } else { 1 }
    $ErrorActionPreference = 'Stop'
} catch {
    Write-Host "ERROR: $($_.Exception.Message)" -ForegroundColor Red
} finally {
    if ($temporary -and (Test-Path -LiteralPath $temporary)) {
        $resolved = (Resolve-Path -LiteralPath $temporary).Path
        $prefix = $tempRoot + '\cyberquest-windows-check-'
        if ($resolved.StartsWith($prefix, [StringComparison]::OrdinalIgnoreCase) -and
            $resolved -eq $temporary -and
            ((Get-Item -LiteralPath $temporary -Force).Attributes -band [IO.FileAttributes]::ReparsePoint) -eq 0) {
            Remove-Item -LiteralPath $temporary -Recurse -Force -ErrorAction Continue
        } else {
            Write-Warning "Temporary directory was not removed because its path changed: $temporary"
            $exitCode = 1
        }
    }
}
exit $exitCode
