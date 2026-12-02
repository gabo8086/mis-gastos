const { withAppBuildGradle } = require('expo/config-plugins');

// La clave y su contraseña viven fuera del repo, en la carpeta personal del usuario.
// Sin ese archivo el APK de release no se compila: nunca se firma con la clave de prueba.
const MARKER = 'misGastosSigning';
const LOADER = `def ${MARKER}File = new File(System.getProperty('user.home'), '.mis-gastos/firma.properties')
def ${MARKER} = new Properties()
if (${MARKER}File.exists()) {
    ${MARKER}File.withInputStream { ${MARKER}.load(it) }
}
gradle.taskGraph.whenReady { graph ->
    if (!${MARKER}File.exists() && graph.allTasks.any { it.name == 'validateSigningRelease' }) {
        throw new GradleException("Falta la firma de release: \${${MARKER}File}")
    }
}

`;
const SIGNING_CONFIG = `
        release {
            if (${MARKER}File.exists()) {
                storeFile new File(${MARKER}File.parentFile, ${MARKER}['storeFile'])
                storePassword ${MARKER}['storePassword']
                keyAlias ${MARKER}['keyAlias']
                keyPassword ${MARKER}['keyPassword']
            }
        }`;

function replaceOnce(contents, pattern, replacement) {
  if (!pattern.test(contents)) {
    throw new Error(`No se encontró ${pattern} en android/app/build.gradle`);
  }
  return contents.replace(pattern, replacement);
}

module.exports = function withReleaseSigning(config) {
  return withAppBuildGradle(config, (modConfig) => {
    let { contents } = modConfig.modResults;
    if (contents.includes(MARKER)) return modConfig;
    contents = replaceOnce(contents, /^android\s*\{/m, (match) => LOADER + match);
    contents = replaceOnce(contents, /signingConfigs\s*\{/, (match) => match + SIGNING_CONFIG);
    contents = replaceOnce(
      contents,
      /(buildTypes\s*\{[\s\S]*?\brelease\s*\{[\s\S]*?signingConfig\s+signingConfigs\.)debug/,
      (match, before) => `${before}release`,
    );
    modConfig.modResults.contents = contents;
    return modConfig;
  });
};
