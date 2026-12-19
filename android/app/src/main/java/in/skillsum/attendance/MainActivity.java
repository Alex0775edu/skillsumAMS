package in.skillsum.attendance;

import android.content.ContentValues;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.widget.Toast;

import androidx.core.content.FileProvider;

import com.getcapacitor.BridgeActivity;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import org.json.JSONObject;

public class MainActivity extends BridgeActivity {

    private final NativeFileBridge nativeFileBridge = new NativeFileBridge();
    private volatile File verifiedUpdateApk;
    private volatile String verifiedUpdateSha256;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(SkillSumNativeBridgePlugin.class);
        super.onCreate(savedInstanceState);
    }

    public NativeFileBridge getNativeFileBridge() {
        return nativeFileBridge;
    }

    private void dispatchUpdateEvent(String status, String message) {
        try {
            JSONObject detail = new JSONObject();
            detail.put("status", status);
            detail.put("message", message == null ? "" : message);

            String script =
                    "window.dispatchEvent(new CustomEvent('skillsum:update-native', {detail:"
                    + detail.toString() + "}));";

            runOnUiThread(() -> {
                try {
                    if (getBridge() != null && getBridge().getWebView() != null) {
                        getBridge().getWebView().evaluateJavascript(script, null);
                    }
                } catch (Exception e) {
                    e.printStackTrace();
                }
            });
        } catch (Exception e) {
            e.printStackTrace();
        }
    }
    public class NativeFileBridge {
        @JavascriptInterface
        public String getAppVersion() {
            try {
                JSONObject result = new JSONObject();
                result.put("versionCode",
                        ApkUpdateManager.getInstalledVersionCode(MainActivity.this));
                result.put("versionName",
                        ApkUpdateManager.getInstalledVersionName(MainActivity.this));
                result.put("platform", "android");
                return result.toString();
            } catch (Exception e) {
                return "{}";
            }
        }

        @JavascriptInterface
        public boolean canInstallPackages() {
            return ApkUpdateManager.canInstallPackages(MainActivity.this);
        }

        @JavascriptInterface
        public boolean openInstallPermissionSettings() {
            try {
                ApkUpdateManager.openInstallPermissionSettings(MainActivity.this);
                return true;
            } catch (Exception e) {
                dispatchUpdateEvent("error", e.getMessage());
                return false;
            }
        }

        @JavascriptInterface
        public void downloadUpdate(
                String downloadUrl,
                String expectedSha256,
                int expectedVersionCode) {

            verifiedUpdateApk = null;
            verifiedUpdateSha256 = null;

            ApkUpdateManager.downloadAndVerify(
                    MainActivity.this,
                    downloadUrl,
                    expectedSha256,
                    expectedVersionCode,
                    new ApkUpdateManager.DownloadCallback() {
                        @Override
                        public void onSuccess(File apkFile) {
                            verifiedUpdateApk = apkFile;
                            verifiedUpdateSha256 = expectedSha256;
                            dispatchUpdateEvent(
                                    "download_success",
                                    "APK downloaded and verified successfully.");
                        }

                        @Override
                        public void onError(String message) {
                            verifiedUpdateApk = null;
                            verifiedUpdateSha256 = null;
                            dispatchUpdateEvent("download_error", message);
                        }
                    });
        }

        @JavascriptInterface
        public boolean installUpdate() {
            File apkFile = verifiedUpdateApk;
            String expectedSha256 = verifiedUpdateSha256;

            if (apkFile == null || expectedSha256 == null) {
                dispatchUpdateEvent("error",
                        "No verified update is available. Download again.");
                return false;
            }

            try {
                if (!ApkUpdateManager.canInstallPackages(MainActivity.this)) {
                    ApkUpdateManager.openInstallPermissionSettings(MainActivity.this);
                    dispatchUpdateEvent("permission_required",
                            "Allow installation for SkillSum Attendance, then tap Install again.");
                    return true;
                }

                ApkUpdateManager.installVerifiedApk(
                        MainActivity.this, apkFile, expectedSha256);

                dispatchUpdateEvent("install_started",
                        "Android package installer opened.");
                return true;

            } catch (Exception e) {
                dispatchUpdateEvent("error", e.getMessage());
                return false;
            }
        }
        @JavascriptInterface
        public boolean saveAndOpenFile(String base64Data, String filename, String mimeType) {
            try {
                byte[] fileBytes = Base64.decode(base64Data, Base64.DEFAULT);
                Uri fileUri = null;

                Uri shareUri = null;

                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    ContentValues values = new ContentValues();
                    values.put(MediaStore.MediaColumns.DISPLAY_NAME, filename);
                    values.put(MediaStore.MediaColumns.MIME_TYPE, mimeType);
                    values.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);

                    fileUri = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
                    if (fileUri != null) {
                        try (OutputStream os = getContentResolver().openOutputStream(fileUri)) {
                            if (os != null) {
                                os.write(fileBytes);
                                os.flush();
                            }
                        }
                    }

                    // Also save to cache for universal FileProvider sharing
                    File cacheFile = new File(getCacheDir(), filename);
                    try (FileOutputStream fos = new FileOutputStream(cacheFile)) {
                        fos.write(fileBytes);
                        fos.flush();
                    }
                    shareUri = FileProvider.getUriForFile(MainActivity.this, getPackageName() + ".fileprovider", cacheFile);
                } else {
                    File downloadsDir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS);
                    if (!downloadsDir.exists()) {
                        downloadsDir.mkdirs();
                    }
                    File file = new File(downloadsDir, filename);
                    try (FileOutputStream fos = new FileOutputStream(file)) {
                        fos.write(fileBytes);
                        fos.flush();
                    }
                    shareUri = FileProvider.getUriForFile(MainActivity.this, getPackageName() + ".fileprovider", file);
                }

                final Uri finalShareUri = shareUri;
                runOnUiThread(() -> {
                    Toast.makeText(MainActivity.this, "Saved to Downloads: " + filename, Toast.LENGTH_LONG).show();
                    try {
                        if (finalShareUri != null) {
                            Intent shareIntent = new Intent(Intent.ACTION_SEND);
                            shareIntent.setType(mimeType);
                            shareIntent.putExtra(Intent.EXTRA_STREAM, finalShareUri);
                            shareIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                            Intent chooser = Intent.createChooser(shareIntent, "SkillSum — " + filename);
                            chooser.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                            chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                            startActivity(chooser);
                        }
                    } catch (Exception ex) {
                        ex.printStackTrace();
                    }
                });

                return true;
            } catch (Exception e) {
                e.printStackTrace();
                runOnUiThread(() -> {
                    Toast.makeText(MainActivity.this, "Export error: " + e.getMessage(), Toast.LENGTH_LONG).show();
                });
                return false;
            }
        }
    }
}
