const fs = require('fs');
const path = require('path');
const { withDangerousMod } = require('expo/config-plugins');

/**
 * Escribe archivos en android/app/src/main. `getFiles` recibe el paquete, su carpeta
 * de Java y el esquema de enlaces, y devuelve { 'ruta/relativa': contenido }.
 */
module.exports = function withMainSourceFiles(config, getFiles) {
  return withDangerousMod(config, [
    'android',
    (modConfig) => {
      const packageName = modConfig.android.package;
      const main = path.join(modConfig.modRequest.platformProjectRoot, 'app', 'src', 'main');
      const files = getFiles({
        packageName,
        javaDirectory: `java/${packageName.split('.').join('/')}`,
        scheme: modConfig.scheme,
      });
      for (const [file, content] of Object.entries(files)) {
        const target = path.join(main, file);
        fs.mkdirSync(path.dirname(target), { recursive: true });
        fs.writeFileSync(target, content);
      }
      return modConfig;
    },
  ]);
};
