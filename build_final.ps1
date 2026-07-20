$ErrorActionPreference = "Stop"
Write-Host "Construyendo APK nativo..."
$env:JAVA_HOME = "C:\Program Files\Android\Android Studio\jbr"
cd android
./gradlew assembleRelease
cd ..

Write-Host "Firmando APK con apksigner (v2/v3 signature)..."
$unsignedApkPath = "android\app\build\outputs\apk\release\app-release-unsigned.apk"
$alignedApkPath = "app-release-final.apk"

$zipalignPath = Get-ChildItem -Path "$env:LOCALAPPDATA\Android\Sdk\build-tools" -Filter "zipalign.exe" -Recurse | Select-Object -First 1 -ExpandProperty FullName
if (Test-Path $alignedApkPath) { Remove-Item $alignedApkPath -Force }
& $zipalignPath -v 4 $unsignedApkPath $alignedApkPath

$apksignerPath = Get-ChildItem -Path "$env:LOCALAPPDATA\Android\Sdk\build-tools" -Filter "apksigner.bat" -Recurse | Select-Object -First 1 -ExpandProperty FullName
& $apksignerPath sign --ks foodie-trail.keystore --ks-pass pass:foodie123 $alignedApkPath

Write-Host "Llamando al script de empaquetado ZIP final..."
.\comprimir_proyecto.ps1

Write-Host "TODO LISTO"
