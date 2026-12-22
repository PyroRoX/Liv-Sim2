package io.github.pyrorox.livsim2;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Androids notiser: direkt (när spelet går i bakgrunden) och planerade påminnelser när appen är stängd
 * (födelsedagar, bebisen, räkningar och "titta in"). Spelet räknar ut påminnelserna (apkPaminnelser i js/apk.js).
 * Klassen är också mottagaren som AlarmManager väcker när en påminnelse ska visas.
 */
public class Notiser extends BroadcastReceiver {
    static final String KANAL = "familjen";
    static final int MAX = 12;

    static void kanal(Context c) {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationManager m = c.getSystemService(NotificationManager.class);
        if (m.getNotificationChannel(KANAL) != null) return;
        NotificationChannel k = new NotificationChannel(KANAL, "Familjen", NotificationManager.IMPORTANCE_DEFAULT);
        k.setDescription("Påminnelser om familjen i Liv Sim 2");
        m.createNotificationChannel(k);
    }

    static boolean tillaten(Context c) {
        if (Build.VERSION.SDK_INT >= 33 && c.checkSelfPermission("android.permission.POST_NOTIFICATIONS") != android.content.pm.PackageManager.PERMISSION_GRANTED) return false;
        NotificationManager m = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        return Build.VERSION.SDK_INT < 24 || m.areNotificationsEnabled();
    }

    /** Visar en notis direkt. Ett tryck öppnar spelet. */
    static void visa(Context c, int id, String titel, String text) {
        if (!tillaten(c)) return;
        kanal(c);
        Intent oppna = new Intent(c, MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent pi = PendingIntent.getActivity(c, 0, oppna, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(c, KANAL) : new Notification.Builder(c);
        b.setSmallIcon(R.drawable.ic_notis).setContentTitle(titel).setContentText(text).setStyle(new Notification.BigTextStyle().bigText(text))
            .setContentIntent(pi).setAutoCancel(true).setColor(0xFF5B6CFF);
        ((NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE)).notify(id, b.build());
    }

    static PendingIntent larm(Context c, int i, String titel, String text) {
        Intent in = new Intent(c, Notiser.class).setAction("paminnelse-" + i).putExtra("titel", titel).putExtra("text", text);
        return PendingIntent.getBroadcast(c, 100 + i, in, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    /** Ersätter alla planerade påminnelser med listan [{ om: minuter, titel, text }]. En tom lista tar bort dem. */
    static void planera(Context c, String json) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        SharedPreferences sp = c.getSharedPreferences("notiser", Context.MODE_PRIVATE);
        int forut = sp.getInt("antal", 0);
        for (int i = 0; i < Math.max(forut, MAX); i++) am.cancel(larm(c, i, "", ""));
        int n = 0;
        try {
            JSONArray a = new JSONArray(json == null || json.isEmpty() ? "[]" : json);
            long nu = System.currentTimeMillis();
            for (int i = 0; i < a.length() && n < MAX; i++) {
                JSONObject o = a.getJSONObject(i);
                long nar = nu + Math.max(1, o.optLong("om", 0)) * 60000L;
                PendingIntent pi = larm(c, n, o.optString("titel", "Liv Sim 2"), o.optString("text", ""));
                // ungefärlig tid räcker (inga extra behörigheter): Android får skjuta på den en stund för att spara batteri
                if (Build.VERSION.SDK_INT >= 23) am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, nar, pi); else am.set(AlarmManager.RTC_WAKEUP, nar, pi);
                n++;
            }
        } catch (Exception e) { /* felaktig lista: inga påminnelser */ }
        sp.edit().putInt("antal", n).apply();
    }

    @Override public void onReceive(Context c, Intent in) {
        String a = in.getAction();
        if (a == null || !a.startsWith("paminnelse-")) return;
        int i; try { i = Integer.parseInt(a.substring(11)); } catch (NumberFormatException e) { i = 0; }
        visa(c, 200 + i, in.getStringExtra("titel"), in.getStringExtra("text"));
    }
}
