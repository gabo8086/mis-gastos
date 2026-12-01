const fs = require('fs');
const path = require('path');
const { withDangerousMod } = require('expo/config-plugins');

// Los datos no salen del dispositivo: el APK de release no lleva permiso de red
// ni de superposición. En debug se conservan porque Metro y el menú de
// desarrollo los necesitan.
const REMOVED_IN_RELEASE = [
  'android.permission.INTERNET',
  'android.permission.SYSTEM_ALERT_WINDOW',
];

const RELEASE_MANIFEST = `<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    xmlns:tools="http://schemas.android.com/tools">
${REMOVED_IN_RELEASE.map(
  (name) => `    <uses-permission android:name="${name}" tools:node="remove" />`,
).join('\n')}
</manifest>
`;

module.exports = function withMinimalReleasePermissions(config) {
  return withDangerousMod(config, [
    'android',
    (modConfig) => {
      const directory = path.join(
        modConfig.modRequest.platformProjectRoot,
        'app',
        'src',
        'release',
      );
      fs.mkdirSync(directory, { recursive: true });
      fs.writeFileSync(path.join(directory, 'AndroidManifest.xml'), RELEASE_MANIFEST);
      return modConfig;
    },
  ]);
};
