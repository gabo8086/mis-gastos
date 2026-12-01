const { withAppBuildGradle } = require('expo/config-plugins');

// En Windows las rutas no pueden pasar de 260 caracteres y las de los objetos de
// C++ se acercan a ese límite. Con esto CMake usa nombres más cortos.
const MARKER = 'CMAKE_OBJECT_PATH_MAX';
const BLOCK = `
        externalNativeBuild {
            cmake {
                arguments "-D${MARKER}=240"
            }
        }`;

module.exports = function withShortNativePaths(config) {
  return withAppBuildGradle(config, (modConfig) => {
    const { contents } = modConfig.modResults;
    if (contents.includes(MARKER)) return modConfig;
    if (!/defaultConfig\s*\{/.test(contents)) {
      throw new Error('No se encontró defaultConfig en android/app/build.gradle');
    }
    modConfig.modResults.contents = contents.replace(/defaultConfig\s*\{/, (match) => match + BLOCK);
    return modConfig;
  });
};
