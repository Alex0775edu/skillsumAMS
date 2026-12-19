package in.skillsum.attendance;

import android.util.Log;

import com.getcapacitor.Plugin;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "SkillSumNativeBridge")
public class SkillSumNativeBridgePlugin extends Plugin {

    private static final String TAG = "SkillSumNativeBridge";

    @Override
    public void load() {
        super.load();

        if (!(getActivity() instanceof MainActivity)) {
            Log.e(TAG, "MainActivity instance unavailable.");
            return;
        }

        MainActivity activity = (MainActivity) getActivity();

        if (getBridge() == null || getBridge().getWebView() == null) {
            Log.e(TAG, "Capacitor WebView unavailable.");
            return;
        }

        getBridge().getWebView().addJavascriptInterface(
            activity.getNativeFileBridge(),
            "SkillSumNativeBridge"
        );

        Log.i(TAG, "Native JavaScript bridge registered before page load.");
    }
}