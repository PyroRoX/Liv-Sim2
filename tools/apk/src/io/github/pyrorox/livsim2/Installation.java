package io.github.pyrorox.livsim2;

import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInstaller;
import android.os.Build;

import java.io.IOException;
import java.io.OutputStream;

/**
 * Installerar en ny APK över appen med Androids PackageInstaller. Android visar själv rutan där man godkänner
 * (och första gången frågan om Liv Sim 2 får installera appar). Samma nyckel betyder att sparningen ligger kvar.
 * Klassen är också mottagaren som får besked om hur det gick.
 */
public class Installation extends BroadcastReceiver {
    static final String AKTION = "io.github.pyrorox.livsim2.INSTALLERAD";

    static void installera(Context c, byte[] apk) throws IOException {
        PackageInstaller pi = c.getPackageManager().getPackageInstaller();
        PackageInstaller.SessionParams p = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
        p.setAppPackageName(c.getPackageName());
        p.setSize(apk.length);
        int id = pi.createSession(p);
        try (PackageInstaller.Session s = pi.openSession(id)) {
            try (OutputStream o = s.openWrite("LivSim2.apk", 0, apk.length)) { o.write(apk); s.fsync(o); }
            Intent in = new Intent(c, Installation.class).setAction(AKTION);
            int fl = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0);   // Android fyller i resultatet
            s.commit(PendingIntent.getBroadcast(c, 31, in, fl).getIntentSender());
        } catch (IOException | RuntimeException e) { try { pi.abandonSession(id); } catch (Exception x) { /* redan borta */ } throw e; }
    }

    @Override public void onReceive(Context c, Intent in) {
        if (!AKTION.equals(in.getAction())) return;
        int st = in.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
        if (st == PackageInstaller.STATUS_PENDING_USER_ACTION) {
            Intent godkann = in.getParcelableExtra(Intent.EXTRA_INTENT);
            if (godkann != null) { godkann.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK); c.startActivity(godkann); }
            return;
        }
        // lyckas installationen startas appen om av Android; annars får spelet veta varför
        if (st != PackageInstaller.STATUS_SUCCESS) {
            String fel = in.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE);
            MainActivity a = MainActivity.aktiv;
            if (a != null) a.appFel(st == PackageInstaller.STATUS_FAILURE_ABORTED ? "Installationen avbröts." : "Installationen misslyckades" + (fel != null ? ": " + fel : "."));
        }
    }
}
