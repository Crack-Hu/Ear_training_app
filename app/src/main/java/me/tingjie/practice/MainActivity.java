package me.tingjie.practice;

import android.Manifest;
import android.annotation.SuppressLint;
import android.annotation.TargetApi;
import android.app.Activity;
import android.content.pm.ActivityInfo;
import android.content.pm.PackageManager;
import android.content.res.Configuration;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.HapticFeedbackConstants;
import android.view.MotionEvent;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebMessage;
import android.webkit.WebMessagePort;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.TextView;
import android.window.OnBackInvokedDispatcher;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;

/** Standalone trainer. Only local assets, no JavaScript interface or network permission. */
public final class MainActivity extends Activity {
    private static final String ASSETS = "https://appassets.androidplatform.net/";
    private static final String ORIGIN = ASSETS + "index.html";
    private static final int TUNER_AUDIO = 1;
    private PermissionRequest pendingAudio;
    private WebView page;
    private WebMessagePort pagePort;
    private FrameLayout frame;
    private boolean touching;
    private boolean mutedKeyHold;

    @SuppressWarnings("deprecation")
    @SuppressLint("SetJavaScriptEnabled")
    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        final String html;
        try (InputStream source = getAssets().open("index.html");
             ByteArrayOutputStream content = new ByteArrayOutputStream()) {
            byte[] chunk = new byte[16384];
            for (int n; (n = source.read(chunk)) != -1; ) content.write(chunk, 0, n);
            // Supply the saved choice before first paint. WebView's own storage may
            // still be waiting to flush if the process is stopped right after a tap.
            String initial = systemMode() + ":" + getPreferences(MODE_PRIVATE).getString("theme", "");
            html = new String(content.toByteArray(), StandardCharsets.UTF_8)
                .replace("data-android=\"\"", "data-android=\"" + initial + "\"");
        } catch (IOException ex) {
            TextView label = new TextView(this);
            label.setText(R.string.load_error);
            label.setGravity(android.view.Gravity.CENTER);
            setContentView(label);
            return;
        }

        frame = new FrameLayout(this);
        // PhoneWindow.getInsetsController() needs the decor created by setContentView.
        setContentView(frame);
        if (Build.VERSION.SDK_INT >= 30) {
            Bars.apply(getWindow(), frame);
        }
        page = new WebView(this);
        // A chord stays down until the last finger lifts. Leave the touch
        // stream with WebView so pointer capture, key slides and taps still work.
        page.setOnTouchListener((view, event) -> {
            switch (event.getActionMasked()) {
                case MotionEvent.ACTION_DOWN:
                    finishTouch();
                    touching = true;
                    break;
                case MotionEvent.ACTION_UP:
                case MotionEvent.ACTION_CANCEL:
                    finishTouch();
                    break;
            }
            return false;
        });
        frame.addView(page, new FrameLayout.LayoutParams(-1, -1));
        setSurface(getPreferences(MODE_PRIVATE).getInt("surface", getColor(R.color.surface)));

        WebSettings settings = page.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setAllowFileAccessFromFileURLs(false);
        settings.setAllowUniversalAccessFromFileURLs(false);
        settings.setBlockNetworkLoads(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setSupportMultipleWindows(false);
        settings.setGeolocationEnabled(false);
        settings.setTextZoom(100);

        page.setWebChromeClient(new WebChromeClient() {
            // The offline page changes its title on piano entry and on return to the menu.
            // Same-document history navigation does not reliably notify WebViewClient.
            @Override public void onReceivedTitle(WebView view, String title) {
                int orientation = "听阶 · 随身钢琴".equals(title)
                    ? ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE
                    : ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED;
                if (getRequestedOrientation() != orientation) setRequestedOrientation(orientation);
            }
            @Override public void onPermissionRequest(PermissionRequest request) {
                Uri origin = request.getOrigin();
                String[] resources = request.getResources();
                if (!"https".equals(origin.getScheme()) ||
                        !"appassets.androidplatform.net".equals(origin.getAuthority()) ||
                        resources.length != 1 ||
                        !PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(resources[0]) ||
                        pendingAudio != null) {
                    request.deny();
                    return;
                }
                if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
                    request.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
                } else {
                    pendingAudio = request;
                    requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, TUNER_AUDIO);
                }
            }
            @Override public void onPermissionRequestCanceled(PermissionRequest request) {
                if (request == pendingAudio) pendingAudio = null;
            }
        });
        page.setWebViewClient(new WebViewClient() {
            @Override public void onPageFinished(WebView view, String url) {
                if (page == null || pagePort != null || !allowed(url)) return;
                // Only the bundled page receives this origin-bound channel.
                WebMessagePort[] pair = view.createWebMessageChannel();
                pagePort = pair[0];
                pagePort.setWebMessageCallback(new WebMessagePort.WebMessageCallback() {
                    @Override public void onMessage(WebMessagePort port, WebMessage message) {
                        String value = message.getData();
                        if (page == null || value == null) return;
                        if ("piano:down".equals(value)) {
                            if (!page.hasWindowFocus()) return;
                            // The parent supplies one keyboard tap. Suppress WebView's
                            // delayed long-press feedback only during this gesture.
                            if (touching && page.isHapticFeedbackEnabled()) {
                                page.setHapticFeedbackEnabled(false);
                                mutedKeyHold = true;
                            }
                            frame.performHapticFeedback(HapticFeedbackConstants.KEYBOARD_TAP);
                            return;
                        }
                        if (!value.matches("[a-z]{1,16}:(auto|light|dark):#[0-9a-fA-F]{6}")) return;
                        int split = value.lastIndexOf(':');
                        int color = Color.parseColor(value.substring(split + 1));
                        setSurface(color);
                        getPreferences(MODE_PRIVATE).edit()
                            .putString("theme", value.substring(0, split))
                            .putInt("surface", color).apply();
                    }
                });
                view.postWebMessage(new WebMessage("tingjie:" + systemMode(),
                    new WebMessagePort[]{pair[1]}), Uri.parse(ASSETS));
            }
            private boolean allowed(String url) {
                return ORIGIN.equals(url) || url.startsWith(ORIGIN + "#");
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return !allowed(request.getUrl().toString());
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, String url) {
                return !allowed(url);
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                String scheme = request.getUrl().getScheme();
                if ("data".equals(scheme) || "blob".equals(scheme) || "about".equals(scheme)) return null;
                if (request.isForMainFrame() && allowed(request.getUrl().toString())) {
                    return new WebResourceResponse("text/html", "utf-8",
                        new ByteArrayInputStream(html.getBytes(StandardCharsets.UTF_8)));
                }
                String url = request.getUrl().toString();
                if (!request.isForMainFrame() && url.startsWith(ASSETS)) {
                    String path = url.substring(ASSETS.length());
                    boolean css = "styles.css".equals(path);
                    if (css || path.matches("js/[a-z]+\\.js") || "audio/piano.js".equals(path)) {
                        try {
                            return new WebResourceResponse(css ? "text/css" : "application/javascript",
                                "utf-8", getAssets().open(path));
                        } catch (IOException ex) {
                            return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found",
                                null, new ByteArrayInputStream(new byte[0]));
                        }
                    }
                }
                return new WebResourceResponse("text/plain", "utf-8", 403, "Offline", null,
                        new ByteArrayInputStream(new byte[0]));
            }
        });
        if (Build.VERSION.SDK_INT >= 33) Back.install(this);
        // A stable HTTPS origin enables localStorage and pushes to same-page history.
        // WebView loads the supplied bytes directly. It never fetches the origin URL.
        page.loadDataWithBaseURL(ORIGIN, html, "text/html", "UTF-8", ORIGIN);
    }

    private void finishTouch() {
        touching = false;
        if (mutedKeyHold) {
            page.setHapticFeedbackEnabled(true);
            mutedKeyHold = false;
        }
    }

    private String systemMode() {
        int night = getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK;
        return night == Configuration.UI_MODE_NIGHT_YES ? "dark" : "light";
    }

    @Override public void onConfigurationChanged(Configuration config) {
        super.onConfigurationChanged(config);
        if (pagePort != null) pagePort.postMessage(new WebMessage(systemMode()));
    }

    @SuppressWarnings("deprecation")
    private void setSurface(int color) {
        frame.setBackgroundColor(color);
        page.setBackgroundColor(color);
        boolean light = Color.luminance(color) > 0.5;
        Window window = getWindow();
        if (Build.VERSION.SDK_INT >= 30) {
            Bars.icons(window, light);
        } else {
            window.setStatusBarColor(color);
            int flags = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
            if (Build.VERSION.SDK_INT >= 26) {
                window.setNavigationBarColor(color);
                flags |= View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
            } else {
                window.setNavigationBarColor(light ? getColor(R.color.forest) : color);
            }
            window.getDecorView().setSystemUiVisibility(light ? flags : 0);
        }
    }

    @Override public void onRequestPermissionsResult(int code, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(code, permissions, results);
        if (code != TUNER_AUDIO || pendingAudio == null) return;
        PermissionRequest request = pendingAudio;
        pendingAudio = null;
        if (results.length == 1 && results[0] == PackageManager.PERMISSION_GRANTED) {
            request.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
        } else {
            request.deny();
        }
    }

    private void stepBack() {
        if (page != null && page.canGoBack()) page.goBack();
        else finish();
    }
    @SuppressWarnings("deprecation")
    @Override public void onBackPressed() { stepBack(); }
    @Override protected void onResume() {
        super.onResume();
        if (page != null) page.onResume();
    }
    @Override protected void onPause() {
        finishTouch();
        // The microphone permission dialog pauses the activity. Keep its pending
        // getUserMedia request alive unless the app actually leaves the screen.
        if (page != null && pendingAudio == null) page.onPause();
        super.onPause();
    }
    @Override protected void onStop() {
        if (pendingAudio != null) {
            pendingAudio.deny();
            pendingAudio = null;
            page.onPause();
        }
        super.onStop();
    }
    @Override protected void onDestroy() {
        if (pagePort != null) {
            pagePort.close();
            pagePort = null;
        }
        if (pendingAudio != null) {
            pendingAudio.deny();
            pendingAudio = null;
        }
        if (page != null) {
            if (page.getParent() instanceof FrameLayout) ((FrameLayout) page.getParent()).removeView(page);
            page.destroy();
            page = null;
        }
        super.onDestroy();
    }

    @TargetApi(33)
    private static final class Back {
        static void install(MainActivity activity) {
            activity.getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                OnBackInvokedDispatcher.PRIORITY_DEFAULT, activity::stepBack);
        }
    }

    @TargetApi(30)
    @SuppressWarnings("deprecation")
    private static final class Bars {
        static void apply(Window window, FrameLayout frame) {
            window.setDecorFitsSystemWindows(false);
            window.setStatusBarColor(Color.TRANSPARENT);
            window.setNavigationBarColor(Color.TRANSPARENT);
            window.setNavigationBarContrastEnforced(false);
            frame.setOnApplyWindowInsetsListener((target, insets) -> {
                Insets padding = insets.getInsets(WindowInsets.Type.systemBars() |
                    WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                target.setPadding(padding.left, padding.top, padding.right, padding.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        static void icons(Window window, boolean light) {
            int flags = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS |
                        WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
            WindowInsetsController bars = window.getInsetsController();
            if (bars != null) bars.setSystemBarsAppearance(light ? flags : 0, flags);
        }
    }
}
