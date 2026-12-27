package tj.gta.tajikistan;

import android.app.Activity;
import android.content.res.AssetManager;
import android.net.Uri;
import android.os.Bundle;
import android.view.WindowManager;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.ByteArrayInputStream;
import java.io.FileNotFoundException;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.Locale;

/**
 * GTA «Жизнь Таджикистан» — WebView-обёртка над веб-игрой.
 *
 * Игра раздаётся из assets/www через перехватывающий WebViewClient
 * на виртуальном домене game.tajik.local (без сети и без локального сервера),
 * а запрос three.module.js с CDN подменяется встроенным файлом —
 * приложение полностью работает офлайн.
 */
public class MainActivity extends Activity {

    private static final String LOCAL_HOST = "game.tajik.local";
    private static final String START_URL = "https://" + LOCAL_HOST + "/index.html";

    private WebView webView;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        getWindow().setFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN,
                WindowManager.LayoutParams.FLAG_FULLSCREEN);
        getWindow().getDecorView().setSystemUiVisibility(
                android.view.View.SYSTEM_UI_FLAG_FULLSCREEN
                        | android.view.View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                        | android.view.View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                        | android.view.View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                        | android.view.View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);

        webView = new WebView(this);
        setContentView(webView);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setTextZoom(100);
        settings.setLoadWithOverviewMode(true);
        settings.setUseWideViewPort(true);

        webView.setWebViewClient(new LocalAssetsClient(getAssets()));
        webView.loadUrl(START_URL);
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }

    /** Отдаёт файлы игры из assets/www и подменяет CDN three.js локальной копией. */
    private static class LocalAssetsClient extends WebViewClient {
        private final AssetManager assets;

        LocalAssetsClient(AssetManager assets) {
            this.assets = assets;
        }

        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri url = request.getUrl();
            String full = url.toString();

            // three.js: встроенная копия (офлайн), что бы ни просил importmap
            if (full.contains("three.module.js") || full.contains("three.module.min.js")) {
                return assetResponse("www/vendor/three.module.min.js", "application/javascript");
            }

            // Всё внешнее (если вдруг появится) — обычным сетевым путём
            if (!LOCAL_HOST.equals(url.getHost())) {
                return null;
            }

            String path = url.getPath();
            if (path == null || path.isEmpty() || path.equals("/")) {
                path = "/index.html";
            }
            String clean = path.substring(1);
            if (clean.contains("..")) {
                return emptyResponse();
            }
            return assetResponse("www/" + clean, mimeType(clean));
        }

        private WebResourceResponse assetResponse(String assetPath, String mime) {
            try {
                InputStream in = assets.open(assetPath);
                return new WebResourceResponse(mime, "UTF-8", in);
            } catch (FileNotFoundException e) {
                return emptyResponse();
            } catch (IOException e) {
                return emptyResponse();
            }
        }

        private WebResourceResponse emptyResponse() {
            return new WebResourceResponse("text/plain", "UTF-8",
                    new ByteArrayInputStream(new byte[0]));
        }

        private String mimeType(String cleanPath) {
            String lower = cleanPath.toLowerCase(Locale.US);
            if (lower.endsWith(".html") || lower.endsWith(".htm")) return "text/html";
            if (lower.endsWith(".css")) return "text/css";
            if (lower.endsWith(".js")) return "application/javascript";
            if (lower.endsWith(".json")) return "application/json";
            if (lower.endsWith(".png")) return "image/png";
            if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
            if (lower.endsWith(".svg")) return "image/svg+xml";
            if (lower.endsWith(".ico")) return "image/x-icon";
            return "application/octet-stream";
        }
    }

    // Чтобы компилятор не ругался на неиспользуемый импорт в старых шаблонах
    @SuppressWarnings("unused")
    private static final String UNUSED = StandardCharsets.UTF_8.name();
}
