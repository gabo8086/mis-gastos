const { AndroidConfig, withAndroidManifest } = require('expo/config-plugins');

const withMainSourceFiles = require('./withMainSourceFiles');

// Atajo que aparece al mantener presionado el ícono de la app. Android cierra las
// pantallas abiertas de la tarea donde inicia un atajo estático, y se perdería un gasto
// a medio escribir. Por eso inicia en una actividad invisible con su propia tarea.
const CLASS_NAME = 'QuickExpenseShortcutActivity';
const ROUTE = 'quick-expense';
const RESOURCE = 'quick_expense_shortcut';
const SHORTCUTS_METADATA = 'android.app.shortcuts';

function activitySource(packageName, scheme) {
  return `package ${packageName};

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;

public class ${CLASS_NAME} extends Activity {
  @Override
  protected void onCreate(Bundle savedInstanceState) {
    super.onCreate(savedInstanceState);
    Intent intent = new Intent(
        Intent.ACTION_VIEW, Uri.parse("${scheme}://${ROUTE}"), this, MainActivity.class);
    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
    startActivity(intent);
    finish();
  }
}
`;
}

function resources(packageName) {
  return {
    [`res/values/${RESOURCE}.xml`]: `<?xml version="1.0" encoding="utf-8"?>
<resources>
  <string name="${RESOURCE}_label">Gasto rápido</string>
  <string name="${RESOURCE}_description">Registrar un gasto rápido</string>
</resources>
`,
    [`res/drawable/${RESOURCE}_foreground.xml`]: `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="108"
    android:viewportHeight="108">
  <path
      android:fillColor="#FFE0B2"
      android:pathData="M50,36h8v14h14v8h-14v14h-8v-14h-14v-8h14z" />
</vector>
`,
    [`res/drawable/${RESOURCE}_background.xml`]: `<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="oval">
  <solid android:color="#1B5E20" />
</shape>
`,
    // Android 7, que no tiene íconos adaptables.
    [`res/drawable/${RESOURCE}_icon.xml`]: `<?xml version="1.0" encoding="utf-8"?>
<layer-list xmlns:android="http://schemas.android.com/apk/res/android">
  <item android:drawable="@drawable/${RESOURCE}_background" />
  <item android:drawable="@drawable/${RESOURCE}_foreground" />
</layer-list>
`,
    [`res/drawable-anydpi-v26/${RESOURCE}_icon.xml`]: `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
  <background android:drawable="@color/${RESOURCE}_color" />
  <foreground android:drawable="@drawable/${RESOURCE}_foreground" />
</adaptive-icon>
`,
    [`res/values/${RESOURCE}_color.xml`]: `<?xml version="1.0" encoding="utf-8"?>
<resources>
  <color name="${RESOURCE}_color">#1B5E20</color>
</resources>
`,
    [`res/xml/${RESOURCE}.xml`]: `<?xml version="1.0" encoding="utf-8"?>
<shortcuts xmlns:android="http://schemas.android.com/apk/res/android">
  <shortcut
      android:enabled="true"
      android:icon="@drawable/${RESOURCE}_icon"
      android:shortcutId="quick_expense"
      android:shortcutLongLabel="@string/${RESOURCE}_description"
      android:shortcutShortLabel="@string/${RESOURCE}_label">
    <intent
        android:action="android.intent.action.VIEW"
        android:targetClass="${packageName}.${CLASS_NAME}"
        android:targetPackage="${packageName}" />
  </shortcut>
</shortcuts>
`,
  };
}

function withManifestEntries(config) {
  return withAndroidManifest(config, (modConfig) => {
    const manifest = modConfig.modResults;
    const application = AndroidConfig.Manifest.getMainApplicationOrThrow(manifest);
    const mainActivity = AndroidConfig.Manifest.getMainActivityOrThrow(manifest);
    const name = `.${CLASS_NAME}`;

    mainActivity['meta-data'] = (mainActivity['meta-data'] ?? []).filter(
      (item) => item.$['android:name'] !== SHORTCUTS_METADATA,
    );
    mainActivity['meta-data'].push({
      $: { 'android:name': SHORTCUTS_METADATA, 'android:resource': `@xml/${RESOURCE}` },
    });

    application.activity = application.activity.filter(
      (activity) => activity.$['android:name'] !== name,
    );
    application.activity.push({
      $: {
        'android:name': name,
        'android:exported': 'false',
        'android:excludeFromRecents': 'true',
        'android:taskAffinity': '',
        'android:theme': '@android:style/Theme.NoDisplay',
      },
    });
    return modConfig;
  });
}

module.exports = function withQuickExpenseShortcut(config) {
  return withMainSourceFiles(
    withManifestEntries(config),
    ({ packageName, javaDirectory, scheme }) => ({
      ...resources(packageName),
      [`${javaDirectory}/${CLASS_NAME}.java`]: activitySource(packageName, scheme),
    }),
  );
};
