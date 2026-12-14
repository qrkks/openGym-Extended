[CmdletBinding(SupportsShouldProcess)]
param(
    [ValidatePattern('^\d+\.\d+\.\d+\.\d+$')]
    [string]$Version,
    [string]$Serial
)

$ErrorActionPreference = 'Stop'
$repo = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$dir = Join-Path $repo 'frontend\android\app\build\local-apks'
$apk = Get-ChildItem -LiteralPath $dir -File -Filter 'openGym-Extended-*.apk' -ErrorAction SilentlyContinue |
    Where-Object {
        $_.Name -match '^openGym-Extended-\d+\.\d+\.\d+\.\d+\.apk$' -and
        (-not $Version -or $_.Name -eq "openGym-Extended-$Version.apk")
    } | Sort-Object LastWriteTimeUtc -Descending | Select-Object -First 1
if (-not $apk) { throw "No matching signed build in $dir. Run build-extended.ps1 first." }

$adb = (Get-Command adb.exe -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1).Source
if (-not $adb) {
    $sdk = @($env:ANDROID_HOME, $env:ANDROID_SDK_ROOT, "$env:LOCALAPPDATA\Android\Sdk") |
        Where-Object { $_ -and (Test-Path -LiteralPath "$_\platform-tools\adb.exe") } | Select-Object -First 1
    if (-not $sdk) { throw 'Cannot find adb.exe. Add Android platform-tools to PATH.' }
    $adb = Join-Path $sdk 'platform-tools\adb.exe'
}

Write-Host "APK: $($apk.FullName)"
$devices = & $adb devices
if ($LASTEXITCODE -ne 0) { throw 'adb devices failed.' }
$targets = @($devices | ForEach-Object {
    if ($_ -match '^(\S+)\s+device\s*$') { $Matches[1] }
})
if ($Serial) {
    if ($targets -cnotcontains $Serial) { throw "Device '$Serial' is not ready. Check adb devices." }
} elseif ($targets.Count -eq 1) {
    $Serial = $targets[0]
} elseif ($targets.Count -eq 0) {
    throw 'No authorized device online. Connect the phone, enable USB debugging and accept the prompt. Check adb devices.'
} else {
    throw "Multiple devices online. Specify -Serial from: $($targets -join ', ')"
}

if ($PSCmdlet.ShouldProcess($Serial, "Install $($apk.Name) with adb install -r")) {
    & $adb -s $Serial install -r $apk.FullName
    if ($LASTEXITCODE -ne 0) { throw "ADB installation failed (exit code $LASTEXITCODE)." }
}
