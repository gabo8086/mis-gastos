const fs = require('fs');
const path = require('path');
const { AndroidConfig, withAndroidManifest, withDangerousMod } = require('expo/config-plugins');

// Widget de la pantalla de inicio: un botón que abre la pantalla de gasto rápido.
// No lee ni muestra datos, por eso no necesita permisos ni tareas en segundo plano.
const CLASS_NAME = 'QuickExpenseWidget';
const ROUTE = 'quick-expense';
const RESOURCE = 'quick_expense_widget';

function providerSource(packageName, scheme) {
  return `package ${packageName};

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.widget.RemoteViews;

public class ${CLASS_NAME} extends AppWidgetProvider {
  @Override
  public void onUpdate(Context context, AppWidgetManager manager, int[] widgetIds) {
    Intent intent = new Intent(
        Intent.ACTION_VIEW, Uri.parse("${scheme}://${ROUTE}"), context, MainActivity.class);
    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
    PendingIntent open = PendingIntent.getActivity(
        context, 0, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

    RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.${RESOURCE});
    views.setOnClickPendingIntent(R.id.${RESOURCE}, open);
    manager.updateAppWidget(widgetIds, views);
  }
}
`;
}

const RESOURCES = {
  [`values/${RESOURCE}.xml`]: `<?xml version="1.0" encoding="utf-8"?>
<resources>
  <string name="${RESOURCE}_label">Gasto rápido</string>
  <string name="${RESOURCE}_description">Registra un gasto escribiendo solo el monto</string>
</resources>
`,
  [`drawable/${RESOURCE}_background.xml`]: `<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
  <gradient android:angle="315" android:startColor="#1B5E20" android:endColor="#43803A" />
  <corners android:radius="24dp" />
</shape>
`,
  [`drawable/${RESOURCE}_badge.xml`]: `<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="oval">
  <solid android:color="#FFE0B2" />
</shape>
`,
  [`layout/${RESOURCE}.xml`]: `<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:id="@+id/${RESOURCE}"
    android:layout_width="match_parent"
    android:layout_height="match_parent"
    android:background="@drawable/${RESOURCE}_background"
    android:contentDescription="@string/${RESOURCE}_description"
    android:gravity="center"
    android:orientation="horizontal"
    android:padding="8dp">
  <TextView
      android:layout_width="36dp"
      android:layout_height="36dp"
      android:background="@drawable/${RESOURCE}_badge"
      android:gravity="center"
      android:importantForAccessibility="no"
      android:text="₡"
      android:textColor="#2A1800"
      android:textSize="18sp"
      android:textStyle="bold" />
  <TextView
      android:layout_width="wrap_content"
      android:layout_height="wrap_content"
      android:ellipsize="end"
      android:importantForAccessibility="no"
      android:maxLines="1"
      android:paddingStart="10dp"
      android:paddingEnd="4dp"
      android:text="@string/${RESOURCE}_label"
      android:textColor="#FFFFFF"
      android:textSize="15sp"
      android:textStyle="bold" />
</LinearLayout>
`,
  [`xml/${RESOURCE}_info.xml`]: `<?xml version="1.0" encoding="utf-8"?>
<appwidget-provider xmlns:android="http://schemas.android.com/apk/res/android"
    android:description="@string/${RESOURCE}_description"
    android:initialLayout="@layout/${RESOURCE}"
    android:minWidth="110dp"
    android:minHeight="40dp"
    android:minResizeWidth="110dp"
    android:minResizeHeight="40dp"
    android:previewLayout="@layout/${RESOURCE}"
    android:resizeMode="horizontal|vertical"
    android:targetCellWidth="2"
    android:targetCellHeight="1"
    android:updatePeriodMillis="0"
    android:widgetCategory="home_screen" />
`,
};

function withReceiver(config) {
  return withAndroidManifest(config, (modConfig) => {
    const application = AndroidConfig.Manifest.getMainApplicationOrThrow(modConfig.modResults);
    const name = `.${CLASS_NAME}`;
    application.receiver = (application.receiver ?? []).filter(
      (receiver) => receiver.$['android:name'] !== name,
    );
    application.receiver.push({
      $: {
        'android:name': name,
        'android:exported': 'false',
        'android:label': `@string/${RESOURCE}_label`,
      },
      'intent-filter': [
        { action: [{ $: { 'android:name': 'android.appwidget.action.APPWIDGET_UPDATE' } }] },
      ],
      'meta-data': [
        {
          $: {
            'android:name': 'android.appwidget.provider',
            'android:resource': `@xml/${RESOURCE}_info`,
          },
        },
      ],
    });
    return modConfig;
  });
}

function withFiles(config) {
  return withDangerousMod(config, [
    'android',
    (modConfig) => {
      const packageName = modConfig.android.package;
      const main = path.join(modConfig.modRequest.platformProjectRoot, 'app', 'src', 'main');
      const write = (file, content) => {
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file, content);
      };
      for (const [file, content] of Object.entries(RESOURCES)) {
        write(path.join(main, 'res', file), content);
      }
      write(
        path.join(main, 'java', ...packageName.split('.'), `${CLASS_NAME}.java`),
        providerSource(packageName, modConfig.scheme),
      );
      return modConfig;
    },
  ]);
}

module.exports = function withQuickExpenseWidget(config) {
  return withFiles(withReceiver(config));
};
