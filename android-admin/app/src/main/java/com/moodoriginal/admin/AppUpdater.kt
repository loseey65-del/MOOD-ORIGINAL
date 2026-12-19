package com.moodoriginal.admin

import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.TextView
import android.widget.Toast
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.FileProvider
import java.io.File
import java.io.FileOutputStream
import java.net.HttpURLConnection
import java.net.URL
import kotlin.concurrent.thread

class AppUpdater(private val activity: AppCompatActivity) {

    var pendingApkFile: File? = null

    fun resumePendingInstallIfPermitted() {
        val file = pendingApkFile
        if (file != null && file.exists()) {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O || activity.packageManager.canRequestPackageInstalls()) {
                pendingApkFile = null
                launchPackageInstaller(file)
            }
        }
    }

    fun checkForUpdates(manualCheck: Boolean = false) {
        thread {
            try {
                val json = AdminApi.fetchReleaseInfo() ?: return@thread
                val hasUpdate = json.optBoolean("hasUpdate", false)
                val version = json.optString("version", "")
                val apkUrl = json.optString("apkUrl", "")
                val notes = json.optString("releaseNotes", "")

                activity.runOnUiThread {
                    if (hasUpdate && apkUrl.isNotEmpty()) {
                        AlertDialog.Builder(activity)
                            .setTitle("تحديث جديد لتطبيق الإدارة (v$version)")
                            .setMessage(
                                if (notes.isNotEmpty()) notes
                                else "يتوفر إصدار جديد من MOOD Admin بمزايا وتحسينات."
                            )
                            .setPositiveButton("تحميل وتثبيت الآن") { _, _ ->
                                startInAppDownload(apkUrl)
                            }
                            .setNegativeButton("لاحقاً", null)
                            .show()
                    } else if (manualCheck) {
                        Toast.makeText(
                            activity,
                            "لديك أحدث إصدار من MOOD Admin (v${BuildConfig.VERSION_NAME})",
                            Toast.LENGTH_SHORT
                        ).show()
                    }
                }
            } catch (_: Exception) {
                if (manualCheck) {
                    activity.runOnUiThread {
                        Toast.makeText(activity, "تعذر فحص التحديثات الآن", Toast.LENGTH_SHORT).show()
                    }
                }
            }
        }
    }

    fun startInAppDownload(apkUrl: String) {
        val container = LinearLayout(activity).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(56, 40, 56, 24)
        }
        val statusText = TextView(activity).apply {
            text = "جاري تحميل التحديث من السيرفر..."
            textSize = 14f
        }
        val progressBar = ProgressBar(activity, null, android.R.attr.progressBarStyleHorizontal).apply {
            isIndeterminate = true
            setPadding(0, 24, 0, 0)
        }
        container.addView(statusText)
        container.addView(progressBar)

        val dialog = AlertDialog.Builder(activity)
            .setTitle("تحديث MOOD Admin")
            .setView(container)
            .setCancelable(false)
            .create()
        dialog.show()

        thread {
            try {
                var targetUrl = apkUrl
                var conn: HttpURLConnection
                var redirects = 0
                while (true) {
                    conn = URL(targetUrl).openConnection() as HttpURLConnection
                    conn.instanceFollowRedirects = false
                    conn.connectTimeout = 15000
                    conn.readTimeout = 30000
                    val code = conn.responseCode
                    if (code in 300..399) {
                        val loc = conn.getHeaderField("Location") ?: break
                        targetUrl = URL(URL(targetUrl), loc).toString()
                        conn.disconnect()
                        redirects++
                        if (redirects > 6) break
                    } else {
                        break
                    }
                }

                val totalBytes = conn.contentLengthLong
                val updatesDir = File(activity.cacheDir, "updates").apply { mkdirs() }
                val outFile = File(updatesDir, "MOOD-Admin-update.apk")

                conn.inputStream.use { input ->
                    FileOutputStream(outFile).use { output ->
                        val buffer = ByteArray(16 * 1024)
                        var downloaded = 0L
                        var read: Int
                        while (input.read(buffer).also { read = it } != -1) {
                            output.write(buffer, 0, read)
                            downloaded += read
                            if (totalBytes > 0) {
                                val pct = ((downloaded * 100) / totalBytes).toInt()
                                activity.runOnUiThread {
                                    progressBar.isIndeterminate = false
                                    progressBar.max = 100
                                    progressBar.progress = pct
                                    statusText.text = "جاري التحميل... $pct%"
                                }
                            }
                        }
                    }
                }
                conn.disconnect()

                activity.runOnUiThread {
                    dialog.dismiss()
                    installApk(outFile)
                }
            } catch (_: Exception) {
                activity.runOnUiThread {
                    dialog.dismiss()
                    Toast.makeText(activity, "تعذر التحميل المباشر، جاري الفتح في المتصفح...", Toast.LENGTH_SHORT).show()
                    activity.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(apkUrl)))
                }
            }
        }
    }

    private fun installApk(apkFile: File) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && !activity.packageManager.canRequestPackageInstalls()) {
            pendingApkFile = apkFile
            AlertDialog.Builder(activity)
                .setTitle("السماح بتثبيت التحديث")
                .setMessage("يرجى تفعيل السماح بتثبيت التطبيقات من هذا المصدر لإتمام التحديث تلقائياً.")
                .setPositiveButton("فتح الإعدادات") { _, _ ->
                    val intent = Intent(
                        Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                        Uri.parse("package:${activity.packageName}")
                    )
                    activity.startActivity(intent)
                }
                .setNegativeButton("إلغاء", null)
                .show()
            return
        }
        launchPackageInstaller(apkFile)
    }

    private fun launchPackageInstaller(apkFile: File) {
        val apkUri = FileProvider.getUriForFile(activity, "${activity.packageName}.fileprovider", apkFile)
        val intent = Intent(Intent.ACTION_VIEW).apply {
            setDataAndType(apkUri, "application/vnd.android.package-archive")
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        activity.startActivity(intent)
    }
}
