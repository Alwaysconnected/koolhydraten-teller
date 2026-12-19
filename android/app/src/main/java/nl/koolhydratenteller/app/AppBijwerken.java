package nl.koolhydratenteller.app;

import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;

/**
 * Nieuwe versie van de app downloaden en de installatie van Android starten.
 * Alleen APK's van de eigen GitHub-repository worden geaccepteerd.
 * De download wordt gecontroleerd met de SHA-256-controlecode die GitHub bij het release-bestand geeft;
 * klopt die niet, dan wordt er niets geïnstalleerd.
 * Android vraagt de gebruiker altijd zelf om de installatie te bevestigen.
 */
@CapacitorPlugin(name = "AppBijwerken")
public class AppBijwerken extends Plugin {

    @Override
    public void load() {
        // Oude downloads opruimen bij het starten van de app
        ruimOp();
    }

    private void ruimOp() {
        File map = new File(getContext().getCacheDir(), "update");
        File[] oud = map.listFiles();
        if (oud != null) for (File f : oud) f.delete();
    }

    @PluginMethod
    public void magInstalleren(PluginCall call) {
        JSObject r = new JSObject();
        r.put("mag", Build.VERSION.SDK_INT < 26 || getContext().getPackageManager().canRequestPackageInstalls());
        call.resolve(r);
    }

    @PluginMethod
    public void toestemmingGeven(PluginCall call) {
        if (Build.VERSION.SDK_INT >= 26) {
            Intent i = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getContext().getPackageName()));
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
        }
        call.resolve();
    }

    @PluginMethod
    public void installeer(PluginCall call) {
        String adres = call.getString("url", "");
        if (!UpdateControle.adresGoed(adres)) {
            call.reject("onbekend adres");
            return;
        }
        final String verwacht = UpdateControle.code(call.getString("sha256", ""));
        if (verwacht == null) {
            call.reject("geen controlecode", "CONTROLE");
            return;
        }
        if (Build.VERSION.SDK_INT >= 26 && !getContext().getPackageManager().canRequestPackageInstalls()) {
            call.reject("geen toestemming", "TOESTEMMING");
            return;
        }
        new Thread(() -> {
            File map = new File(getContext().getCacheDir(), "update");
            ruimOp();
            map.mkdirs();
            File apk = new File(map, "koolhydraten-teller.apk");
            HttpURLConnection con = null;
            try {
                URL url = new URL(adres);
                // Doorverwijzingen volgen (GitHub stuurt door naar een downloadserver), alleen via https
                for (int i = 0; i < 5; i++) {
                    con = (HttpURLConnection) url.openConnection();
                    con.setInstanceFollowRedirects(false);
                    con.setConnectTimeout(15000);
                    con.setReadTimeout(60000);
                    int status = con.getResponseCode();
                    if (status >= 300 && status < 400) {
                        String volgende = con.getHeaderField("Location");
                        con.disconnect();
                        url = new URL(url, volgende);
                        if (!UpdateControle.hostGoed(url)) throw new Exception("onbekende downloadserver");
                        continue;
                    }
                    if (status != 200) throw new Exception("status " + status);
                    break;
                }
                try (InputStream in = con.getInputStream(); OutputStream out = new FileOutputStream(apk)) {
                    byte[] buf = new byte[65536];
                    int n;
                    while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
                }
                if (!UpdateControle.klopt(apk, verwacht)) {
                    apk.delete();
                    call.reject("controlecode klopt niet", "CONTROLE");
                    return;
                }
                Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", apk);
                Intent i = new Intent(Intent.ACTION_VIEW);
                i.setDataAndType(uri, "application/vnd.android.package-archive");
                i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(i);
                call.resolve();
            } catch (Exception e) {
                apk.delete();
                call.reject("download mislukt: " + e.getMessage());
            } finally {
                if (con != null) con.disconnect();
            }
        }).start();
    }
}
