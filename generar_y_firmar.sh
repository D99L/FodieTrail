#!/bin/bash

# ==============================================================================
# Script de Compilación, Firma y Empaquetado de App - Foodie Trail (macOS)
# Asignatura: Programación Aplicaciones Móviles (PGY4221)
# ==============================================================================

clear
echo "======================================================================"
echo "             AUTOMATIZACIÓN: GENERAR Y FIRMAR APP - FOODIE TRAIL      "
echo "======================================================================"

# 1. Verificar Node.js y dependencias
echo ""
echo "[1/7] Verificando dependencias del proyecto..."
if ! command -v npm &> /dev/null; then
    echo "Error: Node.js no está instalado en el sistema. Por favor, instálalo."
    exit 1
fi

if [ ! -d "node_modules" ]; then
    echo "Carpeta node_modules no encontrada. Instalando dependencias (npm install)..."
    npm install
fi

# 2. Verificar JDK (Java)
echo ""
echo "[2/7] Verificando entorno de Java (JDK)..."
if [ -z "$JAVA_HOME" ]; then
    # Intentar buscar rutas comunes en macOS
    common_java_paths=(
        "/Applications/Android Studio.app/Contents/jbr/Contents/Home"
        "/Applications/Android Studio.app/Contents/jre/Contents/Home"
        "/Library/Java/JavaVirtualMachines/jdk-17.jdk/Contents/Home"
        "/Library/Java/JavaVirtualMachines/jdk-11.jdk/Contents/Home"
        "/Library/Java/JavaVirtualMachines/zulu-17.jdk/Contents/Home"
    )
    for path in "${common_java_paths[@]}"; do
        if [ -d "$path" ]; then
            export JAVA_HOME="$path"
            break
        fi
    done
fi

if [ -z "$JAVA_HOME" ] || [ ! -d "$JAVA_HOME" ]; then
    echo "Advertencia: No se detectó JAVA_HOME configurado en el sistema."
    echo "Por favor ingresa la ruta absoluta de tu JDK de Java (Ej: /Applications/Android Studio.app/Contents/jbr/Contents/Home):"
    read -r user_input_java
    if [ -d "$user_input_java" ]; then
        export JAVA_HOME="$user_input_java"
        echo "JAVA_HOME asignado temporalmente a: $JAVA_HOME"
    else
        echo "Error: Ruta inválida. La compilación de Android requiere Java JDK."
        exit 1
    fi
else
    echo "Java JDK encontrado en: $JAVA_HOME"
fi

# 3. Verificar Android SDK
echo ""
echo "[3/7] Verificando SDK de Android..."
if [ -z "$ANDROID_HOME" ]; then
    default_sdk="$HOME/Library/Android/sdk"
    if [ -d "$default_sdk" ]; then
        export ANDROID_HOME="$default_sdk"
    fi
fi

if [ -z "$ANDROID_HOME" ] || [ ! -d "$ANDROID_HOME" ]; then
    echo "Advertencia: No se detectó la variable ANDROID_HOME configurada."
    echo "Por favor ingresa la ruta de tu Android SDK (Ej: $HOME/Library/Android/sdk):"
    read -r user_input_sdk
    if [ -d "$user_input_sdk" ]; then
        export ANDROID_HOME="$user_input_sdk"
        echo "ANDROID_HOME asignado temporalmente a: $ANDROID_HOME"
    else
        echo "Error: Ruta inválida. Se requiere Android SDK para compilar la aplicación."
        exit 1
    fi
else
    echo "Android SDK encontrado en: $ANDROID_HOME"
fi

# Añadir herramientas del SDK al PATH
export PATH="$PATH:$ANDROID_HOME/platform-tools:$ANDROID_HOME/tools:$ANDROID_HOME/build-tools/30.0.3:$ANDROID_HOME/build-tools/34.0.0:$ANDROID_HOME/build-tools/35.0.0"

# 4. Compilar aplicación web
echo ""
echo "[4/7] Compilando la aplicación web de producción..."
npm run build

if [ $? -ne 0 ]; then
    echo "Error: Falló la compilación de Angular/Ionic."
    exit 1
fi

# 5. Sincronizar o agregar Plataforma Android
echo ""
echo "[5/7] Sincronizando plataforma Android con Capacitor..."
if [ ! -d "android" ]; then
    echo "Plataforma Android no encontrada. Agregando con Capacitor..."
    npx cap add android
else
    npx cap sync android
fi

# 6. Generar Keystore y firmar APK
echo ""
echo "[6/7] Proceso de Firma Digital (Keystore)..."
keystore_name="foodie-trail.keystore"
alias_name="foodie_trail_key"

if [ ! -f "$keystore_name" ]; then
    echo "No se encontró el almacén de claves (keystore) $keystore_name."
    echo "¿Deseas generar una nueva clave de firma ahora? (S/N):"
    read -r generar_key
    if [[ "$generar_key" =~ ^[SsYy]([Ii])?$ ]]; then
        echo "Generando clave con keytool de forma automatizada..."
        "$JAVA_HOME/bin/keytool" -genkey -v -keystore "$keystore_name" \
            -alias "$alias_name" -keyalg RSA -keysize 2048 -validity 10000 \
            -storepass duoc123 -keypass duoc123 \
            -dname "CN=Adolfo Leal, OU=Informatica, O=DuocUC, L=Santiago, S=Santiago, C=CL"
        
        if [ $? -ne 0 ]; then
            echo "Error: Falló la generación de la firma digital con keytool."
            exit 1
        fi
        echo "Clave de firma creada exitosamente con contraseñas 'duoc123'."
    else
        echo "Atención: La firma manual requiere de un archivo Keystore. Asegúrate de colocarlo en esta carpeta como $keystore_name."
    fi
else
    echo "Keystore $keystore_name encontrado."
fi

# 7. Compilar release usando Gradle
echo ""
echo "[7/7] Compilando APK y App Bundle (.aab) nativos de producción..."
cd android || exit

# Asegurar permisos de ejecución para gradlew
chmod +x gradlew

# Compilar archivo .aab (Google App Bundle)
echo "Compilando archivo .aab (Google App Bundle)..."
./gradlew bundleRelease

# Compilar archivo .apk de producción sin firmar
echo "Compilando archivo .apk de producción..."
./gradlew assembleRelease

cd ..

# Rutas de resultados
unsigned_apk_path="android/app/build/outputs/apk/release/app-release-unsigned.apk"
signed_apk_path="app-release-signed.apk"
aligned_apk_path="app-release-final.apk"
aab_path="android/app/build/outputs/bundle/release/app-release.aab"

if [ -f "$unsigned_apk_path" ]; then
    echo ""
    echo "Firmando APK con jarsigner..."
    if [ -f "$keystore_name" ]; then
        "$JAVA_HOME/bin/jarsigner" -verbose -sigalg SHA256withRSA -digestalg SHA-256 \
            -keystore "$keystore_name" -storepass duoc123 -keypass duoc123 \
            "$unsigned_apk_path" "$alias_name"
        
        # Buscar zipalign en build-tools de Android
        echo "Buscando herramienta zipalign..."
        zipalign_path=$(find "$ANDROID_HOME/build-tools" -name "zipalign" | head -n 1)
        
        if [ -n "$zipalign_path" ] && [ -f "$zipalign_path" ]; then
            echo "Alineando APK con zipalign..."
            rm -f "$aligned_apk_path"
            "$zipalign_path" -v 4 "$unsigned_apk_path" "$aligned_apk_path"
            echo ""
            echo "APK FINAL FIRMADO Y OPTIMIZADO LISTO: $aligned_apk_path"
        else
            echo "Advertencia: No se encontró la herramienta zipalign. El APK firmado se copia sin alinear."
            cp "$unsigned_apk_path" "$aligned_apk_path"
        fi
    else
        echo "Advertencia: No se pudo firmar el APK automáticamente porque no se encuentra el archivo $keystore_name."
    fi
else
    # A veces el output de Gradle se llama app-release.apk (en nuevas versiones)
    alternative_apk_path="android/app/build/outputs/apk/release/app-release.apk"
    if [ -f "$alternative_apk_path" ]; then
        echo "Firmando APK con jarsigner..."
        "$JAVA_HOME/bin/jarsigner" -verbose -sigalg SHA256withRSA -digestalg SHA-256 \
            -keystore "$keystore_name" -storepass duoc123 -keypass duoc123 \
            "$alternative_apk_path" "$alias_name"
        
        zipalign_path=$(find "$ANDROID_HOME/build-tools" -name "zipalign" | head -n 1)
        if [ -n "$zipalign_path" ] && [ -f "$zipalign_path" ]; then
            rm -f "$aligned_apk_path"
            "$zipalign_path" -v 4 "$alternative_apk_path" "$aligned_apk_path"
            echo "APK FINAL FIRMADO Y OPTIMIZADO LISTO: $aligned_apk_path"
        else
            cp "$alternative_apk_path" "$aligned_apk_path"
        fi
    else
        echo "Error: No se encontró la APK compilada en: $unsigned_apk_path"
    fi
fi

if [ -f "$aab_path" ]; then
    cp "$aab_path" "app-release.aab"
    echo "App Bundle (.aab) para Play Store copiado a la raíz: app-release.aab"
fi

echo ""
echo "                       PROCESO TERMINADO CON ÉXITO                    "
echo "======================================================================"
