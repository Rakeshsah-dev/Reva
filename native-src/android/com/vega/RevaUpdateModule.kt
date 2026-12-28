package com.vega

import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.provider.Settings
import android.os.SystemClock
import androidx.core.content.FileProvider
import com.facebook.react.ReactPackage
import com.facebook.react.bridge.*
import com.facebook.react.modules.core.DeviceEventManagerModule
import com.facebook.react.uimanager.ViewManager
import okhttp3.Call
import okhttp3.HttpUrl.Companion.toHttpUrl
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.Response
import java.io.File
import java.io.FileOutputStream
import java.security.MessageDigest
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicBoolean

/** Only app-private APKs that pass the release/signature checks can reach Android's installer. */
class RevaUpdateFileProvider : FileProvider()

class RevaUpdateModule(private val context: ReactApplicationContext) :
    ReactContextBaseJavaModule(context) {
    companion object {
        private const val PACKAGE = "com.rakesh.reva"
        private const val SIGNER = "f09e4336f2e45c191ff3aaeba5d6de7c7d604458daa5599c3590547b22bff283"
        private const val REPO = "https://github.com/Rakeshsah-dev/Reva/releases/download/"
        private const val MAX_BYTES = 256L * 1024L * 1024L
        private val VERSION = Regex("[0-9]{1,6}\\.[0-9]{1,6}\\.[0-9]{1,6}")
        private val SHA256 = Regex("[a-f0-9]{64}")
        private val REDIRECT_HOSTS = setOf("release-assets.githubusercontent.com", "objects.githubusercontent.com")
    }

    private val executor = Executors.newSingleThreadExecutor()
    private val busy = AtomicBoolean(false)
    private val cancelled = AtomicBoolean(false)
    @Volatile private var call: Call? = null
    private val client = OkHttpClient.Builder()
        .followRedirects(false).followSslRedirects(false)
        .connectTimeout(20, TimeUnit.SECONDS)
        .readTimeout(30, TimeUnit.SECONDS)
        .callTimeout(15, TimeUnit.MINUTES)
        .build()
    private data class Prepared(val file: File, val version: String, val digest: String, val bytes: Long)
    @Volatile private var prepared: Prepared? = null

    override fun getName() = "RevaUpdate"
    @ReactMethod fun addListener(eventName: String) {}
    @ReactMethod fun removeListeners(count: Double) {}

    private fun hex(bytes: ByteArray): String = bytes.joinToString("") { "%02x".format(it.toInt() and 0xff) }
    private fun sha256(file: File): String {
        val digest = MessageDigest.getInstance("SHA-256")
        file.inputStream().buffered().use { input ->
            val buffer = ByteArray(64 * 1024)
            while (true) {
                val n = input.read(buffer)
                if (n == -1) break
                digest.update(buffer, 0, n)
            }
        }
        return hex(digest.digest())
    }

    @Suppress("DEPRECATION")
    private fun verify(p: Prepared) {
        require(context.packageName == PACKAGE) { "Updater is only available in standalone Reva." }
        require(p.file.isFile && p.file.length() == p.bytes && sha256(p.file) == p.digest) {
            "The downloaded update did not match its published checksum."
        }
        val pm = context.packageManager
        val installed = pm.getPackageInfo(context.packageName, PackageManager.GET_SIGNING_CERTIFICATES)
        val archive = pm.getPackageArchiveInfo(p.file.absolutePath, PackageManager.GET_SIGNING_CERTIFICATES)
            ?: error("The downloaded file is not a valid APK.")
        require(archive.packageName == PACKAGE) { "The downloaded app is not Reva." }
        require(archive.versionName == p.version && archive.longVersionCode > installed.longVersionCode) {
            "The update is not a newer Reva release."
        }
        val oldSigners = installed.signingInfo?.apkContentsSigners?.map {
            hex(MessageDigest.getInstance("SHA-256").digest(it.toByteArray()))
        }?.toSet()
        val newSigners = archive.signingInfo?.apkContentsSigners?.map {
            hex(MessageDigest.getInstance("SHA-256").digest(it.toByteArray()))
        }?.toSet()
        require(oldSigners == setOf(SIGNER) && newSigners == oldSigners) {
            "The APK does not carry Reva's trusted release signing certificate."
        }
    }

    @ReactMethod fun supportedAbis(promise: Promise) {
        val result = Arguments.createArray()
        Build.SUPPORTED_ABIS.forEach { result.pushString(it) }
        promise.resolve(result)
    }

    private fun validAsset(url: String, version: String): Boolean {
        if (!VERSION.matches(version)) return false
        val prefix = REPO + "v" + version + "/Reva-Copper-Cinema-" + version
        return url == "$prefix-universal.apk" ||
            (Build.SUPPORTED_ABIS.contains("arm64-v8a") && url == "$prefix-arm64.apk")
    }

    private fun responseForAsset(url: String): Response {
        var current = url.toHttpUrl()
        repeat(5) {
            check(!cancelled.get()) { "Download cancelled" }
            val request = Request.Builder().url(current)
                .header("Accept", "application/octet-stream")
                .header("User-Agent", "Reva-Android-Updater")
                .build()
            val active = client.newCall(request)
            call = active
            if (cancelled.get()) active.cancel()
            val response = active.execute()
            if (!response.isRedirect) return response
            val next = response.use { r -> r.header("Location")?.let { current.resolve(it) } }
                ?: error("Invalid release redirect.")
            require(next.isHttps && next.port == 443 && next.username.isEmpty() && next.password.isEmpty() &&
                next.host in REDIRECT_HOSTS) { "GitHub redirected the download to an untrusted source." }
            current = next
        }
        error("Too many download redirects.")
    }

    private fun progress(bytes: Long, total: Long) {
        try {
            val event = Arguments.createMap()
            event.putDouble("received", bytes.toDouble())
            event.putDouble("total", total.toDouble())
            context.getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
                .emit("RevaUpdateProgress", event)
        } catch (_: Exception) {}
    }

    @ReactMethod fun download(url: String, version: String, digest: String, expectedBytes: Double, promise: Promise) {
        if (!busy.compareAndSet(false, true)) {
            promise.reject("REVA_UPDATE_BUSY", "An update operation is already running.")
            return
        }
        cancelled.set(false)
        executor.execute {
            var part: File? = null
            var result: File? = null
            try {
                require(validAsset(url, version) && SHA256.matches(digest) && expectedBytes.isFinite() &&
                    expectedBytes == expectedBytes.toLong().toDouble() && expectedBytes in 1.0..MAX_BYTES.toDouble()) {
                    "Invalid Reva release download."
                }
                require(context.packageName == PACKAGE)
                val size = expectedBytes.toLong()
                val dir = File(context.cacheDir, "reva-updates")
                check(dir.isDirectory || dir.mkdirs()) { "Unable to create the update cache." }
                // Remove only old files in this private updater directory.
                dir.listFiles()?.forEach { if (it.isFile && (it.name.endsWith(".part") ||
                    System.currentTimeMillis() - it.lastModified() > TimeUnit.DAYS.toMillis(7))) it.delete() }
                prepared = null
                val partial = File(dir, "$digest.part")
                part = partial
                val finalFile = File(dir, "$digest.apk")
                result = finalFile
                require(dir.usableSpace >= size + 8L * 1024L * 1024L) { "Not enough free space for the update." }
                val calculated = MessageDigest.getInstance("SHA-256")
                var count = 0L
                var lastProgress = 0L
                responseForAsset(url).use { response ->
                    check(response.isSuccessful) { "GitHub download failed (HTTP ${response.code})." }
                    val body = response.body ?: error("GitHub returned an empty download.")
                    require(body.contentLength() < 0 || body.contentLength() == size) { "Unexpected APK size." }
                    FileOutputStream(partial).use { output ->
                        body.byteStream().use { input ->
                            val buffer = ByteArray(64 * 1024)
                            while (true) {
                                check(!cancelled.get()) { "Download cancelled" }
                                val n = input.read(buffer)
                                if (n < 0) break
                                count += n
                                require(count <= size) { "Unexpected APK size." }
                                output.write(buffer, 0, n)
                                calculated.update(buffer, 0, n)
                                val now = SystemClock.elapsedRealtime()
                                if (now - lastProgress >= 150) {
                                    progress(count, size)
                                    lastProgress = now
                                }
                            }
                        }
                        output.fd.sync()
                    }
                }
                check(!cancelled.get()) { "Download cancelled" }
                require(count == size && hex(calculated.digest()) == digest) { "The APK checksum did not match GitHub." }
                // A completed, private APK is never replaced by an incomplete download.
                if (finalFile.exists()) check(finalFile.delete())
                check(partial.renameTo(finalFile)) { "Could not save the verified APK." }
                val verified = Prepared(finalFile, version, digest, size)
                verify(verified)
                check(!cancelled.get()) { "Download cancelled" }
                prepared = verified
                progress(size, size)
                promise.resolve(null)
            } catch (error: Exception) {
                part?.delete()
                result?.delete()
                prepared = null
                promise.reject(if (cancelled.get()) "REVA_UPDATE_CANCELLED" else "REVA_UPDATE_DOWNLOAD",
                    if (cancelled.get()) "Download cancelled" else error.message ?: "Update failed.")
            } finally {
                call = null
                busy.set(false)
            }
        }
    }

    @ReactMethod fun cancelDownload() {
        cancelled.set(true)
        call?.cancel()
    }

    @ReactMethod fun installPreparedUpdate(promise: Promise) {
        if (!busy.compareAndSet(false, true)) {
            promise.reject("REVA_UPDATE_BUSY", "An update operation is already running.")
            return
        }
        executor.execute {
            try {
                val p = prepared ?: error("Download the update again before installing.")
                verify(p)
                UiThreadUtil.runOnUiThread {
                    try {
                        val activity = context.currentActivity ?: error("Bring Reva to the foreground to install.")
                        if (!context.packageManager.canRequestPackageInstalls()) {
                            activity.startActivity(Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                                Uri.parse("package:${context.packageName}")))
                            promise.resolve("permissionRequired")
                        } else {
                            val uri = FileProvider.getUriForFile(context, "${context.packageName}.revaUpdater", p.file)
                            val intent = Intent(Intent.ACTION_VIEW).setDataAndType(uri, "application/vnd.android.package-archive")
                                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                            activity.startActivity(intent)
                            promise.resolve("installerOpened")
                        }
                    } catch (error: Exception) {
                        promise.reject("REVA_UPDATE_INSTALL", error.message ?: "Unable to open Android installer.")
                    } finally { busy.set(false) }
                }
            } catch (error: Exception) {
                busy.set(false)
                prepared?.file?.delete()
                prepared = null
                promise.reject("REVA_UPDATE_VERIFY", error.message ?: "Update verification failed.")
            }
        }
    }

    override fun invalidate() {
        cancelDownload()
        executor.shutdown()
        super.invalidate()
    }
}

class RevaUpdatePackage : ReactPackage {
    override fun createNativeModules(context: ReactApplicationContext): List<NativeModule> =
        listOf(RevaUpdateModule(context))
    override fun createViewManagers(context: ReactApplicationContext): List<ViewManager<*, *>> = emptyList()
}
