package nl.koolhydratenteller.app;

import androidx.appcompat.app.AppCompatDelegate;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Laat de Android-kant (stroken achter de statusbalk en navigatiebalk, keuzelijsten)
 * meegaan met de gekozen weergave: "light", "dark" of "auto" (de telefoon volgen).
 */
@CapacitorPlugin(name = "Weergave")
public class Weergave extends Plugin {

    @PluginMethod
    public void zet(PluginCall call) {
        final int stand = nachtstand(call.getString("stand", "auto"));
        getBridge().executeOnMainThread(() -> {
            try {
                getActivity().getDelegate().setLocalNightMode(stand);
                call.resolve();
            } catch (Exception e) {
                call.reject("Weergave aanpassen lukte niet");
            }
        });
    }

    static int nachtstand(String stand) {
        if ("light".equals(stand)) return AppCompatDelegate.MODE_NIGHT_NO;
        if ("dark".equals(stand)) return AppCompatDelegate.MODE_NIGHT_YES;
        return AppCompatDelegate.MODE_NIGHT_FOLLOW_SYSTEM;
    }
}
