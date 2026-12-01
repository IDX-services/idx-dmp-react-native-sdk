package com.idxdmpsdkexample;

import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;

import androidx.annotation.NonNull;

import com.facebook.react.bridge.Arguments;
import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;
import com.facebook.react.bridge.WritableArray;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.HashMap;
import java.util.Map;

public class ExampleQaModule extends ReactContextBaseJavaModule {
  private static final String SDK_LOG_MARKER = "[DMP monitoring";
  private static final int MAX_LOG_LINES = 200;
  private static final String PREFS = "dmp-example";
  private static final String PROVIDER_ID_KEY = "providerId";

  ExampleQaModule(ReactApplicationContext context) {
    super(context);
  }

  @NonNull
  @Override
  public String getName() {
    return "ExampleQa";
  }

  @Override
  public Map<String, Object> getConstants() {
    Map<String, Object> constants = new HashMap<>();
    constants.put("env", BuildConfig.DMP_EXAMPLE_ENV);
    constants.put("eventApi", getReactApplicationContext().getString(R.string.dmp_example_event_api));
    constants.put("appVersion", appVersion());
    constants.put("savedProviderId", prefs().getString(PROVIDER_ID_KEY, ""));
    return constants;
  }

  @ReactMethod
  public void saveProviderId(String providerId) {
    prefs().edit().putString(PROVIDER_ID_KEY, providerId).apply();
  }

  @ReactMethod
  public void readSdkLog(Promise promise) {
    new Thread(() -> {
      try {
        promise.resolve(readOwnLog());
      } catch (Exception e) {
        promise.reject("ELOG", e.getMessage(), e);
      }
    }).start();
  }

  @ReactMethod
  public void copyToClipboard(String text) {
    ClipboardManager clipboard = (ClipboardManager) getReactApplicationContext().getSystemService(Context.CLIPBOARD_SERVICE);
    if (clipboard != null) {
      clipboard.setPrimaryClip(ClipData.newPlainText("SDK log", text));
    }
  }

  private WritableArray readOwnLog() throws Exception {
    Process logcat = new ProcessBuilder("logcat", "-d", "-v", "time", "--pid=" + android.os.Process.myPid())
        .redirectErrorStream(true)
        .start();
    Deque<String> lines = new ArrayDeque<>();
    try (BufferedReader reader = new BufferedReader(new InputStreamReader(logcat.getInputStream()))) {
      String line;
      while ((line = reader.readLine()) != null) {
        if (line.contains(SDK_LOG_MARKER)) {
          lines.addLast(line.length() > 18 ? line.substring(6, 18) + " " + line.substring(line.indexOf(SDK_LOG_MARKER)) : line);
          if (lines.size() > MAX_LOG_LINES) {
            lines.removeFirst();
          }
        }
      }
    } finally {
      logcat.destroy();
    }
    WritableArray result = Arguments.createArray();
    for (String line : lines) {
      result.pushString(line);
    }
    return result;
  }

  private String appVersion() {
    try {
      Context context = getReactApplicationContext();
      PackageInfo info = context.getPackageManager().getPackageInfo(context.getPackageName(), 0);
      return info.versionName + " (" + info.versionCode + ")";
    } catch (Exception e) {
      return "?";
    }
  }

  private SharedPreferences prefs() {
    return getReactApplicationContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
  }
}
