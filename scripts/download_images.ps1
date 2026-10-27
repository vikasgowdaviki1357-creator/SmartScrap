$images = @{
    'hero_environment.jpg' = 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=800&q=80'
    'paper.jpg'            = 'https://images.unsplash.com/photo-1603484477859-abe6a73f9366?w=800&q=80'
    'plastic.jpg'          = 'https://images.unsplash.com/photo-1530587191325-3db32d826c18?w=800&q=80'
    'metal.jpg'            = 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=800&q=80'
    'cardboard.jpg'        = 'https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?w=800&q=80'
    'ewaste.jpg'           = 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=800&q=80'
    'glass.jpg'            = 'https://images.unsplash.com/photo-1513836279014-a89f7a76ae86?w=800&q=80'
    'collector.jpg'        = 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&q=80'
    'banner.jpg'           = 'https://images.unsplash.com/photo-1611284446314-60a58ac0deb9?w=800&q=80'
}

foreach ($item in $images.GetEnumerator()) {
    $outFile = "c:\SmartScrap\assets\images\" + $item.Key
    try {
        Invoke-WebRequest -Uri $item.Value -OutFile $outFile -TimeoutSec 15
        Write-Output "Downloaded $($item.Key)"
    } catch {
        Write-Output "Failed $($item.Key)"
    }
}
