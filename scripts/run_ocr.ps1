param(
    [string]$ImagePath,
    [string]$WindowName,
    [string]$Rect,
    [switch]$Desktop
)

$stdoutFile = "$env:TEMP\ocr_out.txt"
$stderrFile = "$env:TEMP\ocr_err.txt"
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$projectRoot = Split-Path -Parent $scriptDir
$dll = Join-Path $projectRoot "ocr_tool\DoubaoOCR\bin\Release\net9.0-windows10.0.19041.0\win-x64\DoubaoOCR.dll"
$dotnet = "C:\Program Files\dotnet\dotnet.exe"

$argsList = New-Object System.Collections.ArrayList
[void]$argsList.Add($dll)
if ($Desktop)        { [void]$argsList.Add("--desktop") }
elseif ($WindowName) { [void]$argsList.Add("--win");  [void]$argsList.Add($WindowName) }
elseif ($Rect)       { [void]$argsList.Add("--rect"); [void]$argsList.Add($Rect) }
elseif ($ImagePath)  { [void]$argsList.Add([System.IO.Path]::GetFullPath($ImagePath)) }
else { Write-Error "Specify -Desktop, -WindowName, -Rect, or -ImagePath"; exit 1 }

$proc = Start-Process -FilePath $dotnet -ArgumentList $argsList `
  -NoNewWindow -Wait -PassThru `
  -RedirectStandardOutput $stdoutFile -RedirectStandardError $stderrFile

if (Test-Path $stdoutFile) { Get-Content $stdoutFile | ForEach-Object { Write-Output $_ } }
if (Test-Path $stderrFile) {
    $err = Get-Content $stderrFile -Raw
    if ($err -and $err.Trim().Length -gt 0 -and $err -notmatch "OCR_ERROR") { Write-Error $err }
}
