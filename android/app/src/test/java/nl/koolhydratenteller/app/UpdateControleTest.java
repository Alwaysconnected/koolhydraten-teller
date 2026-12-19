package nl.koolhydratenteller.app;

import static org.junit.Assert.*;

import java.io.File;
import java.io.FileOutputStream;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import org.junit.Test;

public class UpdateControleTest {

    // SHA-256 van de tekst "abc"
    private static final String ABC = "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad";

    private static File bestand(String inhoud) throws Exception {
        File f = File.createTempFile("kh-test", ".apk");
        f.deleteOnExit();
        try (FileOutputStream o = new FileOutputStream(f)) { o.write(inhoud.getBytes(StandardCharsets.UTF_8)); }
        return f;
    }

    @Test public void goedeCodeKlopt() throws Exception {
        assertTrue(UpdateControle.klopt(bestand("abc"), ABC));
        assertTrue(UpdateControle.klopt(bestand("abc"), ABC.toUpperCase()));
    }

    @Test public void andereInhoudWordtGeweigerd() throws Exception {
        assertFalse(UpdateControle.klopt(bestand("abd"), ABC));
    }

    @Test public void andereCodeWordtGeweigerd() throws Exception {
        String fout = ABC.substring(0, 63) + (ABC.endsWith("d") ? "e" : "d");
        assertFalse(UpdateControle.klopt(bestand("abc"), fout));
    }

    @Test public void ontbrekendeOfOngeldigeCodeWordtGeweigerd() throws Exception {
        File f = bestand("abc");
        assertFalse(UpdateControle.klopt(f, null));
        assertFalse(UpdateControle.klopt(f, ""));
        assertFalse(UpdateControle.klopt(f, "   "));
        assertFalse(UpdateControle.klopt(f, "sha256:"));
        assertFalse(UpdateControle.klopt(f, "abc"));
        assertFalse(UpdateControle.klopt(f, "md5:" + ABC));
        assertNull(UpdateControle.code("xyz"));
    }

    @Test public void voorvoegselEnHoofdlettersWordenGenegeerd() throws Exception {
        File f = bestand("abc");
        assertTrue(UpdateControle.klopt(f, "sha256:" + ABC));
        assertTrue(UpdateControle.klopt(f, "SHA256:" + ABC.toUpperCase()));
        assertTrue(UpdateControle.klopt(f, "  sha256:" + ABC + "  "));
    }

    @Test public void ontbrekendBestandWordtGeweigerd() throws Exception {
        assertFalse(UpdateControle.klopt(new File("bestaat-niet.apk"), ABC));
    }

    @Test public void alleenEigenReleaseAdres() {
        assertTrue(UpdateControle.adresGoed(UpdateControle.TOEGESTAAN + "v1.38.1/koolhydraten-teller-1.38.1.apk"));
        assertFalse(UpdateControle.adresGoed("https://github.com/iemand/anders/releases/download/v1/x.apk"));
        assertFalse(UpdateControle.adresGoed(UpdateControle.TOEGESTAAN + "v1/x.zip"));
        assertFalse(UpdateControle.adresGoed(null));
    }

    @Test public void alleenGitHubHosts() throws Exception {
        assertTrue(UpdateControle.hostGoed(new URL("https://github.com/x")));
        assertTrue(UpdateControle.hostGoed(new URL("https://release-assets.githubusercontent.com/x")));
        assertTrue(UpdateControle.hostGoed(new URL("https://objects.githubusercontent.com/x")));
        assertFalse(UpdateControle.hostGoed(new URL("http://objects.githubusercontent.com/x")));
        assertFalse(UpdateControle.hostGoed(new URL("https://githubusercontent.com.evil.example/x")));
        assertFalse(UpdateControle.hostGoed(new URL("https://example.com/x")));
    }
}
