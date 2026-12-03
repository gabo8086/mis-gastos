const { withAndroidManifest, withMainApplication } = require('expo/config-plugins');

const withMainSourceFiles = require('./withMainSourceFiles');

// Módulo nativo para leer los SMS de confirmación de SINPE. Solo consulta mensajes
// cuyo texto coincide con el patrón que pide la app, y nunca los envía a ningún lado:
// el APK no tiene permiso de internet.
const MODULE_NAME = 'MisGastosSms';
const PERMISSION = 'android.permission.READ_SMS';
const PACKAGE_CLASS = 'SmsReaderPackage';

function moduleSource(packageName) {
  return `package ${packageName};

import android.Manifest;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.net.Uri;
import android.provider.Telephony;

import com.facebook.react.bridge.Arguments;
import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;
import com.facebook.react.bridge.WritableArray;
import com.facebook.react.bridge.WritableMap;

public class SmsReaderModule extends ReactContextBaseJavaModule {
  static final String NAME = "${MODULE_NAME}";
  private static final int MAX_MESSAGES = 500;

  SmsReaderModule(ReactApplicationContext context) {
    super(context);
  }

  @Override
  public String getName() {
    return NAME;
  }

  /**
   * Mensajes de la bandeja "inbox" o "sent", posteriores a sinceMillis, cuyo texto
   * coincide con bodyLike (patrón LIKE de SQLite). Del más antiguo al más reciente.
   */
  @ReactMethod
  public void read(String box, double sinceMillis, String bodyLike, Promise promise) {
    ReactApplicationContext context = getReactApplicationContext();
    if (context.checkSelfPermission(Manifest.permission.READ_SMS)
        != PackageManager.PERMISSION_GRANTED) {
      promise.reject("E_PERMISSION", "Sin permiso para leer SMS");
      return;
    }
    Uri uri = "sent".equals(box) ? Telephony.Sms.Sent.CONTENT_URI : Telephony.Sms.Inbox.CONTENT_URI;
    String[] projection = {
        Telephony.Sms._ID, Telephony.Sms.ADDRESS, Telephony.Sms.BODY, Telephony.Sms.DATE
    };
    String selection = Telephony.Sms.DATE + " > ? AND " + Telephony.Sms.BODY + " LIKE ?";
    String[] args = { String.valueOf((long) sinceMillis), bodyLike };
    WritableArray messages = Arguments.createArray();
    try (Cursor cursor = context.getContentResolver()
        .query(uri, projection, selection, args, Telephony.Sms.DATE + " ASC")) {
      while (cursor != null && cursor.moveToNext() && messages.size() < MAX_MESSAGES) {
        WritableMap message = Arguments.createMap();
        message.putString("id", cursor.getString(0));
        message.putString("address", cursor.getString(1));
        message.putString("body", cursor.getString(2));
        message.putDouble("date", cursor.getLong(3));
        messages.pushMap(message);
      }
      promise.resolve(messages);
    } catch (Exception e) {
      promise.reject("E_READ", e.getMessage(), e);
    }
  }
}
`;
}

function packageSource(packageName) {
  return `package ${packageName};

import com.facebook.react.BaseReactPackage;
import com.facebook.react.bridge.NativeModule;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.module.model.ReactModuleInfo;
import com.facebook.react.module.model.ReactModuleInfoProvider;

import java.util.Collections;

public class ${PACKAGE_CLASS} extends BaseReactPackage {
  @Override
  public NativeModule getModule(String name, ReactApplicationContext context) {
    return SmsReaderModule.NAME.equals(name) ? new SmsReaderModule(context) : null;
  }

  @Override
  public ReactModuleInfoProvider getReactModuleInfoProvider() {
    return () -> Collections.singletonMap(
        SmsReaderModule.NAME,
        new ReactModuleInfo(
            SmsReaderModule.NAME, SmsReaderModule.class.getName(), false, false, false, false));
  }
}
`;
}

function withPermission(config) {
  return withAndroidManifest(config, (modConfig) => {
    const { manifest } = modConfig.modResults;
    const permissions = manifest['uses-permission'] ?? [];
    if (!permissions.some((item) => item.$['android:name'] === PERMISSION)) {
      permissions.push({ $: { 'android:name': PERMISSION } });
    }
    manifest['uses-permission'] = permissions;
    return modConfig;
  });
}

function withPackageRegistered(config) {
  return withMainApplication(config, (modConfig) => {
    const { contents } = modConfig.modResults;
    const line = `add(${PACKAGE_CLASS}())`;
    if (contents.includes(line)) return modConfig;
    const anchor = /PackageList\(this\)\.packages\.apply\s*\{/;
    if (!anchor.test(contents)) {
      throw new Error('No se encontró la lista de paquetes en MainApplication');
    }
    modConfig.modResults.contents = contents.replace(
      anchor,
      (match) => `${match}\n          ${line}`,
    );
    return modConfig;
  });
}

module.exports = function withSmsReader(config) {
  return withMainSourceFiles(
    withPackageRegistered(withPermission(config)),
    ({ packageName, javaDirectory }) => ({
      [`${javaDirectory}/SmsReaderModule.java`]: moduleSource(packageName),
      [`${javaDirectory}/${PACKAGE_CLASS}.java`]: packageSource(packageName),
    }),
  );
};

