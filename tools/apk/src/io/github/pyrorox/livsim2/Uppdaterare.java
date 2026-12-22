package io.github.pyrorox.livsim2;

import java.io.*;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Hämtar en ny version av spelet från GitHub Pages: samma fillista (SHELL) och version (C) som sw.js.
 * Allt laddas ner till en ny mapp, och den blir aktiv först när varje fil har kommit, så att spelet aldrig
 * kör filer från två versioner. Ren Java (inga Android-klasser), så den går att testa på en vanlig dator.
 */
public class Uppdaterare {
    public interface Steg { void steg(int klara, int av); }

    public static final String BAS = "https://pyrorox.github.io/Liv-Sim2/";

    /** Versionen och fillistan som sw.js anger. */
    public static class Info {
        public final String version; public final List<String> filer;
        Info(String v, List<String> f) { version = v; filer = f; }
    }

    private final File rot;   // appens egen mapp (filesDir)
    private final String bas;

    public Uppdaterare(File rot) { this(rot, BAS); }
    public Uppdaterare(File rot, String bas) { this.rot = rot; this.bas = bas; }

    /** Versionsnumret i 'livet2-v284' (284), eller -1. */
    public static int nummer(String v) {
        if (v == null) return -1;
        Matcher m = Pattern.compile("v(\\d+)").matcher(v);
        return m.find() ? Integer.parseInt(m.group(1)) : -1;
    }

    /** Läser sw.js och tar fram versionen och fillistan. */
    public static Info tolka(String sw) throws IOException {
        Matcher c = Pattern.compile("const C='([^']+)'").matcher(sw);
        Matcher s = Pattern.compile("const SHELL=\\[([^\\]]*)\\]", Pattern.DOTALL).matcher(sw);
        if (!c.find() || !s.find()) throw new IOException("sw.js saknar version eller fillista");
        List<String> filer = new ArrayList<>();
        Matcher f = Pattern.compile("'([^']+)'").matcher(s.group(1));
        while (f.find()) { String n = f.group(1); if (!n.equals("./") && !n.contains("..")) filer.add(n); }
        if (!filer.contains("index.html")) throw new IOException("fillistan saknar index.html");
        return new Info(c.group(1), filer);
    }

    /** Den senaste versionen på GitHub. */
    public Info sok() throws IOException {
        return tolka(new String(hamta(bas + "sw.js?t=" + System.currentTimeMillis()), StandardCharsets.UTF_8));
    }

    /** Mappen med den version som är aktiv, eller null (då används den som följde med appen). */
    public File aktiv() {
        File a = new File(rot, "aktiv.txt");
        if (!a.exists()) return null;
        try {
            String n = new String(lasAlla(new FileInputStream(a)), StandardCharsets.UTF_8).trim();
            File d = new File(rot, n);
            return n.startsWith("spel-") && new File(d, "index.html").exists() ? d : null;
        } catch (IOException e) { return null; }
    }

    /** Versionen i den aktiva mappen, eller null. */
    public String aktivVersion() {
        File d = aktiv(); if (d == null) return null;
        try { return new String(lasAlla(new FileInputStream(new File(d, "version.txt"))), StandardCharsets.UTF_8).trim(); }
        catch (IOException e) { return null; }
    }

    /**
     * Laddar ner versionen i info till en ny mapp och gör den aktiv. Byter GitHub version medan filerna hämtas
     * börjar den om med den nya, så att alla filer kommer från samma version.
     */
    public String uppdatera(Info info, Steg steg) throws IOException {
        for (int forsok = 0; forsok < 3; forsok++) {
            File ny = new File(rot, "ny-" + System.currentTimeMillis());
            try {
                int i = 0;
                for (String f : info.filer) {
                    byte[] b = hamta(bas + f + "?apk=" + nummer(info.version));
                    File ut = new File(ny, f); File p = ut.getParentFile();
                    if (p != null && !p.isDirectory() && !p.mkdirs()) throw new IOException("kunde inte skapa " + p);
                    try (FileOutputStream o = new FileOutputStream(ut)) { o.write(b); }
                    if (steg != null) steg.steg(++i, info.filer.size());
                }
                // har GitHub hunnit byta version under tiden? då hämtas den nya i stället
                Info igen = sok();
                if (!igen.version.equals(info.version)) { radera(ny); info = igen; continue; }
                try (FileOutputStream o = new FileOutputStream(new File(ny, "version.txt"))) { o.write(info.version.getBytes(StandardCharsets.UTF_8)); }
                String namn = "spel-" + nummer(info.version) + "-" + System.currentTimeMillis();
                File mal = new File(rot, namn);
                if (!ny.renameTo(mal)) throw new IOException("kunde inte byta namn på mappen");
                // aktiv.txt skrivs till en tillfällig fil som sedan byter namn: ett avbrott lämnar den gamla versionen
                File tmp = new File(rot, "aktiv.tmp");
                try (FileOutputStream o = new FileOutputStream(tmp)) { o.write(namn.getBytes(StandardCharsets.UTF_8)); }
                if (!tmp.renameTo(new File(rot, "aktiv.txt"))) throw new IOException("kunde inte spara den aktiva versionen");
                stada(namn);
                return info.version;
            } catch (IOException e) { radera(ny); throw e; }
        }
        throw new IOException("GitHub bytte version flera gånger under nedladdningen, försök igen om en stund");
    }

    /** Går tillbaka till versionen som följde med appen. */
    public void aterstall() { new File(rot, "aktiv.txt").delete(); stada(null); }

    /** Tar bort gamla och halvfärdiga mappar (utom den aktiva). */
    public void stada(String behall) {
        File[] l = rot.listFiles(); if (l == null) return;
        for (File f : l) if (f.isDirectory() && (f.getName().startsWith("spel-") || f.getName().startsWith("ny-")) && !f.getName().equals(behall)) radera(f);
    }

    static void radera(File f) {
        File[] l = f.listFiles(); if (l != null) for (File c : l) radera(c);
        f.delete();
    }

    static byte[] hamta(String url) throws IOException {
        IOException sist = null;
        for (int i = 0; i < 3; i++) {
            HttpURLConnection c = null;
            try {
                c = (HttpURLConnection) new URL(url).openConnection();
                c.setConnectTimeout(15000); c.setReadTimeout(30000); c.setUseCaches(false);
                c.setRequestProperty("Cache-Control", "no-cache");
                int kod = c.getResponseCode();
                if (kod != 200) throw new IOException("HTTP " + kod + " för " + url);
                return lasAlla(c.getInputStream());
            } catch (IOException e) { sist = e; try { Thread.sleep(800L * (i + 1)); } catch (InterruptedException ie) { break; } }
            finally { if (c != null) c.disconnect(); }
        }
        throw sist;
    }

    static byte[] lasAlla(InputStream in) throws IOException {
        try (InputStream i = in) {
            ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] b = new byte[65536]; int n;
            while ((n = i.read(b)) > 0) o.write(b, 0, n);
            return o.toByteArray();
        }
    }
}
