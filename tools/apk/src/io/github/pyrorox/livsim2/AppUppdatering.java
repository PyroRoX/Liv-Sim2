package io.github.pyrorox.livsim2;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Letar efter en ny version av själva appen (APK:n) på GitHub Pages: apk/version.json skrivs av tools/apk/bygg.sh
 * med versionsnummer, storlek och SHA-256. Nedladdningen kontrolleras mot båda innan den lämnas till Android.
 * Ren Java (inga Android-klasser), så den går att testa på en vanlig dator.
 */
public class AppUppdatering {
    public interface Steg { void steg(long klart, long av); }

    public static class Info {
        public final int kod; public final String namn, sha256; public final long storlek;
        Info(int kod, String namn, long storlek, String sha256) { this.kod = kod; this.namn = namn; this.storlek = storlek; this.sha256 = sha256; }
    }

    private final String bas;
    public AppUppdatering() { this(Uppdaterare.BAS); }
    public AppUppdatering(String bas) { this.bas = bas; }

    static String falt(String json, String namn) {
        Matcher m = Pattern.compile("\"" + namn + "\"\\s*:\\s*(\"([^\"]*)\"|(-?\\d+))").matcher(json);
        if (!m.find()) return null;
        return m.group(2) != null ? m.group(2) : m.group(3);
    }

    /** Appen som finns på GitHub just nu. */
    public Info sok() throws IOException {
        String j = new String(Uppdaterare.hamta(bas + "apk/version.json?t=" + System.currentTimeMillis()), StandardCharsets.UTF_8);
        String kod = falt(j, "kod"), namn = falt(j, "namn"), st = falt(j, "storlek"), sha = falt(j, "sha256");
        if (kod == null || st == null || sha == null || sha.length() != 64) throw new IOException("version.json är ofullständig");
        return new Info(Integer.parseInt(kod), namn != null ? namn : kod, Long.parseLong(st), sha.toLowerCase());
    }

    /** Laddar ner APK:n och kontrollerar storlek och SHA-256. */
    public byte[] hamta(Info i, Steg steg) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(bas + "apk/LivSim2.apk?kod=" + i.kod).openConnection();
        c.setConnectTimeout(15000); c.setReadTimeout(30000); c.setUseCaches(false);
        try {
            if (c.getResponseCode() != 200) throw new IOException("HTTP " + c.getResponseCode() + " för appen");
            ByteArrayOutputStream o = new ByteArrayOutputStream((int) Math.max(1024, i.storlek));
            MessageDigest md;
            try { md = MessageDigest.getInstance("SHA-256"); } catch (Exception e) { throw new IOException("SHA-256 saknas"); }
            try (InputStream in = c.getInputStream()) {
                byte[] b = new byte[65536]; int n; long klart = 0, sist = 0;
                while ((n = in.read(b)) > 0) {
                    o.write(b, 0, n); md.update(b, 0, n); klart += n;
                    if (klart > i.storlek + 1024) throw new IOException("appen är större än väntat");
                    if (steg != null && (klart - sist > 200000 || klart == i.storlek)) { sist = klart; steg.steg(klart, i.storlek); }
                }
            }
            if (o.size() != i.storlek) throw new IOException("nedladdningen blev ofullständig (" + o.size() + " av " + i.storlek + " byte)");
            StringBuilder h = new StringBuilder(); for (byte x : md.digest()) h.append(String.format("%02x", x));
            // GitHub kan ha bytt app mitt i nedladdningen: då stämmer inte summan och man får försöka igen
            if (!h.toString().equals(i.sha256)) throw new IOException("kontrollsumman stämmer inte, försök igen om en stund");
            return o.toByteArray();
        } finally { c.disconnect(); }
    }
}
