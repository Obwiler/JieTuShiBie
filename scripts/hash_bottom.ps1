param()

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$projectRoot = Split-Path -Parent $scriptDir
$dll = Join-Path $projectRoot "ocr_tool\DoubaoOCR\bin\Release\net9.0-windows10.0.19041.0\win-x64\DoubaoOCR.dll"
$dotnet = "C:\Program Files\dotnet\dotnet.exe"

if (Test-Path $dll) {
    $result = & $dotnet $dll "--hash" 2>&1
} else {
    $result = & $dotnet "run" "--project" (Join-Path $projectRoot "ocr_tool\DoubaoOCR") "--" "--hash" 2>&1
}

$hashLine = ($result | Where-Object { $_ -match "^HASH:" } | Select-Object -First 1)
if ($hashLine) {
    Write-Output $hashLine
} else {
    Write-Output "HASH:ERROR"
}
