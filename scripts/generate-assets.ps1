Add-Type -AssemblyName System.Drawing

$root = Split-Path -Parent $PSScriptRoot
$assets = Join-Path $root "assets"
New-Item -ItemType Directory -Force -Path $assets | Out-Null

$bg = [System.Drawing.ColorTranslator]::FromHtml("#040709")
$silver = [System.Drawing.ColorTranslator]::FromHtml("#C7CBCE")
$accent = [System.Drawing.ColorTranslator]::FromHtml("#5F7883")
$white = [System.Drawing.Color]::White

function New-FlamePath([float]$left, [float]$top, [float]$size) {
  $path = New-Object System.Drawing.Drawing2D.GraphicsPath
  $path.FillMode = [System.Drawing.Drawing2D.FillMode]::Alternate

  $x = { param($v) $left + ($v * $size) }
  $y = { param($v) $top + ($v * $size) }

  $outer = New-Object System.Drawing.Drawing2D.GraphicsPath

  $outer.AddBezier(
    (& $x 0.50), (& $y 0.04),
    (& $x 0.58), (& $y 0.18),
    (& $x 0.66), (& $y 0.30),
    (& $x 0.70), (& $y 0.42)
  )
  $outer.AddBezier(
    (& $x 0.70), (& $y 0.42),
    (& $x 0.82), (& $y 0.50),
    (& $x 0.86), (& $y 0.64),
    (& $x 0.80), (& $y 0.75)
  )
  $outer.AddBezier(
    (& $x 0.80), (& $y 0.75),
    (& $x 0.74), (& $y 0.88),
    (& $x 0.62), (& $y 0.96),
    (& $x 0.50), (& $y 0.96)
  )
  $outer.AddBezier(
    (& $x 0.50), (& $y 0.96),
    (& $x 0.38), (& $y 0.96),
    (& $x 0.26), (& $y 0.88),
    (& $x 0.20), (& $y 0.75)
  )
  $outer.AddBezier(
    (& $x 0.20), (& $y 0.75),
    (& $x 0.14), (& $y 0.64),
    (& $x 0.18), (& $y 0.50),
    (& $x 0.30), (& $y 0.42)
  )
  $outer.AddBezier(
    (& $x 0.30), (& $y 0.42),
    (& $x 0.34), (& $y 0.30),
    (& $x 0.42), (& $y 0.18),
    (& $x 0.50), (& $y 0.04)
  )
  $outer.CloseFigure()
  $path.AddPath($outer, $false)

  $inner = New-Object System.Drawing.Drawing2D.GraphicsPath
  $inner.AddBezier(
    (& $x 0.50), (& $y 0.36),
    (& $x 0.55), (& $y 0.46),
    (& $x 0.62), (& $y 0.54),
    (& $x 0.60), (& $y 0.66)
  )
  $inner.AddBezier(
    (& $x 0.60), (& $y 0.66),
    (& $x 0.59), (& $y 0.76),
    (& $x 0.55), (& $y 0.82),
    (& $x 0.50), (& $y 0.82)
  )
  $inner.AddBezier(
    (& $x 0.50), (& $y 0.82),
    (& $x 0.44), (& $y 0.82),
    (& $x 0.40), (& $y 0.76),
    (& $x 0.40), (& $y 0.66)
  )
  $inner.AddBezier(
    (& $x 0.40), (& $y 0.66),
    (& $x 0.40), (& $y 0.58),
    (& $x 0.45), (& $y 0.53),
    (& $x 0.47), (& $y 0.46)
  )
  $inner.AddBezier(
    (& $x 0.47), (& $y 0.46),
    (& $x 0.48), (& $y 0.42),
    (& $x 0.49), (& $y 0.39),
    (& $x 0.50), (& $y 0.36)
  )
  $inner.CloseFigure()
  $path.AddPath($inner, $false)

  return $path
}

function New-Canvas([int]$size, $background) {
  $bmp = New-Object System.Drawing.Bitmap($size, $size)
  $graphics = [System.Drawing.Graphics]::FromImage($bmp)
  $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $graphics.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
  if ($null -ne $background) {
    $graphics.Clear($background)
  } else {
    $graphics.Clear([System.Drawing.Color]::Transparent)
  }
  return @{ Bitmap = $bmp; Graphics = $graphics }
}

function Draw-Flame($graphics, [float]$left, [float]$top, [float]$size, $color) {
  $path = New-FlamePath $left $top $size
  $brush = New-Object System.Drawing.SolidBrush($color)
  $graphics.FillPath($brush, $path)
  $brush.Dispose()
  $path.Dispose()
}

# Store icon: near-black field, silver flame.
$canvas = New-Canvas 1024 $bg
Draw-Flame $canvas.Graphics 212 212 600 $silver
$canvas.Bitmap.Save((Join-Path $assets "icon.png"), [System.Drawing.Imaging.ImageFormat]::Png)
$canvas.Graphics.Dispose(); $canvas.Bitmap.Dispose()

# Adaptive foreground: transparent, mark inside Android's safe zone.
$canvas = New-Canvas 1024 $null
Draw-Flame $canvas.Graphics 292 292 440 $silver
$canvas.Bitmap.Save((Join-Path $assets "adaptive-icon.png"), [System.Drawing.Imaging.ImageFormat]::Png)
$canvas.Graphics.Dispose(); $canvas.Bitmap.Dispose()

# Themed icon: white mark on transparency, tinted by Android.
$canvas = New-Canvas 1024 $null
Draw-Flame $canvas.Graphics 292 292 440 $white
$canvas.Bitmap.Save((Join-Path $assets "monochrome-icon.png"), [System.Drawing.Imaging.ImageFormat]::Png)
$canvas.Graphics.Dispose(); $canvas.Bitmap.Dispose()

# Splash mark.
$canvas = New-Canvas 512 $null
Draw-Flame $canvas.Graphics 106 106 300 $silver
$canvas.Bitmap.Save((Join-Path $assets "splash-icon.png"), [System.Drawing.Imaging.ImageFormat]::Png)
$canvas.Graphics.Dispose(); $canvas.Bitmap.Dispose()

# Notification icon: white on transparency.
$canvas = New-Canvas 192 $null
Draw-Flame $canvas.Graphics 30 30 132 $white
$canvas.Bitmap.Save((Join-Path $assets "notification-icon.png"), [System.Drawing.Imaging.ImageFormat]::Png)
$canvas.Graphics.Dispose(); $canvas.Bitmap.Dispose()

# Web favicon.
$canvas = New-Canvas 64 $bg
Draw-Flame $canvas.Graphics 11 11 42 $silver
$canvas.Bitmap.Save((Join-Path $assets "favicon.png"), [System.Drawing.Imaging.ImageFormat]::Png)
$canvas.Graphics.Dispose(); $canvas.Bitmap.Dispose()

Write-Host "Streak assets generated in $assets"
