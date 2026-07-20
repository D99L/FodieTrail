#!/bin/bash

# ==============================================================================
# Script de Compresión de Entrega - Foodie Trail (macOS)
# Asignatura: Programación Aplicaciones Móviles (PGY4221)
# ==============================================================================

clear
echo "======================================================================"
echo "             AUTOMATIZACIÓN: COMPRIMIR PROYECTO PARA ENTREGA          "
echo "======================================================================"

zipName="entrega_actividad_S8.zip"

echo "Preparando el archivo comprimido $zipName..."
echo "Excluyendo node_modules, .angular, .git y directorios de test (cypress/e2e)..."
echo ""

# Eliminar zip anterior si existe
if [ -f "$zipName" ]; then
    rm -f "$zipName"
fi

# Comprimir usando zip de unix con exclusiones
zip -r "$zipName" . \
  -x "node_modules/*" \
  -x ".angular/*" \
  -x ".git/*" \
  -x "cypress/*" \
  -x "e2e/*" \
  -x "*.zip" \
  -x "android/.gradle/*" \
  -x "android/app/build/*" \
  -x "*.DS_Store" \
  -x "android/.DS_Store" \
  -x "src/.DS_Store"

if [ $? -eq 0 ]; then
    echo ""
    echo "PROYECTO COMPRIMIDO EXITOSAMENTE"
    echo "El archivo $zipName está listo para ser entregado en el AVA."
    echo "Ubicación: $(pwd)/$zipName"
    echo "======================================================================"
else
    echo "Error al comprimir el proyecto."
    exit 1
fi
