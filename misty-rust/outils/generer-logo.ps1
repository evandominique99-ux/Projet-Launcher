# Logo SparnaCraft : une roue dentée (façon mod Create) autour d'un globe, aux couleurs du launcher :
# une version « brume » (thème clair) et une « nuit » (thème sombre).
# Crée assets/logo-brume.png, assets/logo-nuit.png (512 × 512) et assets/icone.ico (version brume).
# Lancer depuis misty-rust : powershell -File outils\generer-logo.ps1

Add-Type -AssemblyName System.Drawing
$ErrorActionPreference = "Stop"
$assets = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot "..\assets"))

function Couleur($hex, $a = 255) {
    [System.Drawing.Color]::FromArgb($a, [Convert]::ToInt32($hex.Substring(1, 2), 16), [Convert]::ToInt32($hex.Substring(3, 2), 16), [Convert]::ToInt32($hex.Substring(5, 2), 16))
}

# les couleurs de chaque version
$BRUME = @{ RoueClair = "#FFFFFF"; RoueFonce = "#AFC4EE"; Contour = "#2C4F9E"; Anneau = "#4F7FE0"; Rivet = "#FFFFFF"; OceanCentre = "#CFE2FF"; OceanBord = "#4F7FE0"; Terre = "#FFFFFF"; TerreOmbre = "#9FB8EA"; Trait = 95; Etoiles = $false }
$NUIT = @{ RoueClair = "#4A639E"; RoueFonce = "#16213F"; Contour = "#7FA6FF"; Anneau = "#0E1527"; Rivet = "#DCE6FF"; OceanCentre = "#3566C8"; OceanBord = "#070B16"; Terre = "#9DB9FF"; TerreOmbre = "#2A3F78"; Trait = 60; Etoiles = $true }

function Dessiner-Logo([int]$taille, $p) {
    $bmp = New-Object System.Drawing.Bitmap $taille, $taille, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = "AntiAlias"
    $g.Clear([System.Drawing.Color]::Transparent)
    $e = $taille / 512.0
    $c = $taille / 2.0

    # ── la roue dentée : 14 dents trapézoïdales autour d'un anneau ──
    $dents = 14
    $rExt = 246 * $e; $rPied = 206 * $e
    $points = New-Object System.Collections.Generic.List[System.Drawing.PointF]
    for ($i = 0; $i -lt $dents; $i++) {
        $a0 = 2 * [Math]::PI * $i / $dents
        $pas = 2 * [Math]::PI / $dents
        foreach ($k in @(@(0.00, $rPied), @(0.14, $rExt), @(0.40, $rExt), @(0.54, $rPied))) {
            $a = $a0 + $k[0] * $pas
            $points.Add((New-Object System.Drawing.PointF ([float]($c + $k[1] * [Math]::Cos($a))), ([float]($c + $k[1] * [Math]::Sin($a)))))
        }
        $a = $a0 + 0.77 * $pas
        $points.Add((New-Object System.Drawing.PointF ([float]($c + $rPied * [Math]::Cos($a))), ([float]($c + $rPied * [Math]::Sin($a)))))
    }
    $roue = New-Object System.Drawing.Drawing2D.GraphicsPath
    $roue.AddPolygon($points.ToArray())
    $laiton = New-Object System.Drawing.Drawing2D.LinearGradientBrush (New-Object System.Drawing.PointF 0, 0), (New-Object System.Drawing.PointF $taille, $taille), (Couleur $p.RoueClair), (Couleur $p.RoueFonce)
    $g.FillPath($laiton, $roue)
    $g.DrawPath((New-Object System.Drawing.Pen (Couleur $p.Contour), ([float](10 * $e))), $roue)

    # anneau intérieur plus sombre, et ses rivets
    $rAnneau = 186 * $e
    $g.FillEllipse((New-Object System.Drawing.SolidBrush (Couleur $p.Anneau)), [float]($c - $rAnneau), [float]($c - $rAnneau), [float](2 * $rAnneau), [float](2 * $rAnneau))
    for ($i = 0; $i -lt 8; $i++) {
        $a = 2 * [Math]::PI * ($i + 0.5) / 8
        $rx = $c + 172 * $e * [Math]::Cos($a); $ry = $c + 172 * $e * [Math]::Sin($a); $rr = 7 * $e
        $g.FillEllipse((New-Object System.Drawing.SolidBrush (Couleur $p.Rivet)), [float]($rx - $rr), [float]($ry - $rr), [float](2 * $rr), [float](2 * $rr))
    }

    # ── le globe ──
    $rGlobe = 156 * $e
    $globe = New-Object System.Drawing.Drawing2D.GraphicsPath
    $globe.AddEllipse([float]($c - $rGlobe), [float]($c - $rGlobe), [float](2 * $rGlobe), [float](2 * $rGlobe))
    $ocean = New-Object System.Drawing.Drawing2D.PathGradientBrush $globe
    $ocean.CenterPoint = New-Object System.Drawing.PointF ([float]($c - 50 * $e)), ([float]($c - 60 * $e))
    $ocean.CenterColor = Couleur $p.OceanCentre
    $ocean.SurroundColors = @((Couleur $p.OceanBord))
    $g.FillPath($ocean, $globe)
    # la nuit : quelques étoiles dans l'océan
    if ($p.Etoiles) {
        foreach ($s in @(@(-90, 60), @(60, -20), @(-40, 120), @(120, 20), @(-130, 10), @(20, -135), @(85, 115))) {
            $rr = 3.5 * $e
            $g.FillEllipse((New-Object System.Drawing.SolidBrush (Couleur "#FFFFFF" 200)), [float]($c + $s[0] * $e - $rr), [float]($c + $s[1] * $e - $rr), [float](2 * $rr), [float](2 * $rr))
        }
    }
    

    $g.SetClip($globe)
    # continents (formes inventées), comme des nappes de brume
    $terre = New-Object System.Drawing.SolidBrush (Couleur $p.Terre)
    $ombre = New-Object System.Drawing.SolidBrush (Couleur $p.TerreOmbre)
    $formes = @(
        @(@(-120, -70), @(-60, -110), @(-10, -95), @(5, -50), @(-30, -20), @(-55, 20), @(-95, 10), @(-130, -25)),
        @(@(30, -120), @(95, -100), @(125, -55), @(100, -20), @(55, -35), @(35, -80)),
        @(@(-20, 25), @(40, 10), @(85, 40), @(70, 95), @(20, 120), @(-15, 85)),
        @(@(95, 60), @(140, 50), @(150, 95), @(115, 110))
    )
    foreach ($f in $formes) {
        $pts = $f | ForEach-Object { New-Object System.Drawing.PointF ([float]($c + $_[0] * $e)), ([float]($c + $_[1] * $e)) }
        $ombrePts = $f | ForEach-Object { New-Object System.Drawing.PointF ([float]($c + ($_[0] + 6) * $e)), ([float]($c + ($_[1] + 8) * $e)) }
        $g.FillClosedCurve($ombre, [System.Drawing.PointF[]]$ombrePts, "Alternate", 0.45)
        $g.FillClosedCurve($terre, [System.Drawing.PointF[]]$pts, "Alternate", 0.45)
    }
    # méridiens et parallèles
    $trait = New-Object System.Drawing.Pen (Couleur "#FFFFFF" $p.Trait), ([float](4 * $e))
    foreach ($k in @(0.35, 0.7)) {
        $w = $rGlobe * $k
        $g.DrawEllipse($trait, [float]($c - $w), [float]($c - $rGlobe), [float](2 * $w), [float](2 * $rGlobe))
        $h = $rGlobe * $k
        $g.DrawEllipse($trait, [float]($c - $rGlobe), [float]($c - $h), [float](2 * $rGlobe), [float](2 * $h))
    }
    $g.DrawLine($trait, [float]$c, [float]($c - $rGlobe), [float]$c, [float]($c + $rGlobe))
    $g.DrawLine($trait, [float]($c - $rGlobe), [float]$c, [float]($c + $rGlobe), [float]$c)
    # reflet
    $reflet = New-Object System.Drawing.Drawing2D.GraphicsPath
    $reflet.AddEllipse([float]($c - 120 * $e), [float]($c - 135 * $e), [float](150 * $e), [float](95 * $e))
    $brillant = New-Object System.Drawing.Drawing2D.PathGradientBrush $reflet
    $brillant.CenterColor = Couleur "#FFFFFF" 110
    $brillant.SurroundColors = @((Couleur "#FFFFFF" 0))
    $g.FillPath($brillant, $reflet)
    $g.ResetClip()
    $g.DrawPath((New-Object System.Drawing.Pen (Couleur $p.Contour), ([float](8 * $e))), $globe)

    $g.Dispose()
    return $bmp
}

(Dessiner-Logo 512 $BRUME).Save((Join-Path $assets "logo-brume.png"), [System.Drawing.Imaging.ImageFormat]::Png)
(Dessiner-Logo 512 $NUIT).Save((Join-Path $assets "logo-nuit.png"), [System.Drawing.Imaging.ImageFormat]::Png)
# icône de la fenêtre (barre des tâches)
(Dessiner-Logo 256 $BRUME).Save((Join-Path $assets "icone.png"), [System.Drawing.Imaging.ImageFormat]::Png)

# icône Windows : plusieurs tailles, chacune en PNG dans le .ico
$tailles = @(256, 64, 48, 32, 16)
$images = foreach ($t in $tailles) {
    $b = Dessiner-Logo $t $BRUME
    $ms = New-Object System.IO.MemoryStream
    $b.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
    , $ms.ToArray()
}
$sortie = New-Object System.IO.MemoryStream
$w = New-Object System.IO.BinaryWriter $sortie
$w.Write([UInt16]0); $w.Write([UInt16]1); $w.Write([UInt16]$tailles.Count)
$decalage = 6 + 16 * $tailles.Count
for ($i = 0; $i -lt $tailles.Count; $i++) {
    $t = $tailles[$i]
    $w.Write([byte]($(if ($t -ge 256) { 0 } else { $t }))); $w.Write([byte]($(if ($t -ge 256) { 0 } else { $t })))
    $w.Write([byte]0); $w.Write([byte]0); $w.Write([UInt16]1); $w.Write([UInt16]32)
    $w.Write([UInt32]$images[$i].Length); $w.Write([UInt32]$decalage)
    $decalage += $images[$i].Length
}
foreach ($im in $images) { $w.Write($im) }
$w.Flush()
[IO.File]::WriteAllBytes((Join-Path $assets "icone.ico"), $sortie.ToArray())
"Logo et icône créés dans $assets"
