# ==============================================================================
# Script de Compilacion, Firma y Empaquetado de App - Foodie Trail
# Asignatura: Programacion Aplicaciones Moviles (PGY4221)
# ==============================================================================

Clear-Host
Write-Host "======================================================================" -ForegroundColor Cyan
Write-Host "             AUTOMATIZACION: GENERAR Y FIRMAR APP - FOODIE TRAIL      " -ForegroundColor Cyan
Write-Host "======================================================================" -ForegroundColor Cyan

# 1. Verificar Node.js y dependencias
Write-Host ""
Write-Host "[1/7] Verificando dependencias del proyecto..." -ForegroundColor Yellow
if (!(Get-Command "npm" -ErrorAction SilentlyContinue)) {
    Write-Error "Error: Node.js no esta instalado en el sistema. Por favor, instalalo antes de continuar."
    exit 1
}

if (!(Test-Path "node_modules")) {
    Write-Host "Carpeta node_modules no encontrada. Instalando dependencias (npm install)..." -ForegroundColor Gray
    npm install
}

# 2. Verificar JDK (Java)
Write-Host ""
Write-Host "[2/7] Verificando entorno de Java (JDK)..." -ForegroundColor Yellow
$javaPath = $env:JAVA_HOME
if ([string]::IsNullOrEmpty($javaPath)) {
    # Intentar buscar en rutas comunes
    $commonJavaPaths = @(
        "C:\Program Files\Android\Android Studio\jbr",
        "C:\Program Files\Java\jdk1.8.0_261",
        "C:\Program Files\Java\jdk-17",
        "C:\Program Files\Java\jdk-11"
    )
    foreach ($path in $commonJavaPaths) {
        if (Test-Path $path) {
            $javaPath = $path
            $env:JAVA_HOME = $path
            break
        }
    }
}

if ([string]::IsNullOrEmpty($javaPath) -or !(Test-Path $javaPath)) {
    Write-Warning "Advertencia: No se detecto JAVA_HOME configurado en el sistema."
    Write-Host "Por favor ingresa la ruta absoluta de tu JDK de Java (Ej: C:\Program Files\Android\Android Studio\jbr):" -ForegroundColor Cyan
    $userInputJava = Read-Host
    if (Test-Path $userInputJava) {
        $env:JAVA_HOME = $userInputJava
        $javaPath = $userInputJava
        Write-Host "JAVA_HOME asignado temporalmente a: $javaPath" -ForegroundColor Green
    } else {
        Write-Error "Ruta invalida. La compilacion de Android requiere Java JDK."
        exit 1
    }
} else {
    Write-Host "Java JDK encontrado en: $javaPath" -ForegroundColor Green
}

# 3. Verificar Android SDK
Write-Host ""
Write-Host "[3/7] Verificando SDK de Android..." -ForegroundColor Yellow
$sdkPath = $env:ANDROID_HOME
if ([string]::IsNullOrEmpty($sdkPath)) {
    $userHome = $env:USERPROFILE
    $defaultSdk = $userHome + "\AppData\Local\Android\Sdk"
    if (Test-Path $defaultSdk) {
        $env:ANDROID_HOME = $defaultSdk
        $sdkPath = $defaultSdk
    }
}

if ([string]::IsNullOrEmpty($sdkPath) -or !(Test-Path $sdkPath)) {
    Write-Warning "Advertencia: No se detecto la variable ANDROID_HOME configurada."
    Write-Host "Por favor ingresa la ruta de tu Android SDK (Ej: C:\Users\Adolfo\AppData\Local\Android\Sdk):" -ForegroundColor Cyan
    $userInputSdk = Read-Host
    if (Test-Path $userInputSdk) {
        $env:ANDROID_HOME = $userInputSdk
        $sdkPath = $userInputSdk
        Write-Host "ANDROID_HOME asignado temporalmente a: $sdkPath" -ForegroundColor Green
    } else {
        Write-Error "Ruta invalida. Se requiere Android SDK para compilar la aplicacion."
        exit 1
    }
} else {
    Write-Host "Android SDK encontrado en: $sdkPath" -ForegroundColor Green
}

# Anadir herramientas del SDK al PATH
$env:PATH = $env:PATH + ";" + $sdkPath + "\platform-tools;" + $sdkPath + "\tools;" + $sdkPath + "\build-tools\30.0.3;" + $sdkPath + "\build-tools\34.0.0"

# 4. Compilar aplicacion web
Write-Host ""
Write-Host "[4/7] Compilando la aplicacion web de produccion..." -ForegroundColor Yellow
npm run build

if ($LASTEXITCODE -ne 0) {
    Write-Error "Error: Fallo la compilacion de Angular/Ionic."
    exit 1
}

# 5. Sincronizar o agregar Plataforma Android
Write-Host ""
Write-Host "[5/7] Sincronizando plataforma Android con Capacitor..." -ForegroundColor Yellow
if (!(Test-Path "android")) {
    Write-Host "Plataforma Android no encontrada. Agregando con Capacitor..." -ForegroundColor Gray
    npx cap add android
} else {
    npx cap sync android
}

# 6. Generar Keystore y firmar APK
Write-Host ""
Write-Host "[6/7] Proceso de Firma Digital (Keystore)..." -ForegroundColor Yellow
$keystoreName = "foodie-trail.keystore"
$aliasName = "foodie_trail_key"

if (!(Test-Path $keystoreName)) {
    Write-Host "No se encontro el almacen de claves (keystore) $keystoreName." -ForegroundColor Gray
    Write-Host "Deseas generar una nueva clave de firma ahora? (S/N):" -ForegroundColor Cyan
    $generarKey = Read-Host
    if ($generarKey.ToUpper() -eq "S" -or $generarKey.ToUpper() -eq "SI") {
        Write-Host "Generando clave con keytool... Ingresa los datos solicitados en la consola." -ForegroundColor Cyan
        $keytoolExe = $javaPath + "\bin\keytool.exe"
        & $keytoolExe -genkey -v -keystore $keystoreName -alias $aliasName -keyalg RSA -keysize 2048 -validity 10000
        if ($LASTEXITCODE -ne 0) {
            Write-Error "Error: Fallo la generacion de la firma digital con keytool."
            exit 1
        }
        Write-Host "Clave de firma creada exitosamente." -ForegroundColor Green
    } else {
        Write-Warning "Atencion: La firma manual requiere de un archivo Keystore. Asegurate de colocarlo en esta carpeta como $keystoreName."
    }
} else {
    Write-Host "Keystore $keystoreName encontrado." -ForegroundColor Green
}

# Compilar release usando Gradle
Write-Host ""
Write-Host "[7/7] Compilando APK y App Bundle (.aab) nativos de produccion..." -ForegroundColor Yellow
Set-Location android

# Compilar AAB (App Bundle) para Play Store
Write-Host "Compilando archivo .aab (Google App Bundle)..." -ForegroundColor Gray
.\gradlew.bat bundleRelease

# Compilar APK para pruebas
Write-Host "Compilando archivo .apk de produccion..." -ForegroundColor Gray
.\gradlew.bat assembleRelease

Set-Location ..

# Rutas de resultados
$unsignedApkPath = "android\app\build\outputs\apk\release\app-release-unsigned.apk"
$signedApkPath = "app-release-signed.apk"
$alignedApkPath = "app-release-final.apk"
$aabPath = "android\app\build\outputs\bundle\release\app-release.aab"

if (Test-Path $unsignedApkPath) {
    Write-Host ""
    Write-Host "Firmando APK con jarsigner..." -ForegroundColor Yellow
    if (Test-Path $keystoreName) {
        $jarsignerExe = $javaPath + "\bin\jarsigner.exe"
        & $jarsignerExe -verbose -sigalg SHA1withRSA -digestalg SHA1 -keystore $keystoreName $unsignedApkPath $aliasName
        
        # Buscar zipalign en build-tools de Android
        $zipalignPath = Get-ChildItem -Path ($sdkPath + "\build-tools") -Filter "zipalign.exe" -Recurse | Select-Object -First 1 -ExpandProperty FullName
        if ($zipalignPath) {
            Write-Host "Alineando APK con zipalign..." -ForegroundColor Yellow
            if (Test-Path $alignedApkPath) { Remove-Item $alignedApkPath -Force }
            & $zipalignPath -v 4 $unsignedApkPath $alignedApkPath
            Write-Host ""
            Write-Host "APK FINAL FIRMADO Y OPTIMIZADO LISTO: $alignedApkPath" -ForegroundColor Green
        } else {
            Write-Warning "Advertencia: No se encontro la herramienta zipalign.exe en el Android SDK. El APK fue firmado pero no alineado."
        }
    } else {
        Write-Warning "Advertencia: No se pudo firmar el APK automaticamente porque no se encuentra el archivo $keystoreName."
    }
} else {
    Write-Error "Error: No se encontro la APK compilada en: $unsignedApkPath"
}

if (Test-Path $aabPath) {
    Copy-Item $aabPath "app-release.aab" -Force
    Write-Host "App Bundle (.aab) para Play Store generado con exito: app-release.aab" -ForegroundColor Green
}

Write-Host ""
Write-Host "                       PROCESO TERMINADO CON EXITO                    " -ForegroundColor Green
Write-Host "======================================================================" -ForegroundColor Green
