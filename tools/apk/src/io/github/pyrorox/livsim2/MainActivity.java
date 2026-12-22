package io.github.pyrorox.livsim2;

import android.app.Activity;
import android.content.ContentValues;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.res.AssetManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.provider.MediaStore;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;

/**
 * Liv Sim 2 som app: spelet körs i en WebView från https://appassets.androidplatform.net/ (samma adress hela tiden,
 * så sparningen i localStorage ligger kvar). Filerna kommer från den senast nedladdade versionen (Uppdaterare),
 * annars från versionen som följde med appen (assets/spel). Spelet når appen via window.LivApk (js/apk.js).
 */
public class MainActivity extends Activity {
    static final String VARD = "appassets.androidplatform.net";
    static final String START = "https://" + VARD + "/index.html";
    static final int VALJ_FIL = 7, NOTISER = 8;
    String notisSvar;           // id som väntar på svar om notiser

    WebView web;
    static MainActivity aktiv;   // för beskedet från Installation
    AppUppdatering app = new AppUppdatering();
    volatile boolean installerar;
    Uppdaterare upd;
    File spel;                  // den aktiva nedladdade versionen, eller null (assets/spel)
    ValueCallback<Uri[]> filSvar;
    volatile boolean hamtar;

    static final Map<String, String> TYP = new HashMap<>();
    static {
        String[][] t = { { "html", "text/html" }, { "js", "text/javascript" }, { "css", "text/css" }, { "json", "application/json" },
            { "png", "image/png" }, { "jpg", "image/jpeg" }, { "webp", "image/webp" }, { "svg", "image/svg+xml" }, { "glb", "model/gltf-binary" },
            { "mp3", "audio/mpeg" }, { "ogg", "audio/ogg" }, { "wav", "audio/wav" }, { "txt", "text/plain" }, { "ico", "image/x-icon" } };
        for (String[] a : t) TYP.put(a[0], a[1]);
    }

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        requestWindowFeature(Window.FEATURE_NO_TITLE);
        aktiv = this;
        upd = new Uppdaterare(getFilesDir());
        spel = upd.aktiv();
        web = new WebView(this);
        setContentView(web);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setCacheMode(WebSettings.LOAD_NO_CACHE);   // filerna kommer redan från telefonen
        web.setBackgroundColor(0xFFBFE6A8);   // samma som startskärmen tills spelet har ritat
        web.addJavascriptInterface(new Bro(), "LivApk");
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) { return fil(r.getUrl()); }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if (VARD.equals(u.getHost())) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception e) { /* ingen app för länken */ }
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (filSvar != null) filSvar.onReceiveValue(null);
                filSvar = cb;
                try { startActivityForResult(p.createIntent(), VALJ_FIL); }
                catch (Exception e) { filSvar = null; return false; }
                return true;
            }
        });
        if (b != null) web.restoreState(b); else web.loadUrl(START);
    }

    /** En fil från spelets mapp (nedladdad eller med appen). */
    WebResourceResponse fil(Uri u) {
        if (!VARD.equals(u.getHost())) return null;
        String p = u.getPath() == null ? "" : u.getPath().replaceFirst("^/+", "");
        if (p.isEmpty()) p = "index.html";
        if (p.contains("..")) return svar404();
        String ext = p.lastIndexOf('.') >= 0 ? p.substring(p.lastIndexOf('.') + 1).toLowerCase() : "";
        String typ = TYP.containsKey(ext) ? TYP.get(ext) : "application/octet-stream";
        try {
            InputStream in;
            File f = spel != null ? new File(spel, p) : null;
            if (f != null && f.isFile()) in = new FileInputStream(f);
            else if (spel != null) return svar404();          // en nedladdad version blandas aldrig med den som följde med appen
            else in = getAssets().open("spel/" + p, AssetManager.ACCESS_STREAMING);
            WebResourceResponse r = new WebResourceResponse(typ, typ.startsWith("text/") || ext.equals("json") || ext.equals("svg") ? "utf-8" : null, in);
            Map<String, String> h = new HashMap<>(); h.put("Cache-Control", "no-cache"); h.put("Access-Control-Allow-Origin", "*");
            r.setResponseHeaders(h);
            return r;
        } catch (IOException e) { return svar404(); }
    }
    WebResourceResponse svar404() {
        WebResourceResponse r = new WebResourceResponse("text/plain", "utf-8", new java.io.ByteArrayInputStream(new byte[0]));
        r.setStatusCodeAndReasonPhrase(404, "Not Found"); return r;
    }

    String medfoljande() {
        try { return new String(Uppdaterare.lasAlla(getAssets().open("spel/version.txt")), StandardCharsets.UTF_8).trim(); }
        catch (IOException e) { return "okänd"; }
    }

    void svara(String id, JSONObject o) {
        final String js = "window.apkSvar&&apkSvar(" + JSONObject.quote(id) + "," + o.toString() + ")";
        runOnUiThread(() -> web.evaluateJavascript(js, null));
    }
    static JSONObject obj(Object... kv) {
        JSONObject o = new JSONObject();
        try { for (int i = 0; i + 1 < kv.length; i += 2) o.put((String) kv[i], kv[i + 1]); } catch (Exception e) { /* tomt */ }
        return o;
    }

    /** window.LivApk i spelet. Svaren kommer tillbaka via window.apkSvar(id, svar). */
    class Bro {
        @JavascriptInterface public String version() { String v = upd.aktivVersion(); return v != null ? v : medfoljande(); }
        @JavascriptInterface public String medfoljandeVersion() { return medfoljande(); }
        @JavascriptInterface public boolean nedladdad() { return spel != null; }
        @JavascriptInterface public String appVersion() {
            try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionName; } catch (Exception e) { return "?"; }
        }

        /** Kollar vilken version som finns på GitHub. */
        @JavascriptInterface public void sok(final String id) {
            new Thread(() -> {
                try { Uppdaterare.Info i = upd.sok(); svara(id, obj("ok", true, "version", i.version, "filer", i.filer.size())); }
                catch (Exception e) { svara(id, obj("ok", false, "fel", String.valueOf(e.getMessage()))); }
            }).start();
        }

        /** Laddar ner den senaste versionen från GitHub. Svarar med steg (klara/av) och till sist ok eller fel. */
        @JavascriptInterface public void uppdatera(final String id) {
            if (hamtar) { svara(id, obj("ok", false, "fel", "En uppdatering pågår redan.")); return; }
            hamtar = true;
            new Thread(() -> {
                try {
                    Uppdaterare.Info i = upd.sok();
                    final long[] sist = { 0 };
                    String v = upd.uppdatera(i, (k, av) -> {
                        long nu = System.currentTimeMillis();
                        if (nu - sist[0] > 150 || k == av) { sist[0] = nu; svara(id, obj("steg", true, "klara", k, "av", av)); }
                    });
                    svara(id, obj("ok", true, "version", v));
                } catch (Exception e) { svara(id, obj("ok", false, "fel", String.valueOf(e.getMessage()))); }
                finally { hamtar = false; }
            }).start();
        }

        /** Startar om spelet med den nyss nedladdade versionen. */
        @JavascriptInterface public void starta() {
            runOnUiThread(() -> { spel = upd.aktiv(); web.clearCache(true); web.loadUrl(START); });
        }

        /** Tillbaka till versionen som följde med appen. */
        @JavascriptInterface public void aterstall() {
            runOnUiThread(() -> { upd.aterstall(); spel = null; web.clearCache(true); web.loadUrl(START); });
        }

        /** Får appen visa notiser? */
        @JavascriptInterface public boolean notiserTillatna() { return Notiser.tillaten(MainActivity.this); }

        /** Ber om lov att visa notiser (Android 13+). Svarar med { ok }. */
        @JavascriptInterface public void begarNotiser(final String id) {
            runOnUiThread(() -> {
                if (Notiser.tillaten(MainActivity.this)) { svara(id, obj("ok", true)); return; }
                if (Build.VERSION.SDK_INT >= 33) { notisSvar = id; requestPermissions(new String[] { "android.permission.POST_NOTIFICATIONS" }, NOTISER); return; }
                // äldre Android: notiserna är avstängda i telefonens inställningar
                try { startActivity(new Intent("android.settings.APP_NOTIFICATION_SETTINGS").putExtra("android.provider.extra.APP_PACKAGE", getPackageName())); } catch (Exception e) { /* finns inte */ }
                svara(id, obj("ok", false));
            });
        }

        /** En notis direkt (spelet går i bakgrunden). */
        @JavascriptInterface public void notis(String titel, String text) { Notiser.visa(MainActivity.this, Math.abs(text.hashCode() % 1000), titel, text); }

        /** Påminnelser när appen är stängd: [{ om: minuter, titel, text }]. */
        @JavascriptInterface public void planera(String json) { Notiser.planera(MainActivity.this, json); }

        /** navigator.vibrate: ett tal (ms) eller en lista [på, av, på, …]. */
        @JavascriptInterface public void vibrera(String m) {
            try {
                Vibrator v = (Vibrator) getSystemService(VIBRATOR_SERVICE); if (v == null || !v.hasVibrator()) return;
                long[] l;
                if (m.trim().startsWith("[")) { JSONArray a = new JSONArray(m); l = new long[a.length() + 1]; for (int i = 0; i < a.length(); i++) l[i + 1] = Math.max(0, Math.min(2000, a.optLong(i))); }
                else l = new long[] { 0, Math.max(0, Math.min(2000, Long.parseLong(m.trim()))) };
                long sum = 0; for (long x : l) sum += x; if (sum == 0) { v.cancel(); return; }
                if (Build.VERSION.SDK_INT >= 26) v.vibrate(VibrationEffect.createWaveform(l, -1)); else v.vibrate(l, -1);
            } catch (Exception e) { /* ogiltigt mönster */ }
        }

        /** Helskärm utan statusrad och navigeringsfält (sparas i appen). */
        @JavascriptInterface public boolean helskarm() { return prefs().getBoolean("helskarm", true); }
        @JavascriptInterface public void sattHelskarm(boolean pa) { prefs().edit().putBoolean("helskarm", pa).apply(); runOnUiThread(MainActivity.this::skarm); }

        /** Finns en nyare app (APK) på GitHub? Svarar med { ok, ny, kod, namn, mb }. */
        @JavascriptInterface public void sokApp(final String id) {
            new Thread(() -> {
                try {
                    AppUppdatering.Info i = app.sok(); int nu = versionKod();
                    svara(id, obj("ok", true, "ny", i.kod > nu, "kod", i.kod, "namn", i.namn, "mb", Math.round(i.storlek / 104857.6) / 10.0));
                } catch (Exception e) { svara(id, obj("ok", false, "fel", String.valueOf(e.getMessage()))); }
            }).start();
        }

        /** Laddar ner den nya appen och lämnar den till Android. Svarar med steg (procent) och till sist { ok } eller { ok: false, fel, tillstand }. */
        @JavascriptInterface public void installeraApp(final String id) {
            if (Build.VERSION.SDK_INT >= 26 && !getPackageManager().canRequestPackageInstalls()) {
                // första gången: Liv Sim 2 måste få installera appar (Android visar inställningen)
                runOnUiThread(() -> { try { startActivity(new Intent("android.settings.MANAGE_UNKNOWN_APP_SOURCES", Uri.parse("package:" + getPackageName()))); } catch (Exception e) { /* finns inte */ } });
                svara(id, obj("ok", false, "tillstand", true, "fel", "Tillåt Liv Sim 2 att installera appar och tryck igen."));
                return;
            }
            if (installerar) { svara(id, obj("ok", false, "fel", "Appen laddas redan ner.")); return; }
            installerar = true;
            new Thread(() -> {
                try {
                    AppUppdatering.Info i = app.sok();
                    if (i.kod <= versionKod()) { svara(id, obj("ok", false, "fel", "Du har redan den senaste appen.")); return; }
                    final long[] sist = { -1 };
                    byte[] b = app.hamta(i, (klart, av) -> { long p = klart * 100 / Math.max(1, av); if (p != sist[0]) { sist[0] = p; svara(id, obj("steg", true, "procent", p)); } });
                    try { save(); } catch (Exception e) { /* sparas ändå i onPause */ }
                    Installation.installera(MainActivity.this, b);
                    svara(id, obj("ok", true));
                } catch (Exception e) { svara(id, obj("ok", false, "fel", String.valueOf(e.getMessage()))); }
                finally { installerar = false; }
            }).start();
        }

        /** Sparar en sparfil i Hämtade filer. Svarar med var den hamnade, eller ett tomt svar. */
        @JavascriptInterface public String sparaFil(String namn, String text) {
            namn = namn.replaceAll("[^A-Za-z0-9åäöÅÄÖ._-]", "-");
            byte[] b = text.getBytes(StandardCharsets.UTF_8);
            try {
                if (Build.VERSION.SDK_INT >= 29) {
                    ContentValues v = new ContentValues();
                    v.put(MediaStore.Downloads.DISPLAY_NAME, namn);
                    v.put(MediaStore.Downloads.MIME_TYPE, "application/json");
                    v.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/Liv Sim 2");
                    Uri u = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                    if (u == null) throw new IOException("ingen plats");
                    try (OutputStream o = getContentResolver().openOutputStream(u)) { if (o == null) throw new IOException("ingen plats"); o.write(b); }
                    return "Hämtade filer/Liv Sim 2/" + namn;
                }
                File d = new File(getExternalFilesDir(null), "sparfiler"); d.mkdirs();
                try (FileOutputStream o = new FileOutputStream(new File(d, namn))) { o.write(b); }
                return d.getAbsolutePath() + "/" + namn;
            } catch (Exception e) { return ""; }
        }
    }

    int versionKod() {
        try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionCode; } catch (Exception e) { return 0; }
    }
    void save() { runOnUiThread(() -> web.evaluateJavascript("try{if(typeof G!=='undefined'&&G&&typeof save==='function')save()}catch(e){}", null)); }
    /** Installationen gick inte: spelet visar varför (js/apk.js). */
    void appFel(String fel) { runOnUiThread(() -> web.evaluateJavascript("window.apkAppFel&&apkAppFel(" + JSONObject.quote(fel) + ")", null)); }

    SharedPreferences prefs() { return getSharedPreferences("app", MODE_PRIVATE); }

    /** Helskärm: systemfälten göms och visas en stund om man drar från kanten. */
    void skarm() {
        boolean pa = prefs().getBoolean("helskarm", true);
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(!pa);
            WindowInsetsController c = getWindow().getInsetsController(); if (c == null) return;
            if (pa) { c.hide(WindowInsets.Type.systemBars()); c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE); }
            else c.show(WindowInsets.Type.systemBars());
        } else {
            getWindow().getDecorView().setSystemUiVisibility(pa ? View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION : View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
        }
    }

    @Override public void onRequestPermissionsResult(int req, String[] p, int[] res) {
        if (req == NOTISER && notisSvar != null) { svara(notisSvar, obj("ok", Notiser.tillaten(this))); notisSvar = null; }
    }

    @Override protected void onActivityResult(int req, int res, Intent data) {
        if (req == VALJ_FIL && filSvar != null) { filSvar.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(res, data)); filSvar = null; return; }
        super.onActivityResult(req, res, data);
    }

    // tillbakaknappen stänger det som är öppet i spelet (telefonen, en ruta, byggläget), annars läggs appen i bakgrunden
    @Override public void onBackPressed() {
        web.evaluateJavascript("(function(){try{return !!(window.apkTillbaka&&apkTillbaka())}catch(e){return false}})()", r -> {
            if (!"true".equals(r)) moveTaskToBack(true);
        });
    }

    @Override protected void onPause() {
        // spelet sparar, tystnar och planerar påminnelserna medan appen är stängd (js/apk.js)
        web.evaluateJavascript("try{if(typeof G!=='undefined'&&G&&typeof save==='function')save()}catch(e){}try{window.apkPaus&&apkPaus()}catch(e){}", null);
        web.onPause();
        super.onPause();
    }
    @Override protected void onResume() {
        super.onResume(); web.onResume(); skarm();
        Notiser.planera(this, "[]");   // appen är öppen: inga påminnelser
        web.evaluateJavascript("try{window.apkFortsatt&&apkFortsatt()}catch(e){}", null);
    }
    @Override protected void onDestroy() { if (aktiv == this) aktiv = null; super.onDestroy(); }
    @Override protected void onSaveInstanceState(Bundle b) { super.onSaveInstanceState(b); web.saveState(b); }

    @Override public void onWindowFocusChanged(boolean f) {
        super.onWindowFocusChanged(f);
        if (f) skarm();
    }
}
