package in.skillsum.attendance;

import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;

import androidx.core.content.FileProvider;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.security.cert.Certificate;
import java.security.cert.CertificateFactory;
import java.security.cert.X509Certificate;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public final class ApkUpdateManager {

    private static final String PACKAGE_NAME = "in.skillsum.attendance";
    private static final String FILE_PROVIDER_SUFFIX = ".fileprovider";
    private static final long MAX_APK_SIZE = 100L * 1024L * 1024L;
    private static final int CONNECT_TIMEOUT = 15000;
    private static final int READ_TIMEOUT = 30000;
    private static final ExecutorService EXECUTOR =
            Executors.newSingleThreadExecutor();

    private ApkUpdateManager() {}

    public interface DownloadCallback {
        void onSuccess(File apkFile);
        void onError(String message);
    }

    public static int getInstalledVersionCode(Context context) {
        try {
            PackageInfo info = context.getPackageManager()
                    .getPackageInfo(PACKAGE_NAME, 0);

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                return (int) info.getLongVersionCode();
            }

            return info.versionCode;
        } catch (Exception e) {
            return -1;
        }
    }

    public static String getInstalledVersionName(Context context) {
        try {
            PackageInfo info = context.getPackageManager()
                    .getPackageInfo(PACKAGE_NAME, 0);
            return info.versionName == null ? "" : info.versionName;
        } catch (Exception e) {
            return "";
        }
    }

    private static boolean isTrustedUrl(String address) {
        try {
            URL url = new URL(address);

            if (!"https".equalsIgnoreCase(url.getProtocol())) {
                return false;
            }

            String host = url.getHost().toLowerCase(Locale.ROOT);

            return host.equals("skillsum.in")
                    || host.endsWith(".skillsum.in")
                    || host.equals("github.com")
                    || host.equals("release-assets.githubusercontent.com");

        } catch (Exception e) {
            return false;
        }
    }

    private static HttpURLConnection openConnection(String address)
            throws Exception {

        String currentAddress = address;

        for (int redirects = 0; redirects <= 5; redirects++) {

            if (!isTrustedUrl(currentAddress)) {
                throw new SecurityException("Untrusted or insecure download URL.");
            }

            URL url = new URL(currentAddress);
            HttpURLConnection connection =
                    (HttpURLConnection) url.openConnection();

            connection.setInstanceFollowRedirects(false);
            connection.setConnectTimeout(CONNECT_TIMEOUT);
            connection.setReadTimeout(READ_TIMEOUT);
            connection.setRequestMethod("GET");
            connection.setRequestProperty("Accept", "application/vnd.android.package-archive");

            int status = connection.getResponseCode();

            if (status == HttpURLConnection.HTTP_OK) {
                return connection;
            }

            if (status == 301 || status == 302 || status == 303
                    || status == 307 || status == 308) {

                String location = connection.getHeaderField("Location");
                connection.disconnect();

                if (location == null || location.trim().isEmpty()) {
                    throw new Exception("Invalid download redirect.");
                }

                currentAddress = new URL(url, location).toString();
                continue;
            }

            connection.disconnect();
            throw new Exception("Download server returned HTTP " + status);
        }

        throw new Exception("Too many download redirects.");
    }

    public static void downloadAndVerify(
            Context context,
            String downloadUrl,
            String expectedSha256,
            int expectedVersionCode,
            DownloadCallback callback) {

        EXECUTOR.execute(() -> {
            File outputFile = null;

            try {
                if (expectedSha256 == null
                        || !expectedSha256.matches("(?i)[a-f0-9]{64}")) {
                    throw new SecurityException("Invalid SHA-256 metadata.");
                }

                int installedVersion = getInstalledVersionCode(context);

                if (installedVersion < 0
                        || expectedVersionCode <= installedVersion) {
                    throw new SecurityException("Invalid update version.");
                }

                HttpURLConnection connection =
                        openConnection(downloadUrl);

                try {
                    long declaredSize = connection.getContentLength();

                    if (declaredSize > MAX_APK_SIZE) {
                        throw new SecurityException("APK exceeds 100 MB limit.");
                    }

                    File updateDirectory =
                            new File(context.getCacheDir(), "updates");

                    if (!updateDirectory.exists()
                            && !updateDirectory.mkdirs()) {
                        throw new Exception("Cannot create update directory.");
                    }

                    outputFile = new File(
                            updateDirectory, "skillsum-update.apk");

                    long totalBytes = 0;

                    try (InputStream input = connection.getInputStream();
                         FileOutputStream output =
                                 new FileOutputStream(outputFile, false)) {

                        byte[] buffer = new byte[8192];
                        int count;

                        while ((count = input.read(buffer)) != -1) {
                            totalBytes += count;

                            if (totalBytes > MAX_APK_SIZE) {
                                throw new SecurityException(
                                        "APK exceeds 100 MB limit.");
                            }

                            output.write(buffer, 0, count);
                        }

                        output.flush();
                    }
                } finally {
                    connection.disconnect();
                }

                if (outputFile == null || !outputFile.isFile()
                        || outputFile.length() == 0) {
                    throw new Exception("Downloaded APK is empty.");
                }

                String actualHash = calculateSha256(outputFile);

                if (!actualHash.equalsIgnoreCase(expectedSha256)) {
                    throw new SecurityException("APK SHA-256 verification failed.");
                }

                verifyApk(context, outputFile, expectedVersionCode);

                File verifiedFile = outputFile;

                new android.os.Handler(context.getMainLooper()).post(
                        () -> callback.onSuccess(verifiedFile));

            } catch (Exception e) {

                if (outputFile != null && outputFile.exists()) {
                    // Delete only the incomplete or unverified update file.
                    outputFile.delete();
                }

                String message = e.getMessage() == null
                        ? "Unknown update error." : e.getMessage();

                new android.os.Handler(context.getMainLooper()).post(
                        () -> callback.onError(message));
            }
        });
    }

    private static String calculateSha256(File file) throws Exception {
        MessageDigest digest = MessageDigest.getInstance("SHA-256");

        try (InputStream input =
                     new java.io.FileInputStream(file)) {

            byte[] buffer = new byte[8192];
            int count;

            while ((count = input.read(buffer)) != -1) {
                digest.update(buffer, 0, count);
            }
        }

        StringBuilder result = new StringBuilder();

        for (byte value : digest.digest()) {
            result.append(String.format(Locale.ROOT, "%02x", value & 0xff));
        }

        return result.toString();
    }

    private static PackageInfo getArchiveInfo(Context context, File apk)
            throws Exception {

        PackageManager manager = context.getPackageManager();

        PackageInfo info;

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            info = manager.getPackageArchiveInfo(
                    apk.getAbsolutePath(),
                    PackageManager.PackageInfoFlags.of(
                            PackageManager.GET_SIGNING_CERTIFICATES));
        } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            info = manager.getPackageArchiveInfo(
                    apk.getAbsolutePath(),
                    PackageManager.GET_SIGNING_CERTIFICATES);
        } else {
            info = manager.getPackageArchiveInfo(
                    apk.getAbsolutePath(),
                    PackageManager.GET_SIGNATURES);
        }

        if (info == null) {
            throw new SecurityException("APK package information unavailable.");
        }

        return info;
    }

    private static String getCertificateFingerprint(
            android.content.pm.Signature signature) throws Exception {

        CertificateFactory factory =
                CertificateFactory.getInstance("X.509");

        Certificate certificate = factory.generateCertificate(
                new java.io.ByteArrayInputStream(signature.toByteArray()));

        if (!(certificate instanceof X509Certificate)) {
            throw new SecurityException("Invalid APK signing certificate.");
        }

        byte[] digest = MessageDigest.getInstance("SHA-256")
                .digest(certificate.getEncoded());

        StringBuilder result = new StringBuilder();

        for (byte value : digest) {
            result.append(String.format(Locale.ROOT, "%02x", value & 0xff));
        }

        return result.toString();
    }

    private static void verifyApk(
            Context context,
            File apk,
            int expectedVersionCode) throws Exception {

        PackageInfo archive = getArchiveInfo(context, apk);

        if (!PACKAGE_NAME.equals(archive.packageName)) {
            throw new SecurityException("APK package name does not match.");
        }

        long archiveVersion;

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            archiveVersion = archive.getLongVersionCode();
        } else {
            archiveVersion = archive.versionCode;
        }

        if (archiveVersion != expectedVersionCode
                || archiveVersion <= getInstalledVersionCode(context)) {
            throw new SecurityException("APK version code mismatch.");
        }

        PackageInfo installed;

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            installed = context.getPackageManager().getPackageInfo(
                    PACKAGE_NAME,
                    PackageManager.PackageInfoFlags.of(
                            PackageManager.GET_SIGNING_CERTIFICATES));
        } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            installed = context.getPackageManager().getPackageInfo(
                    PACKAGE_NAME,
                    PackageManager.GET_SIGNING_CERTIFICATES);
        } else {
            installed = context.getPackageManager().getPackageInfo(
                    PACKAGE_NAME,
                    PackageManager.GET_SIGNATURES);
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {

            if (archive.signingInfo == null
                    || installed.signingInfo == null) {
                throw new SecurityException("APK signing information unavailable.");
            }

            android.content.pm.Signature[] archiveSigners =
                    archive.signingInfo.getApkContentsSigners();

            android.content.pm.Signature[] installedSigners =
                    installed.signingInfo.getApkContentsSigners();

            if (archiveSigners == null || installedSigners == null
                    || archiveSigners.length != installedSigners.length) {
                throw new SecurityException("APK signer mismatch.");
            }

            java.util.Set<String> archiveFingerprints =
                    new java.util.HashSet<>();

            java.util.Set<String> installedFingerprints =
                    new java.util.HashSet<>();

            for (android.content.pm.Signature signature : archiveSigners) {
                archiveFingerprints.add(getCertificateFingerprint(signature));
            }

            for (android.content.pm.Signature signature : installedSigners) {
                installedFingerprints.add(getCertificateFingerprint(signature));
            }

            if (!archiveFingerprints.equals(installedFingerprints)) {
                throw new SecurityException("APK signing certificate mismatch.");
            }

        } else {
            android.content.pm.Signature[] archiveSignatures =
                    archive.signatures;

            android.content.pm.Signature[] installedSignatures =
                    installed.signatures;

            if (archiveSignatures == null || installedSignatures == null
                    || archiveSignatures.length != installedSignatures.length) {
                throw new SecurityException("APK signature mismatch.");
            }

            java.util.Set<String> archiveFingerprints =
                    new java.util.HashSet<>();

            java.util.Set<String> installedFingerprints =
                    new java.util.HashSet<>();

            for (android.content.pm.Signature signature : archiveSignatures) {
                archiveFingerprints.add(getCertificateFingerprint(signature));
            }

            for (android.content.pm.Signature signature : installedSignatures) {
                installedFingerprints.add(getCertificateFingerprint(signature));
            }

            if (!archiveFingerprints.equals(installedFingerprints)) {
                throw new SecurityException("APK signing certificate mismatch.");
            }
        }
    }

    public static boolean canInstallPackages(Context context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
            return true;
        }

        return context.getPackageManager().canRequestPackageInstalls();
    }

    public static void openInstallPermissionSettings(Context context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            Intent intent = new Intent(
                    Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                    Uri.parse("package:" + context.getPackageName()));

            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            context.startActivity(intent);
        }
    }

    public static void installVerifiedApk(
            Context context,
            File apk,
            String expectedSha256) throws Exception {

        if (apk == null || !apk.isFile()) {
            throw new SecurityException("Verified APK file not found.");
        }

        if (expectedSha256 == null
                || !expectedSha256.matches("(?i)[a-f0-9]{64}")) {
            throw new SecurityException("Invalid SHA-256 metadata.");
        }

        if (!calculateSha256(apk).equalsIgnoreCase(expectedSha256)) {
            throw new SecurityException("APK integrity check failed again.");
        }

        PackageInfo archive = getArchiveInfo(context, apk);

        long archiveVersion = Build.VERSION.SDK_INT >= Build.VERSION_CODES.P
                ? archive.getLongVersionCode()
                : archive.versionCode;

        verifyApk(context, apk, (int) archiveVersion);

        if (!canInstallPackages(context)) {
            openInstallPermissionSettings(context);
            return;
        }

        Uri apkUri = FileProvider.getUriForFile(
                context,
                context.getPackageName() + FILE_PROVIDER_SUFFIX,
                apk);

        Intent installIntent = new Intent(Intent.ACTION_INSTALL_PACKAGE);
        installIntent.setData(apkUri);
        installIntent.setFlags(
                Intent.FLAG_GRANT_READ_URI_PERMISSION
                        | Intent.FLAG_ACTIVITY_NEW_TASK);

        context.startActivity(installIntent);
    }
}
