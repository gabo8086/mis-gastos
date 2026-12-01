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
