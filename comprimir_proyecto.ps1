# ==============================================================================
# Script de Compresion de Entrega - Foodie Trail
# Asignatura: Programacion Aplicaciones Moviles (PGY4221)
# ==============================================================================

Clear-Host
Write-Host "======================================================================" -ForegroundColor Cyan
Write-Host "             AUTOMATIZACION: COMPRIMIR PROYECTO PARA ENTREGA          " -ForegroundColor Cyan
Write-Host "======================================================================" -ForegroundColor Cyan

$zipName = "entrega_EFT_Adolfo_Leal.zip"
$tempPath = "..\temp_entrega"

# Asegurarse de que no exista un temporal viejo
if (Test-Path $tempPath) {
    Remove-Item $tempPath -Recurse -Force
}

# Crear el directorio temporal
New-Item -ItemType Directory -Path $tempPath | Out-Null

Write-Host "Copiando archivos del proyecto (excluyendo node_modules y cypress)..." -ForegroundColor Yellow

# Lista de carpetas/archivos a copiar
Get-ChildItem -Path . | Where-Object {
    $_.Name -ne "node_modules" -and
    $_.Name -ne "cypress" -and
    $_.Name -ne "e2e" -and
    $_.Name -ne ".angular" -and
    $_.Name -ne ".git" -and
    $_.Name -ne "duoc-PGY2221-main" -and
    $_.Name -ne $zipName -and
    $_.Name -ne "e2_adolfo_leal_S6.zip"
} | ForEach-Object {
    Copy-Item -Path $_.FullName -Destination $tempPath -Recurse -Force
}

# Verificar y mover la clave de firma y la APK si existen
Write-Host "Empaquetando en archivo ZIP..." -ForegroundColor Yellow

$destinationZip = "..\$zipName"
if (Test-Path $destinationZip) {
    Remove-Item $destinationZip -Force
}

# Comprimir la carpeta temporal
Compress-Archive -Path "$tempPath\*" -DestinationPath $destinationZip -Force

# Eliminar carpeta temporal
Remove-Item $tempPath -Recurse -Force

# Mover el zip final a la raiz del proyecto para conveniencia
Move-Item $destinationZip -Destination "." -Force

Write-Host ""
Write-Host "PROYECTO COMPRIMIDO EXITOSAMENTE" -ForegroundColor Green
Write-Host "El archivo $zipName esta listo para ser entregado." -ForegroundColor Green
Write-Host "Ubicacion: $((Get-Location).Path)\$zipName" -ForegroundColor Green
Write-Host "======================================================================" -ForegroundColor Green
