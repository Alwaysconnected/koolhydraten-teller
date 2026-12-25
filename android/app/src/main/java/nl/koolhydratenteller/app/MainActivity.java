package nl.koolhydratenteller.app;

import android.os.Bundle;
import android.webkit.WebSettings;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    // Hoeveel groter de tekst maximaal mag worden dan normaal (1.15 = 15%).
    // De app volgt de tekstgrootte van de telefoon, maar met een bovengrens,
    // zodat de tabs en kaarten op het scherm blijven passen.
    private static final float MAX_TEKSTSCHAAL = 1.15f;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(AppBijwerken.class);  // knop "App bijwerken" in Instellingen
        registerPlugin(Weergave.class);  // keuze licht of donker in Instellingen
        super.onCreate(savedInstanceState);
    }

    @Override
    public void onResume() {
        super.onResume();
        if (getBridge() == null || getBridge().getWebView() == null) return;
        WebSettings instellingen = getBridge().getWebView().getSettings();
        float schaal = getResources().getConfiguration().fontScale;
        instellingen.setTextZoom(Math.round(Math.min(schaal, MAX_TEKSTSCHAAL) * 100));
    }
}
