Add-Type -AssemblyName System.Drawing

function Generate-SmartScrap-Icons {
    $assetsDir = "c:\SmartScrap\assets"

    # --- 1. Generate icon.png (1024x1024) ---
    $size = 1024
    $bmp = New-Object System.Drawing.Bitmap($size, $size)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic

    # Dark Emerald Background
    $bgBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(13, 56, 35))
    $g.FillRectangle($bgBrush, 0, 0, $size, $size)

    # Subtle concentric eco-ring
    $ringPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(40, 255, 255, 255), 6)
    $g.DrawEllipse($ringPen, 112, 112, 800, 800)

    # Inner bright accent glow circle
    $accentBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(20, 16, 185, 129))
    $g.FillEllipse($accentBrush, 160, 160, 704, 704)

    # Draw Central Recycling Loop Graphic using high quality geometry
    # Arrow 1: Top Right to Left
    $arrowBrush1 = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 16, 185, 129))
    $arrowBrush2 = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 52, 211, 153))
    $whiteBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 255, 255, 255))

    # Leaf emblem in the center
    # Left leaf lobe
    $leafPath = New-Object System.Drawing.Drawing2D.GraphicsPath
    $leafPath.AddBezier(512, 360, 420, 400, 410, 520, 512, 570)
    $leafPath.AddBezier(512, 570, 614, 520, 604, 400, 512, 360)
    $g.FillPath($whiteBrush, $leafPath)

    # Leaf stem & vein
    $stemPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(13, 56, 35), 8)
    $g.DrawLine($stemPen, 512, 380, 512, 555)
    $g.DrawLine($stemPen, 512, 440, 470, 420)
    $g.DrawLine($stemPen, 512, 470, 554, 450)

    # 3 Outer Curved Recycling Flow Bands
    $flowPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(16, 185, 129), 32)
    $flowPen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $flowPen.EndCap = [System.Drawing.Drawing2D.LineCap]::ArrowAnchor
    
    # Arc 1: Top
    $g.DrawArc($flowPen, 260, 260, 504, 504, 210, 100)
    # Arc 2: Bottom Right
    $g.DrawArc($flowPen, 260, 260, 504, 504, 330, 100)
    # Arc 3: Bottom Left
    $g.DrawArc($flowPen, 260, 260, 504, 504, 90, 100)

    # Brand Title: SMART SCRAP
    $fontTitle = New-Object System.Drawing.Font("Arial", 56, [System.Drawing.FontStyle]::Bold)
    $sf = New-Object System.Drawing.StringFormat
    $sf.Alignment = [System.Drawing.StringAlignment]::Center
    $g.DrawString("SMART SCRAP", $fontTitle, $whiteBrush, 512, 800, $sf)

    # Subtitle: RECYCLE & EARN
    $fontSub = New-Object System.Drawing.Font("Arial", 26, [System.Drawing.FontStyle]::Bold)
    $subBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(167, 243, 208))
    $g.DrawString("DOORSTEP RECYCLING", $fontSub, $subBrush, 512, 875, $sf)

    $bmp.Save("$assetsDir\icon.png", [System.Drawing.Imaging.ImageFormat]::Png)
    $g.Dispose()
    $bmp.Dispose()
    Write-Output "Generated icon.png"

    # --- 2. Generate android-icon-foreground.png (512x512 transparent) ---
    $fSize = 512
    $fBmp = New-Object System.Drawing.Bitmap($fSize, $fSize)
    $fg = [System.Drawing.Graphics]::FromImage($fBmp)
    $fg.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $fg.Clear([System.Drawing.Color]::Transparent)

    # Scale down geometry for 512x512 with safe padding (center 360x360)
    $fgWhite = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::White)
    $fgGreen = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(16, 185, 129))

    # Center circle badge
    $fgBadge = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(235, 13, 56, 35))
    $fg.FillEllipse($fgBadge, 96, 96, 320, 320)

    # Leaf inside badge
    $fLeaf = New-Object System.Drawing.Drawing2D.GraphicsPath
    $fLeaf.AddBezier(256, 170, 205, 195, 200, 265, 256, 295)
    $fLeaf.AddBezier(256, 295, 312, 265, 307, 195, 256, 170)
    $fg.FillPath($fgWhite, $fLeaf)

    $fStem = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(13, 56, 35), 4)
    $fg.DrawLine($fStem, 256, 180, 256, 285)

    # Flow arcs around leaf
    $fFlowPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(16, 185, 129), 16)
    $fFlowPen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $fFlowPen.EndCap = [System.Drawing.Drawing2D.LineCap]::ArrowAnchor
    $fg.DrawArc($fFlowPen, 136, 136, 240, 240, 210, 100)
    $fg.DrawArc($fFlowPen, 136, 136, 240, 240, 330, 100)
    $fg.DrawArc($fFlowPen, 136, 136, 240, 240, 90, 100)

    # Foreground text
    $fFont = New-Object System.Drawing.Font("Arial", 22, [System.Drawing.FontStyle]::Bold)
    $fg.DrawString("SMART SCRAP", $fFont, $fgWhite, 256, 345, $sf)

    $fBmp.Save("$assetsDir\android-icon-foreground.png", [System.Drawing.Imaging.ImageFormat]::Png)
    $fg.Dispose()
    $fBmp.Dispose()
    Write-Output "Generated android-icon-foreground.png"

    # --- 3. Generate android-icon-background.png (512x512) ---
    $bBmp = New-Object System.Drawing.Bitmap(512, 512)
    $bgG = [System.Drawing.Graphics]::FromImage($bBmp)
    $bBgBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(13, 56, 35))
    $bgG.FillRectangle($bBgBrush, 0, 0, 512, 512)
    $bBmp.Save("$assetsDir\android-icon-background.png", [System.Drawing.Imaging.ImageFormat]::Png)
    $bgG.Dispose()
    $bBmp.Dispose()
    Write-Output "Generated android-icon-background.png"

    # --- 4. Generate splash-icon.png (512x512) ---
    $sBmp = New-Object System.Drawing.Bitmap(512, 512)
    $sg = [System.Drawing.Graphics]::FromImage($sBmp)
    $sg.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $sg.Clear([System.Drawing.Color]::Transparent)

    # Leaf & Recycling Motif
    $sLeaf = New-Object System.Drawing.Drawing2D.GraphicsPath
    $sLeaf.AddBezier(256, 150, 195, 180, 190, 260, 256, 295)
    $sLeaf.AddBezier(256, 295, 322, 260, 317, 180, 256, 150)
    $sg.FillPath($whiteBrush, $sLeaf)

    $sStem = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(13, 56, 35), 5)
    $sg.DrawLine($sStem, 256, 160, 256, 285)

    $sFlowPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(16, 185, 129), 18)
    $sFlowPen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $sFlowPen.EndCap = [System.Drawing.Drawing2D.LineCap]::ArrowAnchor
    $sg.DrawArc($sFlowPen, 116, 116, 280, 280, 210, 100)
    $sg.DrawArc($sFlowPen, 116, 116, 280, 280, 330, 100)
    $sg.DrawArc($sFlowPen, 116, 116, 280, 280, 90, 100)

    $sTitleFont = New-Object System.Drawing.Font("Arial", 32, [System.Drawing.FontStyle]::Bold)
    $sg.DrawString("Smart Scrap", $sTitleFont, $whiteBrush, 256, 355, $sf)

    $sTagFont = New-Object System.Drawing.Font("Arial", 14, [System.Drawing.FontStyle]::Bold)
    $sTagBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(167, 243, 208))
    $sg.DrawString("DOORSTEP RECYCLING PLATFORM", $sTagFont, $sTagBrush, 256, 405, $sf)

    $sBmp.Save("$assetsDir\splash-icon.png", [System.Drawing.Imaging.ImageFormat]::Png)
    $sg.Dispose()
    $sBmp.Dispose()
    Write-Output "Generated splash-icon.png"
}

Generate-SmartScrap-Icons
