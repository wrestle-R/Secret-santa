package app.russel.secretsanta;

import android.content.SharedPreferences;
import android.content.res.Configuration;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

public class MainActivity extends BridgeActivity {
    static final String PREFS_NAME = "secret_santa_theme";
    static final String KEY_LIGHT = "light";
    private static final int LIGHT_BG = Color.parseColor("#E6F6F2");
    private static final int DARK_BG = Color.parseColor("#062E2E");

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(ThemeBarsPlugin.class);
        super.onCreate(savedInstanceState);
        applySavedTheme();
        getWindow().getDecorView().post(this::applySavedTheme);
    }

    @Override
    public void onResume() {
        super.onResume();
        applySavedTheme();
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            applySavedTheme();
        }
    }

    @Override
    public void onConfigurationChanged(Configuration newConfig) {
        super.onConfigurationChanged(newConfig);
        applySavedTheme();
        getWindow().getDecorView().post(this::applySavedTheme);
    }

    void saveAndApplyTheme(boolean light) {
        getSharedPreferences(PREFS_NAME, MODE_PRIVATE)
            .edit()
            .putBoolean(KEY_LIGHT, light)
            .apply();
        applyTheme(light);
    }

    private void applySavedTheme() {
        SharedPreferences prefs = getSharedPreferences(PREFS_NAME, MODE_PRIVATE);
        applyTheme(prefs.getBoolean(KEY_LIGHT, false));
    }

    private void applyTheme(boolean light) {
        int bgColor = light ? LIGHT_BG : DARK_BG;
        Window window = getWindow();
        View decorView = window.getDecorView();
        decorView.setBackgroundColor(bgColor);
        if (bridge != null && bridge.getWebView() != null) {
            bridge.getWebView().setBackgroundColor(bgColor);
        }
        applyLegacyBarColors(window, bgColor);
        WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(window, decorView);
        controller.setAppearanceLightStatusBars(light);
        controller.setAppearanceLightNavigationBars(light);
    }

    @SuppressWarnings("deprecation")
    private void applyLegacyBarColors(Window window, int bgColor) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.VANILLA_ICE_CREAM) {
            window.setStatusBarColor(bgColor);
            window.setNavigationBarColor(bgColor);
        }
    }

    @CapacitorPlugin(name = "ThemeBars")
    public static class ThemeBarsPlugin extends Plugin {
        @PluginMethod
        public void setTheme(PluginCall call) {
            boolean light = Boolean.TRUE.equals(call.getBoolean("light", false));
            getBridge().executeOnMainThread(() -> {
                if (getActivity() instanceof MainActivity main) {
                    main.saveAndApplyTheme(light);
                }
                call.resolve();
            });
        }
    }
}
