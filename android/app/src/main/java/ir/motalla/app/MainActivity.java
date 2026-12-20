package ir.motalla.app;

import android.app.Activity;
import android.content.ClipData;
import android.content.ContentValues;
import android.content.SharedPreferences;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.res.Configuration;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.CancellationSignal;
import android.os.Environment;
import android.os.Handler;
import android.os.Looper;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.provider.MediaStore;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyPermanentlyInvalidatedException;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import android.view.View;
import android.view.Window;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;

import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

/** پوسته اندروید مطلا: برنامه وب را از سرور باز می‌کند و ذخیره فایل، چاپ و انتخاب عکس را فراهم می‌کند. */
public class MainActivity extends Activity {
    private static final int ALERTS_REQ = 1004;
    private static final int FILE_REQ = 1001;
    private static final int GEO_REQ = 1002;
    private static final int LOC_REQ = 1003;
    /* v122.3: موقعیت برای «حضور و غیاب» (فقط سایت خود مغازه، با اجازه گوشی) */
    private android.webkit.GeolocationPermissions.Callback geoCb;
    private String geoOrigin;
    private WebView web;
    private WebView printView;
    private ValueCallback<Uri[]> fileCb;
    private Uri camUri;
    private String serverUrl;
    private final Handler ui = new Handler(Looper.getMainLooper());

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        serverUrl = getString(R.string.server_url);
        boolean night = isSystemNight();
        web = new WebView(this);
        applyBars(night ? "#0A1222" : "#F5F6F8", night);
        setContentView(web);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(true);
        s.setSupportZoom(false);
        s.setTextZoom(100);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        s.setUserAgentString(s.getUserAgentString() + " MotallaAndroid/1.0");
        s.setGeolocationEnabled(true);

        web.addJavascriptInterface(new Bridge(), "AndroidBridge");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                Uri u = req.getUrl();
                String host = Uri.parse(serverUrl).getHost();
                if (host != null && host.equalsIgnoreCase(u.getHost())) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception ignored) { }
                return true;
            }
        });
        // دانلود فایل (مثل نسخه جدید اپ) به مرورگر گوشی سپرده می‌شود
        web.setDownloadListener((url, ua, cd, mime, len) -> {
            try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); } catch (Exception e) { toast("مرورگری برای دانلود پیدا نشد"); }
        });
        web.setWebChromeClient(new WebChromeClient() {
            /* موقعیت فقط برای آدرس خود برنامه؛ اگر اجازه گوشی داده نشده، همان لحظه پرسیده می‌شود */
            @Override
            public void onGeolocationPermissionsShowPrompt(String origin, android.webkit.GeolocationPermissions.Callback cb) {
                String host = Uri.parse(serverUrl).getHost();
                String oh = origin == null ? null : Uri.parse(origin).getHost();
                if (host == null || oh == null || !host.equalsIgnoreCase(oh)) { cb.invoke(origin, false, false); return; }
                if (geoGranted()) { cb.invoke(origin, true, false); return; }
                if (Build.VERSION.SDK_INT < 23) { cb.invoke(origin, false, false); return; }
                if (geoCb != null) geoCb.invoke(geoOrigin, false, false);
                geoCb = cb;
                geoOrigin = origin;
                requestPermissions(new String[]{
                        android.Manifest.permission.ACCESS_FINE_LOCATION,
                        android.Manifest.permission.ACCESS_COARSE_LOCATION}, GEO_REQ);
            }

            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams params) {
                if (fileCb != null) fileCb.onReceiveValue(null);
                fileCb = cb;
                camUri = null;
                try {
                    boolean img = false;
                    for (String t : params.getAcceptTypes()) if (t != null && (t.startsWith("image") || t.isEmpty())) img = true;
                    boolean hasCam = img && getPackageManager().hasSystemFeature(PackageManager.FEATURE_CAMERA_ANY);
                    if (hasCam && params.isCaptureEnabled()) {
                        // دکمه «دوربین» صفحه: مستقیم دوربین باز شود
                        openCam(params);
                    } else if (hasCam && params.getMode() != FileChooserParams.MODE_OPEN_MULTIPLE) {
                        // v61.8: انتخاب‌گر خود اندروید (createChooser + EXTRA_INITIAL_INTENTS) در بیشتر گوشی‌های تازه
                        // گزینه دوربین را نشان نمی‌داد و مستقیم گالری می‌آمد؛ حالا پنجره خود برنامه: دوربین یا گالری
                        pickSource(params);
                    } else {
                        // چند عکس با هم (کنارش دکمه جدای «دوربین» هست) یا فایل غیرعکس: گالری/فایل
                        openPicker(params);
                    }
                } catch (Exception e) {
                    fileCb = null;
                    camUri = null;
                    toast("انتخاب فایل در این گوشی ممکن نیست");
                    return false;
                }
                return true;
            }
        });

        if (state != null) web.restoreState(state);
        else web.loadUrl(serverUrl);
        if (state == null) handleShare(getIntent());
    }

    /* رسید از برنامه‌های دیگر (تلگرام، واتساپ، گالری، بانک…): «اشتراک‌گذاری» → بده بستون.
       عکس‌ها کوچک (حداکثر ۲۰۰۰ پیکسل) و JPEG می‌شوند و منتظر می‌مانند تا صفحه با takeShared بگیرد */
    private final java.util.ArrayList<String> shared = new java.util.ArrayList<>();

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        handleShare(i);
    }

    private void handleShare(Intent i) {
        if (i == null) return;
        String a = i.getAction();
        if (!Intent.ACTION_SEND.equals(a) && !Intent.ACTION_SEND_MULTIPLE.equals(a)) return;
        final java.util.ArrayList<Uri> L = new java.util.ArrayList<>();
        try {
            if (Intent.ACTION_SEND_MULTIPLE.equals(a)) {
                java.util.ArrayList<Uri> m = i.getParcelableArrayListExtra(Intent.EXTRA_STREAM);
                if (m != null) for (Uri u : m) if (u != null && !L.contains(u)) L.add(u);
            } else {
                Uri u = i.getParcelableExtra(Intent.EXTRA_STREAM);
                if (u != null) L.add(u);
            }
            ClipData cd = i.getClipData();
            if (cd != null) for (int k = 0; k < cd.getItemCount(); k++) { Uri u = cd.getItemAt(k).getUri(); if (u != null && !L.contains(u)) L.add(u); }
        } catch (Exception ignored) { }
        setIntent(new Intent(Intent.ACTION_MAIN));
        if (L.isEmpty()) { toast("فقط عکس رسید را می‌شود فرستاد"); return; }
        new Thread(() -> {
            int n = 0;
            for (Uri u : L) {
                if (n >= 10) break;
                String d = sharedImage(u);
                if (d != null) { synchronized (shared) { shared.add(d); } n++; }
            }
            final int got = n;
            ui.post(() -> {
                if (got == 0) { toast("فقط عکس رسید را می‌شود فرستاد"); return; }
                if (web != null) web.evaluateJavascript("window.__shareIn&&window.__shareIn()", null);
            });
        }).start();
    }

    private String sharedImage(Uri u) {
        try {
            String type = getContentResolver().getType(u);
            if (type != null && !type.startsWith("image/")) return null;
            android.graphics.BitmapFactory.Options o = new android.graphics.BitmapFactory.Options();
            o.inJustDecodeBounds = true;
            try (java.io.InputStream in = getContentResolver().openInputStream(u)) { android.graphics.BitmapFactory.decodeStream(in, null, o); }
            if (o.outWidth <= 0 || o.outHeight <= 0) return null;
            int ss = 1;
            while (Math.max(o.outWidth, o.outHeight) / (ss * 2) >= 2000) ss *= 2;
            android.graphics.BitmapFactory.Options o2 = new android.graphics.BitmapFactory.Options();
            o2.inSampleSize = ss;
            android.graphics.Bitmap b;
            try (java.io.InputStream in = getContentResolver().openInputStream(u)) { b = android.graphics.BitmapFactory.decodeStream(in, null, o2); }
            if (b == null) return null;
            java.io.ByteArrayOutputStream out = new java.io.ByteArrayOutputStream();
            b.compress(android.graphics.Bitmap.CompressFormat.JPEG, 88, out);
            b.recycle();
            return "data:image/jpeg;base64," + Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP);
        } catch (Exception | OutOfMemoryError e) { return null; }
    }

    private boolean geoGranted() {
        if (Build.VERSION.SDK_INT < 23) return true;
        return checkSelfPermission(android.Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
                || checkSelfPermission(android.Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED;
    }

    @Override
    public void onRequestPermissionsResult(int req, String[] perms, int[] res) {
        super.onRequestPermissionsResult(req, perms, res);
        if (req == ALERTS_REQ) {
            if (web != null) web.evaluateJavascript("window.__pnAllowed&&window.__pnAllowed()", null);
            return;
        }
        if (req == GEO_REQ && geoCb != null) {
            geoCb.invoke(geoOrigin, geoGranted(), false);
            geoCb = null;
            geoOrigin = null;
        }
        if (req == GEO_REQ && geoPendMs > 0) {
            int ms = geoPendMs; boolean hi = geoPendHi; geoPendMs = 0;
            if (geoGranted()) geoStart(ms, hi); else geoSend("{\"err\":\"deny\"}");
        }
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        if (req == FILE_REQ && fileCb != null) {
            fileCb.onReceiveValue(pickedUris(res, data));
            fileCb = null;
        }
        if (req == LOC_REQ) { locWait = false; locSend(res == RESULT_OK || locEnabled()); }
    }

    /* v124.5 (صاحب اپ: «تأیید GPS از همین‌جا توی نرم‌افزار بخورد»): مکان‌یاب خاموش = پنجره کوچک گوگل «مکان‌یاب روشن شود؟» داخل خود برنامه
       (یک لمس، از Google Play Services با reflection تا بدون آن هم ساخته و اجرا شود)؛ اگر نبود، صفحه تنظیمات موقعیت باز می‌شود و
       با برگشت به برنامه نتیجه به صفحه می‌رود (window.__geoOn). خاموش کردن خود مکان‌یاب گوشی فقط با کاربر است (اندروید به برنامه‌ها اجازه نمی‌دهد). */
    private boolean locWait = false;

    private boolean locEnabled() {
        try {
            android.location.LocationManager lm = (android.location.LocationManager) getSystemService(LOCATION_SERVICE);
            if (lm == null) return false;
            if (Build.VERSION.SDK_INT >= 28) return lm.isLocationEnabled();
            return lm.isProviderEnabled(android.location.LocationManager.GPS_PROVIDER) || lm.isProviderEnabled(android.location.LocationManager.NETWORK_PROVIDER);
        } catch (Exception e) { return false; }
    }

    private void locSend(boolean ok) {
        ui.post(() -> { if (web != null) web.evaluateJavascript("window.__geoOn&&window.__geoOn(" + (ok ? 1 : 0) + ")", null); });
    }

    private void locPage(boolean wait) {
        try { locWait = wait; startActivity(new Intent(android.provider.Settings.ACTION_LOCATION_SOURCE_SETTINGS)); }
        catch (Exception e) { locWait = false; if (wait) locSend(locEnabled()); }
    }

    /* v124.6: پنجره گوگل همیشه اول پرسیده می‌شود؛ هم وقتی مکان‌یاب خاموش است و هم وقتی روشن است ولی فقط با GPS (بدون «دقت مکان»
       وای‌فای/شبکه) کار می‌کند — داخل مغازه GPS تنها دیر یا هرگز موقعیت نمی‌دهد. اگر گوگل نبود: روشن = تمام، خاموش = صفحه تنظیمات. */
    private void locAskN() {
        try { locGms(); } catch (Throwable t) { if (locEnabled()) locSend(true); else locPage(true); }
    }

    private void locGms() throws Exception {
        Class<?> lrC = Class.forName("com.google.android.gms.location.LocationRequest");
        Object lr;
        try {
            Class<?> lrB = Class.forName("com.google.android.gms.location.LocationRequest$Builder");
            Object b = lrB.getConstructor(int.class, long.class).newInstance(100, 10000L);
            lr = lrB.getMethod("build").invoke(b);
        } catch (Throwable t) {
            lr = lrC.getMethod("create").invoke(null);
            lrC.getMethod("setPriority", int.class).invoke(lr, 100);
        }
        Class<?> sbC = Class.forName("com.google.android.gms.location.LocationSettingsRequest$Builder");
        Object sb = sbC.getConstructor().newInstance();
        sbC.getMethod("addLocationRequest", lrC).invoke(sb, lr);
        sbC.getMethod("setAlwaysShow", boolean.class).invoke(sb, true);
        Object req = sbC.getMethod("build").invoke(sb);
        Class<?> lsC = Class.forName("com.google.android.gms.location.LocationServices");
        Object client = lsC.getMethod("getSettingsClient", Activity.class).invoke(null, this);
        Class<?> scC = Class.forName("com.google.android.gms.location.SettingsClient");
        Class<?> lsrC = Class.forName("com.google.android.gms.location.LocationSettingsRequest");
        Object task = scC.getMethod("checkLocationSettings", lsrC).invoke(client, req);
        Class<?> tC = Class.forName("com.google.android.gms.tasks.Task");
        Class<?> oclC = Class.forName("com.google.android.gms.tasks.OnCompleteListener");
        Object l = java.lang.reflect.Proxy.newProxyInstance(oclC.getClassLoader(), new Class<?>[]{oclC}, (px, m, a) -> {
            String n = m.getName();
            if ("onComplete".equals(n)) { locDone(a == null ? null : a[0]); return null; }
            if ("hashCode".equals(n)) return System.identityHashCode(px);
            if ("equals".equals(n)) return a != null && px == a[0];
            if ("toString".equals(n)) return "motalla-loc";
            return null;
        });
        tC.getMethod("addOnCompleteListener", Activity.class, oclC).invoke(task, this, l);
    }

    private void locDone(Object task) {
        try {
            Class<?> tC = Class.forName("com.google.android.gms.tasks.Task");
            if (task != null && (Boolean) tC.getMethod("isSuccessful").invoke(task)) { locSend(true); return; }
            Object ex = task == null ? null : tC.getMethod("getException").invoke(task);
            Class<?> raC = Class.forName("com.google.android.gms.common.api.ResolvableApiException");
            if (ex != null && raC.isInstance(ex)) {
                locWait = true;
                raC.getMethod("startResolutionForResult", Activity.class, int.class).invoke(ex, this, LOC_REQ);
                return;
            }
        } catch (Throwable ignored) { }
        if (locEnabled()) locSend(true); else locPage(true);
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (locWait) { locWait = false; ui.postDelayed(() -> locSend(locEnabled()), 300); }
    }

    /** پنجره کوچک «دوربین / گالری»؛ بستن پنجره = لغو (صفحه دوباره قابل انتخاب می‌ماند) */
    private void pickSource(final WebChromeClient.FileChooserParams params) {
        final boolean[] chosen = {false};
        android.app.AlertDialog d = new android.app.AlertDialog.Builder(this)
            .setTitle("افزودن عکس")
            .setItems(new CharSequence[]{"گرفتن عکس با دوربین", "انتخاب از گالری"}, (dlg, which) -> {
                chosen[0] = true;
                if (which == 0) openCam(params); else openPicker(params);
            })
            .setNegativeButton("انصراف", null)
            .create();
        d.setOnDismissListener(x -> { if (!chosen[0]) cancelPick(); });
        d.show();
    }

    /** دوربین گوشی؛ اگر برنامه دوربین پیدا نشد یا باز نشد، گالری */
    private void openCam(WebChromeClient.FileChooserParams params) {
        Intent cam = camIntent();
        if (cam != null) {
            try { startActivityForResult(cam, FILE_REQ); return; }
            catch (Exception e) { camUri = null; }
        }
        toast("برنامه دوربین پیدا نشد؛ از گالری انتخاب کنید");
        openPicker(params);
    }

    private void openPicker(WebChromeClient.FileChooserParams params) {
        camUri = null;
        try { startActivityForResult(params.createIntent(), FILE_REQ); }
        catch (Exception e) { toast("انتخاب فایل در این گوشی ممکن نیست"); cancelPick(); }
    }

    private void cancelPick() {
        camUri = null;
        if (fileCb != null) { fileCb.onReceiveValue(null); fileCb = null; }
    }

    /** عکس‌های انتخاب‌شده از گالری. وقتی صفحه اجازه چند عکس می‌دهد، گالری اندروید نتیجه را در ClipData می‌فرستد
        و getData() خالی است؛ parseResult خود اندروید فقط getData() را می‌خواند، پس عکس‌ها به صفحه نمی‌رسید. */
    /** دوربین گوشی؛ عکس در پوشه موقت برنامه (CamProvider) ذخیره می‌شود. اگر دوربینی نبود null */
    private Intent camIntent() {
        try {
            Intent i = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
            // resolveActivity در بعضی گوشی‌ها با وجود دوربین null می‌داد؛ نبودن برنامه دوربین را startActivity خودش خبر می‌دهد
            File d = CamProvider.dir(this);
            File[] old = d.listFiles();
            if (old != null) for (File f : old) if (System.currentTimeMillis() - f.lastModified() > 86400000L) f.delete();
            String name = "rc_" + System.currentTimeMillis() + ".jpg";
            new File(d, name).createNewFile();
            Uri u = new Uri.Builder().scheme("content").authority(CamProvider.AUTH).appendPath(name).build();
            i.putExtra(MediaStore.EXTRA_OUTPUT, u);
            i.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
            i.setClipData(android.content.ClipData.newRawUri("", u));
            camUri = u;
            return i;
        } catch (Exception e) { camUri = null; return null; }
    }

    private Uri[] pickedUris(int res, Intent data) {
        Uri cu = camUri;
        camUri = null;
        if (res != RESULT_OK) return null;
        // عکس دوربین: نتیجه خالی برمی‌گردد و خود عکس در فایل ماست (اگر از گالری انتخاب شده باشد، data آن را دارد)
        boolean fromPick = data != null && (data.getData() != null || data.getClipData() != null && !(cu != null && data.getClipData().getItemCount() == 1 && cu.equals(data.getClipData().getItemAt(0).getUri())));
        if (cu != null && !fromPick) {
            File f = new File(CamProvider.dir(this), cu.getLastPathSegment());
            return f.length() > 0 ? new Uri[]{cu} : null;
        }
        if (data == null) return null;
        java.util.ArrayList<Uri> out = new java.util.ArrayList<>();
        android.content.ClipData cd = data.getClipData();
        if (cd != null) for (int i = 0; i < cd.getItemCount(); i++) { Uri u = cd.getItemAt(i).getUri(); if (u != null && !out.contains(u)) out.add(u); }
        if (out.isEmpty() && data.getData() != null) out.add(data.getData());
        if (out.isEmpty()) {
            Uri[] r = WebChromeClient.FileChooserParams.parseResult(res, data);
            return r;
        }
        return out.toArray(new Uri[0]);
    }

    @Override
    public void onBackPressed() {
        if (web == null) { super.onBackPressed(); return; }
        // برنامه وب تصمیم می‌گیرد: بستن پنجره، رفتن به صفحه قبل، یا خروج از خانه
        web.evaluateJavascript("(window.__androidBack&&window.__androidBack())?'1':'0'", v -> {
            if (!"\"1\"".equals(v)) super.onBackPressed();
        });
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        if (web != null) web.saveState(out);
    }

    private boolean isSystemNight() {
        return (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
    }

    /** رنگ نوار وضعیت (بالا) و نوار ناوبری (دکمه‌های برگشت/خانه) را هم‌رنگ برنامه می‌کند */
    private void applyBars(String hex, boolean dark) {
        int c;
        try { c = Color.parseColor(hex); } catch (Exception e) { c = Color.parseColor(dark ? "#0A1222" : "#F5F6F8"); }
        Window w = getWindow();
        w.setStatusBarColor(c);
        View d = w.getDecorView();
        int f = d.getSystemUiVisibility();
        if (dark) f &= ~View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR; else f |= View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
        if (Build.VERSION.SDK_INT >= 26) {
            w.setNavigationBarColor(c);
            if (dark) f &= ~View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR; else f |= View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
            if (Build.VERSION.SDK_INT >= 28) w.setNavigationBarDividerColor(dark ? Color.parseColor("#1B2641") : Color.parseColor("#E7E9EF"));
        } else {
            // اندروید ۷: آیکون تیره در نوار ناوبری پشتیبانی نمی‌شود، پس نوار تیره می‌ماند تا دکمه‌ها دیده شوند
            w.setNavigationBarColor(Color.parseColor("#0A1222"));
        }
        d.setSystemUiVisibility(f);
        w.setBackgroundDrawable(new android.graphics.drawable.ColorDrawable(c));
        if (web != null) web.setBackgroundColor(c);
    }

    private void toast(final String msg) {
        runOnUiThread(() -> Toast.makeText(MainActivity.this, msg, Toast.LENGTH_LONG).show());
    }

    /** نتیجه اثر انگشت به صفحه برمی‌گردد (قفل برنامه) */
    private void bioResult(final boolean ok, final String msg) {
        ui.post(() -> { if (web != null) web.evaluateJavascript("window.__bioDone&&window.__bioDone(" + ok + "," + JSONObject.quote(msg == null ? "" : msg) + ")", null); });
    }

    /* ---- ورود با اثر انگشت ----
       کلید ورود این گوشی (که سرور می‌دهد) با یک کلید AES داخل Android Keystore رمز می‌شود. آن کلید از گوشی بیرون نمی‌آید
       و فقط بعد از تأیید اثر انگشت (کلاس قوی) کار می‌کند؛ اگر اثر انگشت تازه‌ای به گوشی اضافه شود، خود اندروید باطلش می‌کند. */
    private static final String BIO_ALIAS = "motalla_login_v1";
    private SharedPreferences bioPrefs() { return getSharedPreferences("bio_login", MODE_PRIVATE); }

    private void keyResult(final boolean ok, final String v) {
        ui.post(() -> { if (web != null) web.evaluateJavascript("window.__bioKey&&window.__bioKey(" + ok + "," + JSONObject.quote(v == null ? "" : v) + ")", null); });
    }

    private void bioWipe() {
        bioPrefs().edit().clear().apply();
        try { KeyStore ks = KeyStore.getInstance("AndroidKeyStore"); ks.load(null); if (ks.containsAlias(BIO_ALIAS)) ks.deleteEntry(BIO_ALIAS); } catch (Exception ignored) { }
    }

    private SecretKey bioNewKey() throws Exception {
        KeyStore ks = KeyStore.getInstance("AndroidKeyStore"); ks.load(null);
        if (ks.containsAlias(BIO_ALIAS)) ks.deleteEntry(BIO_ALIAS);
        KeyGenParameterSpec.Builder b = new KeyGenParameterSpec.Builder(BIO_ALIAS, KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
            .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
            .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
            .setKeySize(256)
            .setUserAuthenticationRequired(true)
            .setInvalidatedByBiometricEnrollment(true);
        if (Build.VERSION.SDK_INT >= 30) b.setUserAuthenticationParameters(0, KeyProperties.AUTH_BIOMETRIC_STRONG);
        KeyGenerator kg = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
        kg.init(b.build());
        return kg.generateKey();
    }

    private interface CipherDone { void run(Cipher c) throws Exception; }

    /** پنجره اثر انگشت سیستم همراه با کلید Keystore؛ فقط بعد از تأیید، cipher قابل استفاده است */
    @android.annotation.TargetApi(28)
    private void bioCrypto(final String title, final Cipher c, final CipherDone done) {
        android.hardware.biometrics.BiometricPrompt p = new android.hardware.biometrics.BiometricPrompt.Builder(MainActivity.this)
            .setTitle(title == null || title.isEmpty() ? "بده بستون" : title)
            .setNegativeButton("انصراف", getMainExecutor(), (d, w) -> keyResult(false, "cancel"))
            .build();
        p.authenticate(new android.hardware.biometrics.BiometricPrompt.CryptoObject(c), new CancellationSignal(), getMainExecutor(),
            new android.hardware.biometrics.BiometricPrompt.AuthenticationCallback() {
                @Override public void onAuthenticationSucceeded(android.hardware.biometrics.BiometricPrompt.AuthenticationResult r) {
                    try { done.run(r.getCryptoObject().getCipher()); } catch (Exception e) { keyResult(false, "error"); }
                }
                @Override public void onAuthenticationError(int code, CharSequence msg) {
                    keyResult(false, code == 5 || code == 10 ? "cancel" : String.valueOf(msg));
                }
            });
    }

    /** آیا اثر انگشت قوی (قابل استفاده با Keystore) روی گوشی ثبت شده؟ */
    private boolean bioStrong() {
        try {
            if (Build.VERSION.SDK_INT >= 30) {
                android.hardware.biometrics.BiometricManager bm = getSystemService(android.hardware.biometrics.BiometricManager.class);
                return bm != null && bm.canAuthenticate(android.hardware.biometrics.BiometricManager.Authenticators.BIOMETRIC_STRONG) == android.hardware.biometrics.BiometricManager.BIOMETRIC_SUCCESS;
            }
            if (Build.VERSION.SDK_INT >= 29) {
                android.hardware.biometrics.BiometricManager bm = getSystemService(android.hardware.biometrics.BiometricManager.class);
                return bm != null && bm.canAuthenticate() == android.hardware.biometrics.BiometricManager.BIOMETRIC_SUCCESS;
            }
            if (Build.VERSION.SDK_INT >= 28) {
                android.hardware.fingerprint.FingerprintManager fm = getSystemService(android.hardware.fingerprint.FingerprintManager.class);
                return fm != null && fm.isHardwareDetected() && fm.hasEnrolledFingerprints();
            }
        } catch (Exception ignored) { }
        return false;
    }

    /* v123.6 موقعیت سریع برای «حضور و غیاب»: موقعیت WebView فقط GPS می‌خواست (داخل مغازه کند یا هیچ).
       اینجا: اول آخرین موقعیت تازه‌ی گوشی (هر منبع، تا ۲ دقیقه) همان لحظه، بعد موقعیت شبکه (وای‌فای/دکل) و GPS با هم؛
       هر موقعیت با window.__geo({lat,lng,acc,t,p}) به صفحه می‌رود و صفحه بهترینش را نگه می‌دارد. */
    private android.location.LocationManager geoLm;
    private android.location.LocationListener geoL;
    private int geoPendMs = 0;
    private boolean geoPendHi = false;
    private final Runnable geoEnd = this::geoStopN;

    private void geoSend(String json) {
        ui.post(() -> { if (web != null) web.evaluateJavascript("window.__geo&&window.__geo(" + json + ")", null); });
    }

    private static String geoJ(android.location.Location l, boolean last) {
        try {
            JSONObject o = new JSONObject();
            o.put("lat", l.getLatitude());
            o.put("lng", l.getLongitude());
            o.put("acc", l.hasAccuracy() ? l.getAccuracy() : 999);
            o.put("t", l.getTime());
            o.put("p", String.valueOf(l.getProvider()));
            if (last) o.put("last", 1);
            return o.toString();
        } catch (Exception e) { return "{}"; }
    }

    private void geoStopN() {
        ui.removeCallbacks(geoEnd);
        if (geoLm != null && geoL != null) { try { geoLm.removeUpdates(geoL); } catch (Exception ignored) { } }
        geoL = null;
    }

    private void geoStart(int ms, boolean hi) {
        geoStopN();
        if (!geoGranted()) {
            if (Build.VERSION.SDK_INT >= 23) {
                geoPendMs = Math.max(3000, ms); geoPendHi = hi;
                requestPermissions(new String[]{
                        android.Manifest.permission.ACCESS_FINE_LOCATION,
                        android.Manifest.permission.ACCESS_COARSE_LOCATION}, GEO_REQ);
            } else geoSend("{\"err\":\"deny\"}");
            return;
        }
        try {
            if (geoLm == null) geoLm = (android.location.LocationManager) getSystemService(LOCATION_SERVICE);
            if (geoLm == null) { geoSend("{\"err\":\"off\"}"); return; }
            java.util.List<String> en = geoLm.getProviders(true);
            boolean net = en.contains(android.location.LocationManager.NETWORK_PROVIDER), gps = en.contains(android.location.LocationManager.GPS_PROVIDER);
            // آخرین موقعیت تازه (تا ۲ دقیقه) از هر منبعی، همان لحظه
            android.location.Location best = null;
            long now = System.currentTimeMillis();
            for (String p : geoLm.getProviders(false)) {
                try {
                    android.location.Location l = geoLm.getLastKnownLocation(p);
                    if (l == null || now - l.getTime() > 120000) continue;
                    if (best == null || l.getTime() > best.getTime() + 20000
                            || (Math.abs(l.getTime() - best.getTime()) <= 20000 && l.hasAccuracy() && (!best.hasAccuracy() || l.getAccuracy() < best.getAccuracy()))) best = l;
                } catch (SecurityException | IllegalArgumentException ignored) { }
            }
            if (best != null) geoSend(geoJ(best, true));
            if (!net && !gps) { if (best == null) geoSend("{\"err\":\"off\"}"); return; }
            geoL = new android.location.LocationListener() {
                @Override public void onLocationChanged(android.location.Location l) { if (l != null) geoSend(geoJ(l, false)); }
                @Override public void onStatusChanged(String p, int st, Bundle b) { }
                @Override public void onProviderEnabled(String p) { }
                @Override public void onProviderDisabled(String p) { }
            };
            if (net) geoLm.requestLocationUpdates(android.location.LocationManager.NETWORK_PROVIDER, 1000, 0, geoL, Looper.getMainLooper());
            if (gps && (hi || !net)) geoLm.requestLocationUpdates(android.location.LocationManager.GPS_PROVIDER, 1000, 0, geoL, Looper.getMainLooper());
            ui.postDelayed(geoEnd, Math.max(3000, Math.min(ms, 120000)));
        } catch (SecurityException e) { geoSend("{\"err\":\"deny\"}"); }
        catch (Exception e) { geoSend("{\"err\":\"off\"}"); }
    }

    private DirectPrint dprint;
    private synchronized DirectPrint directPrint() {
        if (dprint == null) dprint = new DirectPrint(this, (kind, json) -> ui.post(() -> {
            if (web != null) web.evaluateJavascript("window.__prn&&window.__prn(" + JSONObject.quote(kind) + "," + json + ")", null);
        }));
        return dprint;
    }

    /** پل جاوااسکریپت ← اندروید */
    private class Bridge {
        // v135.7 خواسته صاحب اپ، درخواست اجازه و مدیریت اعلان در همین برنامه
        @JavascriptInterface
        public boolean alertsAllowed() { return PhoneAlerts.allowed(MainActivity.this); }

        @JavascriptInterface
        public boolean alertsEnabled() { return PhoneAlerts.enabled(MainActivity.this); }

        @JavascriptInterface
        public boolean alertsSet(String key) { return PhoneAlerts.set(MainActivity.this, key); }

        @JavascriptInterface
        public boolean alertsTest() { return PhoneAlerts.show(MainActivity.this, "اعلان آزمایشی مطلا", true); }

        @JavascriptInterface
        public void alertsAsk() {
            ui.post(() -> {
                if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS)
                        != PackageManager.PERMISSION_GRANTED) {
                    requestPermissions(new String[]{android.Manifest.permission.POST_NOTIFICATIONS}, ALERTS_REQ);
                } else if (web != null) web.evaluateJavascript("window.__pnAllowed&&window.__pnAllowed()", null);
            });
        }

        @JavascriptInterface
        public void alertsSettings() {
            ui.post(() -> {
                try {
                    if (Build.VERSION.SDK_INT >= 26) {
                        startActivity(new Intent(android.provider.Settings.ACTION_APP_NOTIFICATION_SETTINGS)
                            .putExtra(android.provider.Settings.EXTRA_APP_PACKAGE, getPackageName()));
                    } else {
                        startActivity(new Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                            Uri.parse("package:" + getPackageName())));
                    }
                } catch (RuntimeException ignored) {
                    Toast.makeText(MainActivity.this, "دسترسی اعلان مطلا را در تنظیمات گوشی روشن کنید.", Toast.LENGTH_LONG).show();
                }
            });
        }

        /** رسیدهای رسیده از «اشتراک‌گذاری» برنامه‌های دیگر (JSON آرایه data URL)؛ با هر بار گرفتن خالی می‌شود */
        @JavascriptInterface
        public String takeShared() {
            synchronized (shared) {
                if (shared.isEmpty()) return "";
                JSONArray a = new JSONArray();
                for (String d : shared) a.put(d);
                shared.clear();
                return a.toString();
            }
        }

        /** نسل کلید امضای این APK: ۲ = کلید جدید (۱۴۰۵). اپ‌هایی که این متد را ندارند با کلید قدیمی امضا شده‌اند */
        @JavascriptInterface
        public int keyGen() { return 2; }

        /** این نسخه انتخاب چند عکس با هم از گالری را درست برمی‌گرداند (نسخه‌های قبلی نه) */
        @JavascriptInterface
        public boolean multiPick() { return true; }

        /** این نسخه دکمه دوربین (عکس گرفتن همان لحظه) را پشتیبانی می‌کند */
        /** v61.8: هر فیلد عکس (بدون دکمه جدای دوربین) پنجره «دوربین / گالری» خود برنامه را نشان می‌دهد */
        @JavascriptInterface
        public boolean camPick() { return true; }

        /** v122.3: موقعیت گوشی برای «حضور و غیاب» در این نسخه کار می‌کند */
        @JavascriptInterface
        public boolean geoOk() { return true; }

        /** v123.6: اجازه موقعیت داده شده؟ (برای آماده کردن موقعیت پیش از باز شدن پنجره حضور) */
        @JavascriptInterface
        public boolean geoHas() { return geoGranted(); }

        /** v123.6: موقعیت سریع (آخرین موقعیت + شبکه + GPS اگر hi) تا ms میلی‌ثانیه؛ نتیجه با window.__geo */
        @JavascriptInterface
        public void geoFix(final int ms, final boolean hi) { ui.post(() -> geoStart(ms, hi)); }

        @JavascriptInterface
        public void geoStop() { ui.post(() -> geoStopN()); }

        /** v124.5: مکان‌یاب (موقعیت مکانی) گوشی روشن است؟ */
        @JavascriptInterface
        public boolean locOn() { return locEnabled(); }

        /** v124.5: روشن کردن مکان‌یاب از داخل برنامه (پنجره گوگل، وگرنه صفحه تنظیمات)؛ نتیجه با window.__geoOn(1|0) */
        @JavascriptInterface
        public void locAsk() { ui.post(() -> locAskN()); }

        /** v124.5: صفحه تنظیمات موقعیت (برای خاموش کردن مکان‌یاب بعد از ثبت حضور؛ خاموش کردنش فقط با کاربر است) */
        @JavascriptInterface
        public void locPage() { ui.post(() -> MainActivity.this.locPage(false)); }

        @JavascriptInterface
        public boolean camera() { return getPackageManager().hasSystemFeature(PackageManager.FEATURE_CAMERA_ANY); }

        /** آیا این گوشی اثر انگشت/چهره ثبت‌شده دارد؟ (اندروید ۹ به بالا) */
        @JavascriptInterface
        public boolean bioAvailable() {
            try {
                if (Build.VERSION.SDK_INT >= 29) {
                    android.hardware.biometrics.BiometricManager bm = getSystemService(android.hardware.biometrics.BiometricManager.class);
                    return bm != null && bm.canAuthenticate() == android.hardware.biometrics.BiometricManager.BIOMETRIC_SUCCESS;
                }
                if (Build.VERSION.SDK_INT >= 28) return getPackageManager().hasSystemFeature(PackageManager.FEATURE_FINGERPRINT);
            } catch (Exception ignored) { }
            return false;
        }

        /** پنجره اثر انگشت سیستم؛ نتیجه با window.__bioDone(ok, msg) */
        @JavascriptInterface
        public void bioAuth(final String title) {
            if (Build.VERSION.SDK_INT < 28) { bioResult(false, "unsupported"); return; }
            runOnUiThread(() -> {
                try {
                    android.hardware.biometrics.BiometricPrompt p = new android.hardware.biometrics.BiometricPrompt.Builder(MainActivity.this)
                        .setTitle(title == null || title.isEmpty() ? "بده بستون" : title)
                        .setNegativeButton("رمز عددی", getMainExecutor(), (d, w) -> bioResult(false, "cancel"))
                        .build();
                    p.authenticate(new CancellationSignal(), getMainExecutor(), new android.hardware.biometrics.BiometricPrompt.AuthenticationCallback() {
                        @Override public void onAuthenticationSucceeded(android.hardware.biometrics.BiometricPrompt.AuthenticationResult r) { bioResult(true, ""); }
                        @Override public void onAuthenticationError(int code, CharSequence msg) { bioResult(false, String.valueOf(msg)); }
                    });
                } catch (Exception e) { bioResult(false, String.valueOf(e.getMessage())); }
            });
        }

        /** وضعیت اثر انگشت: ok | none (حسگر هست، اثری ثبت نشده) | nohw (حسگر ندارد) | old (اندروید ۸ یا قدیمی‌تر) */
        @JavascriptInterface
        public String bioStatus() {
            if (Build.VERSION.SDK_INT < 28) return "old";
            if (bioAvailable()) return "ok";
            try {
                if (Build.VERSION.SDK_INT >= 29) {
                    android.hardware.biometrics.BiometricManager bm = getSystemService(android.hardware.biometrics.BiometricManager.class);
                    int r = bm == null ? -1 : bm.canAuthenticate();
                    if (r == android.hardware.biometrics.BiometricManager.BIOMETRIC_ERROR_NONE_ENROLLED) return "none";
                    return "nohw";
                }
                return getPackageManager().hasSystemFeature(PackageManager.FEATURE_FINGERPRINT) ? "none" : "nohw";
            } catch (Exception e) { return "nohw"; }
        }

        /** ورود با اثر انگشت ممکن است؟ (اثر انگشت قوی، لازم برای Keystore) */
        @JavascriptInterface
        public boolean bioLoginReady() { return Build.VERSION.SDK_INT >= 28 && bioStrong(); }

        /** کلید ورود رمزشده روی این گوشی هست؟ */
        @JavascriptInterface
        public boolean bioHas() { return bioPrefs().contains("blob"); }

        /** کلید ورود را بعد از تأیید اثر انگشت رمز و ذخیره می‌کند؛ نتیجه با window.__bioKey(ok, msg) */
        @JavascriptInterface
        public void bioSeal(final String title, final String plain) {
            if (Build.VERSION.SDK_INT < 28 || plain == null || plain.isEmpty()) { keyResult(false, "unsupported"); return; }
            runOnUiThread(() -> {
                try {
                    bioWipe();
                    Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
                    c.init(Cipher.ENCRYPT_MODE, bioNewKey());
                    bioCrypto(title, c, cc -> {
                        byte[] ct = cc.doFinal(plain.getBytes(StandardCharsets.UTF_8));
                        String blob = Base64.encodeToString(cc.getIV(), Base64.NO_WRAP) + ":" + Base64.encodeToString(ct, Base64.NO_WRAP);
                        bioPrefs().edit().putString("blob", blob).apply();
                        keyResult(true, "");
                    });
                } catch (Exception e) { bioWipe(); keyResult(false, "error"); }
            });
        }

        /** کلید ورود را بعد از تأیید اثر انگشت باز می‌کند؛ نتیجه با window.__bioKey(true, کلید) یا (false, cancel|invalid|none|پیام) */
        @JavascriptInterface
        public void bioOpen(final String title) {
            final String blob = bioPrefs().getString("blob", null);
            if (Build.VERSION.SDK_INT < 28 || blob == null || blob.indexOf(':') < 0) { keyResult(false, "none"); return; }
            runOnUiThread(() -> {
                try {
                    KeyStore ks = KeyStore.getInstance("AndroidKeyStore"); ks.load(null);
                    SecretKey k = (SecretKey) ks.getKey(BIO_ALIAS, null);
                    if (k == null) { bioWipe(); keyResult(false, "invalid"); return; }
                    String[] parts = blob.split(":", 2);
                    final byte[] iv = Base64.decode(parts[0], Base64.NO_WRAP), ct = Base64.decode(parts[1], Base64.NO_WRAP);
                    Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
                    c.init(Cipher.DECRYPT_MODE, k, new GCMParameterSpec(128, iv));
                    bioCrypto(title, c, cc -> keyResult(true, new String(cc.doFinal(ct), StandardCharsets.UTF_8)));
                } catch (KeyPermanentlyInvalidatedException e) { bioWipe(); keyResult(false, "invalid"); }
                catch (Exception e) { keyResult(false, "error"); }
            });
        }

        /** خاموش کردن ورود با اثر انگشت روی این گوشی */
        @JavascriptInterface
        public void bioClear() { bioWipe(); }

        @JavascriptInterface
        public boolean saveFile(String name, String base64, String mime) {
            try {
                byte[] bytes = Base64.decode(base64, Base64.DEFAULT);
                String safe = name.replaceAll("[\\\\/:*?\"<>|]", "_");
                if (Build.VERSION.SDK_INT >= 29) {
                    ContentValues cv = new ContentValues();
                    cv.put(MediaStore.MediaColumns.DISPLAY_NAME, safe);
                    cv.put(MediaStore.MediaColumns.MIME_TYPE, mime == null || mime.isEmpty() ? "application/octet-stream" : mime);
                    cv.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/Motalla");
                    Uri uri = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, cv);
                    if (uri == null) throw new Exception("insert failed");
                    try (OutputStream os = getContentResolver().openOutputStream(uri)) {
                        if (os == null) throw new Exception("stream failed");
                        os.write(bytes);
                    }
                    toast("ذخیره شد در پوشه Download/Motalla: " + safe);
                } else {
                    File dir = new File(getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS), "Motalla");
                    if (!dir.exists() && !dir.mkdirs()) throw new Exception("mkdir failed");
                    File f = new File(dir, safe);
                    try (FileOutputStream os = new FileOutputStream(f)) { os.write(bytes); }
                    toast("ذخیره شد: " + f.getAbsolutePath());
                }
                return true;
            } catch (Exception e) {
                toast("ذخیره فایل انجام نشد");
                return false;
            }
        }

        /* اندازه کاغذ از @page خود برگه: صورتحساب A4، فاکتور A5 عمودی، گزارش‌ها A5 افقی */
        private PrintAttributes.MediaSize pageSize(String html) {
            String h = html == null ? "" : html;
            if (h.contains("@page{size:A4 landscape")) return PrintAttributes.MediaSize.ISO_A4.asLandscape();
            if (h.contains("@page{size:A4")) return PrintAttributes.MediaSize.ISO_A4;
            if (h.contains("@page{size:A5 landscape")) return PrintAttributes.MediaSize.ISO_A5.asLandscape();
            return PrintAttributes.MediaSize.ISO_A5;
        }
        @JavascriptInterface
        public void printHtml(final String html, final String title) {
            runOnUiThread(() -> {
                final WebView pv = new WebView(MainActivity.this);
                printView = pv;
                pv.getSettings().setJavaScriptEnabled(false);
                final boolean[] done = {false};
                final Runnable go = () -> {
                    if (done[0]) return;
                    done[0] = true;
                    try {
                        PrintManager pm = (PrintManager) getSystemService(PRINT_SERVICE);
                        String jobName = (title == null || title.isEmpty()) ? "Motalla" : title;
                        pm.print(jobName, pv.createPrintDocumentAdapter(jobName), new PrintAttributes.Builder().setMediaSize(pageSize(html)).build());
                    } catch (Exception e) { toast("چاپ ممکن نشد"); }
                };
                pv.setWebViewClient(new WebViewClient() {
                    @Override
                    public void onPageFinished(WebView view, String url) { ui.postDelayed(go, 500); }
                });
                // نکته: این WebView به صفحه وصل نیست و view.postDelayed روی آن هرگز اجرا نمی‌شود؛ پس از Handler اصلی استفاده می‌کنیم.
                // اگر بارگذاری منابع طول کشید، بعد از ۴ ثانیه به‌هرحال چاپ باز شود
                ui.postDelayed(go, 4000);
                pv.loadDataWithBaseURL(serverUrl, html, "text/html", "utf-8", null);
            });
        }

        /** v100.2 چاپ مستقیم روی چاپگر وای‌فای (DirectPrint): پیدا کردن، پرسیدن توانایی‌ها، فرستادن. نتیجه‌ها: window.__prn(kind, data) */
        @JavascriptInterface
        public boolean prnOk() { return true; }

        @JavascriptInterface
        public void prnFind(final int ms) { runOnUiThread(() -> directPrint().find(ms)); }

        @JavascriptInterface
        public void prnInfo(String host, int port, String path) { directPrint().info(host, port, path); }

        @JavascriptInterface
        public boolean prnPrint(String json) { return directPrint().print(json); }

        /** شماره نسخه اپ اندروید (برای اینکه صفحه وب بداند این پوسته چه امکاناتی دارد) */
        @JavascriptInterface
        public int version() {
            try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionCode; } catch (Exception e) { return 0; }
        }

        /** صفحه وب پس از انتخاب حالت روز/شب این را صدا می‌زند */
        @JavascriptInterface
        public void setTheme(final String bg, final boolean dark) {
            runOnUiThread(() -> applyBars(bg, dark));
        }

        /** فقط نوار وضعیت بالا (مثلاً آبی در صفحه خانه)؛ نوار پایین دست نمی‌خورد */
        @JavascriptInterface
        public void setStatusBar(final String hex, final boolean lightIcons) {
            runOnUiThread(() -> {
                int c;
                try { c = Color.parseColor(hex); } catch (Exception e) { return; }
                Window w = getWindow();
                w.setStatusBarColor(c);
                View d = w.getDecorView();
                int f = d.getSystemUiVisibility();
                if (lightIcons) f &= ~View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR; else f |= View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
                d.setSystemUiVisibility(f);
            });
        }

        /** عکس رسید در گالری گوشی (Pictures/Motalla)؛ اندروید قدیمی‌تر از ۱۰ در پوشه برنامه */
        @JavascriptInterface
        public boolean saveImage(String name, String base64) {
            try {
                byte[] bytes = Base64.decode(base64, Base64.DEFAULT);
                String safe = name.replaceAll("[\\\\/:*?\"<>|]", "_");
                if (Build.VERSION.SDK_INT >= 29) {
                    ContentValues cv = new ContentValues();
                    cv.put(MediaStore.MediaColumns.DISPLAY_NAME, safe);
                    cv.put(MediaStore.MediaColumns.MIME_TYPE, "image/jpeg");
                    cv.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_PICTURES + "/Motalla");
                    Uri uri = getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, cv);
                    if (uri == null) throw new Exception("insert failed");
                    try (OutputStream os = getContentResolver().openOutputStream(uri)) {
                        if (os == null) throw new Exception("stream failed");
                        os.write(bytes);
                    }
                } else {
                    File dir = new File(getExternalFilesDir(Environment.DIRECTORY_PICTURES), "Motalla");
                    if (!dir.exists() && !dir.mkdirs()) throw new Exception("mkdir failed");
                    try (FileOutputStream os = new FileOutputStream(new File(dir, safe))) { os.write(bytes); }
                }
                return true;
            } catch (Exception e) {
                return false;
            }
        }

        /** اشتراک عکس‌ها با برنامه‌های دیگر (تلگرام، واتساپ، …): فایل‌ها در پوشه موقت برنامه نوشته و با CamProvider موقتاً در دسترس قرار می‌گیرند.
            ورودی: آرایه JSON از {d: base64 جی‌پگ} */
        /** v61.84: shareFiles فایل PDF (m = application/pdf، n = نام فایل) را هم می‌فرستد */
        @JavascriptInterface
        public boolean pdfShare() { return true; }

        @JavascriptInterface
        public boolean shareFiles(String json, final String title) {
            try {
                JSONArray a = new JSONArray(json);
                if (a.length() == 0) return false;
                File d = CamProvider.dir(MainActivity.this);
                File[] old = d.listFiles();
                long now = System.currentTimeMillis();
                if (old != null) for (File f : old) if (f.getName().startsWith("sh_") && now - f.lastModified() > 3600000L) f.delete();
                final java.util.ArrayList<Uri> uris = new java.util.ArrayList<>();
                String mime = "image/jpeg";
                for (int i = 0; i < a.length(); i++) {
                    org.json.JSONObject o = a.getJSONObject(i);
                    byte[] bytes = Base64.decode(o.getString("d"), Base64.DEFAULT);
                    boolean pdf = "application/pdf".equals(o.optString("m"));
                    if (pdf) mime = "application/pdf";
                    String n = "sh_" + now + "_" + (i + 1) + (pdf ? ".pdf" : ".jpg");
                    try (FileOutputStream os = new FileOutputStream(new File(d, n))) { os.write(bytes); }
                    Uri.Builder ub = new Uri.Builder().scheme("content").authority(CamProvider.AUTH).appendPath(n);
                    String dn = o.optString("n");
                    if (!dn.isEmpty()) ub.appendQueryParameter("n", dn.replaceAll("[\\\\/:*?\"<>|]", "-"));
                    uris.add(ub.build());
                }
                final String type = mime;
                runOnUiThread(() -> {
                    try {
                        Intent i;
                        if (uris.size() == 1) {
                            i = new Intent(Intent.ACTION_SEND);
                            i.putExtra(Intent.EXTRA_STREAM, uris.get(0));
                        } else {
                            i = new Intent(Intent.ACTION_SEND_MULTIPLE);
                            i.putParcelableArrayListExtra(Intent.EXTRA_STREAM, uris);
                        }
                        i.setType(type);
                        ClipData cd = ClipData.newRawUri("", uris.get(0));
                        for (int k = 1; k < uris.size(); k++) cd.addItem(new ClipData.Item(uris.get(k)));
                        i.setClipData(cd);
                        i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                        startActivity(Intent.createChooser(i, title == null || title.isEmpty() ? "ارسال رسید" : title));
                    } catch (Exception e) { toast("اشتراک ممکن نشد"); }
                });
                return true;
            } catch (Exception e) {
                toast("اشتراک ممکن نشد");
                return false;
            }
        }

        @JavascriptInterface
        public void share(String text) {
            Intent i = new Intent(Intent.ACTION_SEND);
            i.setType("text/plain");
            i.putExtra(Intent.EXTRA_TEXT, text);
            startActivity(Intent.createChooser(i, "ارسال"));
        }
    }
}
