# =======================================================================
#  LibrairiePro — Generate app.ico from a source PNG/JPG
#  Usage:  .\scripts\generate-icon.ps1 -SourcePath "path\to\logo.png"
# =======================================================================

param(
    [Parameter(Mandatory=$true)]
    [string]$SourcePath,

    [string]$ProjectRoot = (Split-Path -Parent $PSScriptRoot)
)

$ErrorActionPreference = "Stop"

if (-not (Test-Path $SourcePath)) {
    Write-Host "❌ Source image not found: $SourcePath" -ForegroundColor Red
    exit 1
}

Add-Type -AssemblyName System.Drawing

$bmp = [System.Drawing.Bitmap]::FromFile($SourcePath)
$sizes = @(256, 128, 64, 48, 32, 16)
$pngStreams = @()

foreach ($sz in $sizes) {
    $resized = New-Object System.Drawing.Bitmap($sz, $sz)
    $g = [System.Drawing.Graphics]::FromImage($resized)
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $g.DrawImage($bmp, 0, 0, $sz, $sz)
    $g.Dispose()

    $ms = New-Object System.IO.MemoryStream
    $resized.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
    $pngStreams += ,@($sz, $ms.ToArray())
    $resized.Dispose()
}
$bmp.Dispose()

# Build ICO binary format
$icoMs = New-Object System.IO.MemoryStream
$writer = New-Object System.IO.BinaryWriter($icoMs)

# ICONDIR
$writer.Write([uint16]0)
$writer.Write([uint16]1)
$writer.Write([uint16]$pngStreams.Count)

$offset = 6 + 16 * $pngStreams.Count

foreach ($item in $pngStreams) {
    $sz = $item[0]
    $data = $item[1]
    $w = if ($sz -ge 256) { 0 } else { [byte]$sz }
    $h = if ($sz -ge 256) { 0 } else { [byte]$sz }

    $writer.Write([byte]$w)
    $writer.Write([byte]$h)
    $writer.Write([byte]0)
    $writer.Write([byte]0)
    $writer.Write([uint16]1)
    $writer.Write([uint16]32)
    $writer.Write([uint32]$data.Length)
    $writer.Write([uint32]$offset)
    $offset += $data.Length
}

foreach ($item in $pngStreams) {
    $writer.Write($item[1])
}

$writer.Flush()
$icoBytes = $icoMs.ToArray()
$writer.Dispose()
$icoMs.Dispose()

# Save ICO to the relevant locations (relative to project root)
$destinations = @(
    (Join-Path $ProjectRoot "desktop\LibrairiePro.Desktop\app.ico"),
    (Join-Path $ProjectRoot "backend\src\main\resources\static\favicon.ico"),
    (Join-Path $ProjectRoot "backend\src\main\resources\static\app.ico")
)

foreach ($dest in $destinations) {
    $parent = [System.IO.Path]::GetDirectoryName($dest)
    if (-not (Test-Path $parent)) {
        New-Item -ItemType Directory -Path $parent -Force | Out-Null
    }
    [System.IO.File]::WriteAllBytes($dest, $icoBytes)
    Write-Output "Saved ICO: $dest ($($icoBytes.Length) bytes)"
}

# Also save 256x256 PNG as favicon.png
$png256 = $pngStreams[0][1]
[System.IO.File]::WriteAllBytes((Join-Path $ProjectRoot "backend\src\main\resources\static\favicon.png"), $png256)

Write-Output "✅ Icon generation complete."
