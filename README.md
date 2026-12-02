# mis-gastos
Aplicación de uso personal que brinda un CRUD de gastos personales con la posibilidad de asignarle una categoría a cada gasto, teniendo apartados de gastos por un lapso indicado, filtros de búsqueda y creación de nuevas categorías.

## Stack

TypeScript, Expo y React Native. Solo Android. Los datos se guardan únicamente en el dispositivo.

## Desarrollo

Requisitos: Node.js, un JDK (`JAVA_HOME`) y el SDK de Android (`ANDROID_HOME`).

```bash
npm install
npm run android     # compila e instala en un emulador o dispositivo
npm run typecheck
npm test
```

La carpeta `android/` se genera automáticamente y no se versiona.

## Generar el APK

En PowerShell, desde la raíz del proyecto:

```powershell
$env:JAVA_HOME = "C:\Program Files\Java\jdk-21.0.12.1"
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
$env:NODE_ENV = "production"
npx expo prebuild --platform android --clean
cd android
.\gradlew --no-daemon --max-workers=1 "-Pkotlin.compiler.execution.strategy=in-process" "-PreactNativeArchitectures=arm64-v8a" :app:assembleRelease -x lintVitalRelease -x lintVitalAnalyzeRelease -x lintVitalReportRelease
```

El resultado queda en `android/app/build/outputs/apk/release/app-release.apk`. Las opciones de Gradle reducen el uso de memoria.

Antes de cada APK nuevo, sube `version` y `versionCode` en `app.json`. Así se instala encima del anterior y conserva los datos.

### Firma

El APK de release se firma con una clave que no está en el repositorio. Se lee de `%USERPROFILE%\.mis-gastos\`:

- `mis-gastos.keystore`: la clave.
- `firma.properties`: `storeFile`, `storePassword`, `keyAlias` y `keyPassword`.

Sin esos archivos la compilación de release falla. Guarda una copia de ambos en un lugar seguro: si se pierden, no se puede actualizar la app sin desinstalarla.
