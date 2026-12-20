package ir.motalla.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.URL;
import java.nio.charset.StandardCharsets;

import javax.net.ssl.HttpsURLConnection;
import org.json.JSONArray;
import org.json.JSONObject;

/** v135.7 خواسته صاحب اپ، دریافت دوره‌ای اعلان با کلید همین گوشی و بدون نگهداری مجوز حساب. */
public final class PhoneAlerts extends JobService {
    private static final String CHANNEL = "activity";
    private static final int JOB = 1357, NOTICE = 1358;
    private volatile JobParameters running;

    private static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences("alerts", MODE_PRIVATE);
    }

    private static NotificationManager manager(Context c) {
        return c.getSystemService(NotificationManager.class);
    }

    static boolean allowed(Context c) {
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel channel = new NotificationChannel(CHANNEL, "فعالیت‌های مطلا", NotificationManager.IMPORTANCE_DEFAULT);
            manager(c).createNotificationChannel(channel);
            if (manager(c).getNotificationChannel(CHANNEL).getImportance() == NotificationManager.IMPORTANCE_NONE) return false;
        }
        return manager(c).areNotificationsEnabled();
    }

    static boolean enabled(Context c) {
        return prefs(c).contains("key") && c.getSystemService(JobScheduler.class).getPendingJob(JOB) != null;
    }

    static synchronized boolean set(Context c, String key) {
        if (key == null || (!key.isEmpty() && !key.matches("[0-9a-f]{64}"))) return false;
        JobScheduler jobs = c.getSystemService(JobScheduler.class);
        if (key.isEmpty()) {
            prefs(c).edit().clear().apply();
            jobs.cancel(JOB);
            manager(c).cancel(NOTICE);
            manager(c).cancel(NOTICE + 1);
            return true;
        }
        if (!allowed(c)) return false;
        prefs(c).edit().clear().putString("key", key).apply();
        try {
            JobInfo job = new JobInfo.Builder(JOB, new ComponentName(c, PhoneAlerts.class))
                .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
                .setPersisted(true).setPeriodic(15 * 60 * 1000L).build();
            if (jobs.schedule(job) == JobScheduler.RESULT_SUCCESS) return true;
        } catch (RuntimeException ignored) {}
        prefs(c).edit().clear().apply();
        return false;
    }

    static boolean show(Context c, String text, boolean test) {
        if (!allowed(c) || !prefs(c).contains("key")) return false;
        Intent intent = new Intent(c, MainActivity.class);
        PendingIntent open = PendingIntent.getActivity(c, 0, intent,
            PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        Notification.Builder n = Build.VERSION.SDK_INT >= 26 ?
            new Notification.Builder(c, CHANNEL) : new Notification.Builder(c);
        n.setSmallIcon(R.drawable.ic_notification).setContentTitle("مطلا")
            .setContentText(text).setStyle(new Notification.BigTextStyle().bigText(text))
            .setVisibility(Notification.VISIBILITY_PRIVATE).setContentIntent(open).setAutoCancel(true);
        try {
            manager(c).notify(test ? NOTICE + 1 : NOTICE, n.build());
            return true;
        } catch (SecurityException denied) { return false; }
    }

    @Override public boolean onStartJob(JobParameters params) {
        String key = prefs(this).getString("key", "");
        if (key.isEmpty() || !allowed(this)) return false;
        running = params;
        new Thread(() -> {
            try { poll(params, key); }
            catch (Exception ignored) { /* بدون تأیید، در نوبت بعد دوباره می‌گیریم */ }
            finally {
                if (running == params) {
                    running = null;
                    jobFinished(params, false);
                }
            }
        }, "motalla-alerts").start();
        return true;
    }

    private void poll(JobParameters params, String key) throws Exception {
        URL url = new URL(new URL(getString(R.string.server_url)), "/api/push/android");
        HttpsURLConnection http = (HttpsURLConnection) url.openConnection();
        try {
            http.setInstanceFollowRedirects(false);
            http.setUseCaches(false);
            http.setConnectTimeout(12000);
            http.setReadTimeout(12000);
            http.setRequestMethod("POST");
            http.setRequestProperty("Authorization", "Bearer " + key);
            http.setRequestProperty("Content-Type", "application/json");
            http.setDoOutput(true);
            long ack = prefs(this).getLong("ack", 0);
            try (OutputStream out = http.getOutputStream()) {
                out.write(new JSONObject().put("ack",ack).toString().getBytes(StandardCharsets.UTF_8));
            }
            int code = http.getResponseCode();
            if (code == 401) {
                synchronized (PhoneAlerts.class) {
                    if (key.equals(prefs(this).getString("key", ""))) set(this, "");
                }
                return;
            }
            if (code != 200) return;
            StringBuilder body = new StringBuilder();
            try (BufferedReader in = new BufferedReader(new InputStreamReader(http.getInputStream(), StandardCharsets.UTF_8))) {
                String line;
                while ((line = in.readLine()) != null) body.append(line);
            }
            JSONArray messages = new JSONObject(body.toString()).getJSONArray("messages");
            int count = messages.length();
            if (count < 1) return;
            JSONObject last = messages.getJSONObject(count - 1);
            String by = last.optString("by");
            String text = (by.isEmpty() ? "" : by + " · ") + last.getString("body");
            if (count > 1) text += " و " + (count - 1) + " فعالیت دیگر";
            synchronized (PhoneAlerts.class) {
                if (running != params || !key.equals(prefs(this).getString("key", ""))) return;
                if (show(this, text, false)) prefs(this).edit().putLong("ack", last.getLong("id")).apply();
            }
        } finally { http.disconnect(); }
    }

    @Override public boolean onStopJob(JobParameters params) {
        running = null;
        return false;
    }
}
