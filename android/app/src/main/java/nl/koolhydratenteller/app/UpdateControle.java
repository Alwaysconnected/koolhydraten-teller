package nl.koolhydratenteller.app;

import java.io.File;
import java.io.FileInputStream;
import java.io.InputStream;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Locale;

/**
 * Controles voor App bijwerken, los van Android zodat ze met gewone unit tests te testen zijn.
 */
public final class UpdateControle {

    public static final String TOEGESTAAN = "https://github.com/Alwaysconnected/koolhydraten-teller/releases/download/";

    private UpdateControle() {}

    /** Beginadres: alleen release-bestanden van deze repository die eindigen op .apk. */
    public static boolean adresGoed(String adres) {
        return adres != null && adres.startsWith(TOEGESTAAN) && adres.endsWith(".apk");
    }

    /** Doorverwijzing: alleen https naar github.com of de downloadservers van GitHub. */
    public static boolean hostGoed(URL u) {
        if (u == null) return false;
        String h = u.getHost() == null ? "" : u.getHost().toLowerCase(Locale.ROOT);
        return "https".equals(u.getProtocol()) && (h.equals("github.com") || h.endsWith(".githubusercontent.com"));
    }

    /** Verwachte controlecode: 64 hex-tekens, eventueel met "sha256:" ervoor; terug in kleine letters, anders null. */
    public static String code(String sha) {
        if (sha == null) return null;
        String s = sha.trim().toLowerCase(Locale.ROOT);
        if (s.startsWith("sha256:")) s = s.substring(7).trim();
        return s.matches("[0-9a-f]{64}") ? s : null;
    }

    /** SHA-256 van een bestand als 64 kleine hex-tekens. */
    public static String sha256(File f) throws Exception {
        MessageDigest md = MessageDigest.getInstance("SHA-256");
        try (InputStream in = new FileInputStream(f)) {
            byte[] buf = new byte[65536];
            int n;
            while ((n = in.read(buf)) > 0) md.update(buf, 0, n);
        }
        return hex(md.digest());
    }

    public static String hex(byte[] b) {
        StringBuilder s = new StringBuilder();
        for (byte x : b) s.append(String.format(Locale.ROOT, "%02x", x));
        return s.toString();
    }

    /** Klopt het bestand met de verwachte code? Ontbrekende of ongeldige code telt als niet kloppend. */
    public static boolean klopt(File f, String verwacht) throws Exception {
        String v = code(verwacht);
        if (v == null || f == null || !f.isFile()) return false;
        String echt = sha256(f);
        if (echt == null || echt.length() != 64) return false;
        // Vergelijken in vaste tijd
        return MessageDigest.isEqual(v.getBytes(StandardCharsets.US_ASCII), echt.getBytes(StandardCharsets.US_ASCII));
    }
}
