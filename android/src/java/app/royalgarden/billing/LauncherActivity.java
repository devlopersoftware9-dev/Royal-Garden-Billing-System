package app.royalgarden.billing;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ComponentName;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.widget.Toast;
import androidx.browser.customtabs.CustomTabColorSchemeParams;
import androidx.browser.customtabs.CustomTabsClient;
import androidx.browser.customtabs.CustomTabsServiceConnection;
import androidx.browser.customtabs.CustomTabsSession;
import androidx.browser.trusted.TrustedWebActivityIntentBuilder;
import java.util.Collections;

/** Opens the billing site full screen in the phone's own browser engine (Trusted Web Activity), so login, printing, downloads and updates work as on the site. */
public class LauncherActivity extends Activity {
    private static final Uri HOME = Uri.parse("https://royal-garden-billing.web.app/");
    private static final int BRAND = 0xFF5B3486;
    private boolean launched, bound;

    private final CustomTabsServiceConnection connection = new CustomTabsServiceConnection() {
        @Override public void onCustomTabsServiceConnected(ComponentName name, CustomTabsClient client) {
            if (launched || isFinishing()) return;
            client.warmup(0L);
            CustomTabsSession session = client.newSession(null);
            if (session == null) { openInBrowser(); return; }
            CustomTabColorSchemeParams colors = new CustomTabColorSchemeParams.Builder().setToolbarColor(BRAND).setNavigationBarColor(BRAND).build();
            try {
                new TrustedWebActivityIntentBuilder(HOME).setDefaultColorSchemeParams(colors).build(session).launchTrustedWebActivity(LauncherActivity.this);
                launched = true;
            } catch (ActivityNotFoundException e) { openInBrowser(); }
        }
        @Override public void onServiceDisconnected(ComponentName name) { }
    };

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        if (state != null && state.getBoolean("launched")) { finish(); return; }
        // Chrome first: other default browsers (Opera Mini and similar) may not show the site full screen.
        String browser = CustomTabsClient.getPackageName(this, Collections.singletonList("com.android.chrome"), true);
        if (browser == null) browser = CustomTabsClient.getPackageName(this, null);
        if (browser != null) bound = CustomTabsClient.bindCustomTabsService(this, browser, connection);
        if (!bound) openInBrowser();
    }

    @Override protected void onRestart() { super.onRestart(); if (launched) finish(); }
    @Override protected void onSaveInstanceState(Bundle state) { super.onSaveInstanceState(state); state.putBoolean("launched", launched); }
    @Override protected void onDestroy() { super.onDestroy(); if (bound) unbindService(connection); }

    private void openInBrowser() {
        launched = true;
        try { startActivity(new Intent(Intent.ACTION_VIEW, HOME)); }
        catch (ActivityNotFoundException e) { Toast.makeText(this, "Install Google Chrome to use this app", Toast.LENGTH_LONG).show(); }
        finish();
    }
}
