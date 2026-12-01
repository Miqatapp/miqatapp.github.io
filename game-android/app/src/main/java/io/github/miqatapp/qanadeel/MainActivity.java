package io.github.miqatapp.qanadeel;

import android.app.Activity;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import androidx.webkit.WebViewAssetLoader;

/** شاشة واحدة بملء الشاشة تعرض اللعبة المضمّنة في التطبيق. */
public class MainActivity extends Activity {
  private static final String HOST = "appassets.androidplatform.net";
  private static final String START = "https://" + HOST + "/assets/www/game/index.html";
  private WebView web;

  @Override
  protected void onCreate(Bundle state) {
    super.onCreate(state);
    Window w = getWindow();
    w.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    if (Build.VERSION.SDK_INT >= 28) {
      WindowManager.LayoutParams lp = w.getAttributes();
      lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
      w.setAttributes(lp);
    }

    web = new WebView(this);
    web.setBackgroundColor(0xFF0B0612);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setMediaPlaybackRequiresUserGesture(false);
    s.setAllowFileAccess(false);
    s.setAllowContentAccess(false);

    final WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
        .setDomain(HOST)
        .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
        .build();
    web.setWebViewClient(new WebViewClient() {
      @Override
      public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
        return loader.shouldInterceptRequest(req.getUrl());
      }
      @Override
      public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
        return !HOST.equals(req.getUrl().getHost());
      }
    });
    // بدونها ما تظهر نافذة التأكيد (confirm) داخل اللعبة
    web.setWebChromeClient(new WebChromeClient());

    setContentView(web);
    hideBars();
    if (state != null) web.restoreState(state);
    else web.loadUrl(START);
  }

  @SuppressWarnings("deprecation")
  private void hideBars() {
    getWindow().getDecorView().setSystemUiVisibility(
        View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
            | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
            | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);
  }

  @Override
  public void onWindowFocusChanged(boolean focus) {
    super.onWindowFocusChanged(focus);
    if (focus) hideBars();
  }

  @Override
  protected void onPause() {
    super.onPause();
    web.evaluateJavascript("window.__pauseAudio && window.__pauseAudio(true)", null);
    web.onPause();
  }

  @Override
  protected void onResume() {
    super.onResume();
    web.onResume();
    web.evaluateJavascript("window.__pauseAudio && window.__pauseAudio(false)", null);
    hideBars();
  }

  @Override
  protected void onSaveInstanceState(Bundle out) {
    super.onSaveInstanceState(out);
    web.saveState(out);
  }

  // زر الرجوع: يفتح قائمة اللعبة، ومن الشاشة الرئيسية يقفل التطبيق
  @SuppressWarnings("deprecation")
  @Override
  public void onBackPressed() {
    web.evaluateJavascript(
        "(function(){var g=window.__game;if(!g||g.mode==='title')return 'exit';"
            + "if(g.mode==='menu'){g.closeMenu();return 'ok';}"
            + "if(g.mode==='play'&&!g.locked)g.openMenu();return 'ok';})()",
        v -> { if ("\"exit\"".equals(v)) finish(); });
  }

  @Override
  protected void onDestroy() {
    if (web != null) web.destroy();
    super.onDestroy();
  }
}
