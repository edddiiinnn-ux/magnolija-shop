package ba.magnolija.mobile

import android.Manifest
import android.app.*
import android.content.*
import android.content.pm.PackageManager
import android.media.AudioAttributes
import android.net.Uri
import android.os.Build
import androidx.work.*
import com.google.firebase.FirebaseApp
import com.google.firebase.messaging.FirebaseMessaging
import com.google.firebase.messaging.FirebaseMessagingService
import com.google.firebase.messaging.RemoteMessage
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.security.SecureRandom
import java.util.concurrent.TimeUnit

object AdminAlerts {
    private const val base = "https://cvjecaramagnolija.com"
    private const val periodic = "magnolija-admin-alerts"
    private fun prefs(c: Context) = c.getSharedPreferences("admin_alerts_v2", Context.MODE_PRIVATE)
    private fun manager(c: Context) = c.getSystemService(NotificationManager::class.java)
    private fun key(c: Context): String {
        val p = prefs(c)
        return p.getString("key", null) ?: ByteArray(32).let { bytes ->
            SecureRandom().nextBytes(bytes)
            bytes.joinToString("") { "%02x".format(it.toInt() and 255) }.also { p.edit().putString("key", it).commit() }
        }
    }
    private fun channel(kind: String) = "magnolija_${kind}_v4"
    private fun sound(c: Context, kind: String) = Uri.parse("android.resource://${c.packageName}/raw/" + if (kind == "order") "order_alert" else "chat_alert")
    private fun vibration(kind: String) = if (kind == "order") longArrayOf(0, 350, 160, 350, 160, 500) else longArrayOf(0, 180, 100, 180)
    fun channels(c: Context) {
        if (Build.VERSION.SDK_INT >= 26) for (kind in listOf("order", "chat")) {
            val item = NotificationChannel(channel(kind), if (kind == "order") "Nove narudžbe" else "Poruke kupaca", NotificationManager.IMPORTANCE_HIGH)
            item.description = if (kind == "order") "Nove narudžbe web trgovine" else "Nove poruke web podrške"
            item.enableVibration(true)
            item.lockscreenVisibility = Notification.VISIBILITY_PRIVATE
            item.vibrationPattern = vibration(kind)
            item.setSound(sound(c, kind), AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build())
            manager(c).createNotificationChannel(item)
        }
    }
    private fun request(path: String, credential: String, method: String = "GET", body: JSONObject? = null): Pair<Int, JSONObject> {
        val con = URL(base + path).openConnection() as HttpURLConnection
        try {
            con.requestMethod = method
            con.instanceFollowRedirects = false
            con.connectTimeout = 8000
            con.readTimeout = 8000
            con.setRequestProperty("Authorization", "Bearer $credential")
            if (body != null) {
                con.doOutput = true
                con.setRequestProperty("Content-Type", "application/json")
                con.outputStream.use { it.write(body.toString().toByteArray(Charsets.UTF_8)) }
            }
            val status = con.responseCode
            val stream = if (status in 200..299) con.inputStream else con.errorStream
            val text = stream?.bufferedReader()?.use { it.readText() }.orEmpty()
            return status to (try { JSONObject(text) } catch (_: Exception) { JSONObject() })
        } finally { con.disconnect() }
    }
    @Synchronized fun register(c: Context, token: String, fcm: String): Boolean {
        if (!BuildConfig.IS_ADMIN || token.isBlank()) return false
        val p = prefs(c)
        val (status, data) = request("/api/admin/mobile-device", token, "POST", JSONObject().put("key", key(c)).put("fcm", fcm))
        if (status != 200) return false
        val edit = p.edit().putBoolean("active", true).putBoolean("push", fcm.isNotEmpty() && data.optBoolean("pushConfigured"))
        if (!p.contains("cursor") || data.optBoolean("newDevice")) edit.putLong("cursor", data.optLong("cursor"))
        edit.commit()
        val work = PeriodicWorkRequestBuilder<AdminAlertWorker>(15, TimeUnit.MINUTES)
            .setConstraints(Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build()).build()
        WorkManager.getInstance(c).enqueueUniquePeriodicWork(periodic, ExistingPeriodicWorkPolicy.KEEP, work)
        return true
    }
    fun status(c: Context): String {
        val p = prefs(c)
        return when {
            Build.VERSION.SDK_INT >= 24 && !manager(c).areNotificationsEnabled() -> "Obavijesti nisu dozvoljene"
            Build.VERSION.SDK_INT >= 26 && manager(c).getNotificationChannel(channel("order"))?.importance == NotificationManager.IMPORTANCE_NONE -> "Kanal narudžbi je isključen"
            !p.getBoolean("active", false) -> "Prijavite se za obavijesti"
            p.getBoolean("push", false) -> "Push povezan"
            else -> "Pozadinska provjera • push nije aktiviran"
        }
    }
    @Synchronized fun logout(c: Context) {
        val p = prefs(c)
        val old = p.getString("key", null)
        p.edit().clear().commit()
        manager(c).cancelAll()
        WorkManager.getInstance(c).cancelUniqueWork(periodic)
        if (old != null) try { request("/api/mobile-admin/events", old, "DELETE") } catch (_: Exception) {}
    }
    @Synchronized fun poll(c: Context): Boolean {
        val p = prefs(c)
        if (!BuildConfig.IS_ADMIN || !p.getBoolean("active", false)) return true
        val device = p.getString("key", null) ?: return true
        val (status, data) = request("/api/mobile-admin/events?after=" + p.getLong("cursor", 0), device)
        if (status == 401) { p.edit().putBoolean("active", false).putBoolean("push", false).commit(); return true }
        if (status != 200) return false
        val events = data.optJSONArray("events") ?: return false
        for (i in 0 until events.length()) {
            val event = events.getJSONObject(i)
            val seq = event.getLong("seq")
            val kind = event.getString("kind")
            if (kind == "order" || kind == "chat") notify(c, kind, seq)
            p.edit().putLong("cursor", seq).commit()
        }
        return true
    }
    private fun notify(c: Context, kind: String, seq: Long) {
        if (Build.VERSION.SDK_INT >= 24 && !manager(c).areNotificationsEnabled()) return
        if (Build.VERSION.SDK_INT >= 33 && c.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) return
        channels(c)
        val p = prefs(c)
        val seen = p.getStringSet("seen", emptySet())!!.toMutableSet()
        val eventKey = "$kind:$seq"
        if (eventKey in seen) return
        seen.add(eventKey)
        if (seen.size > 300) seen.minByOrNull { it.substringAfter(":").toLongOrNull() ?: 0L }?.let { seen.remove(it) }
        p.edit().putStringSet("seen", seen).commit()
        val order = kind != "chat"
        val destination = if (order) "orders" else "chat"
        val intent = Intent(c, MainActivity::class.java).putExtra("admin_tab", destination)
            .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP)
        val pending = PendingIntent.getActivity(c, (seq % Int.MAX_VALUE).toInt(), intent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        val builder = if (Build.VERSION.SDK_INT >= 26) Notification.Builder(c, channel(if (order) "order" else "chat")) else Notification.Builder(c)
        builder.setSmallIcon(R.drawable.ic_notification_magnolia)
            .setContentTitle(if (kind == "test") "Test obavijesti" else if (order) "Nova narudžba" else "Nova poruka kupca")
            .setContentText(if (kind == "test") "Firebase push radi na ovom uređaju." else if (order) "Otvori narudžbe u Magnolija Admin." else "Otvori razgovore u Magnolija Admin.")
            .setContentIntent(pending).setAutoCancel(true).setPriority(Notification.PRIORITY_HIGH)
            .setVisibility(Notification.VISIBILITY_PRIVATE).setCategory(if (order) Notification.CATEGORY_EVENT else Notification.CATEGORY_MESSAGE)
        if (Build.VERSION.SDK_INT < 26) builder.setSound(sound(c, if (order) "order" else "chat")).setVibrate(vibration(if (order) "order" else "chat"))
        manager(c).notify((seq % Int.MAX_VALUE).toInt(), builder.build())
    }
    @Synchronized fun receive(c: Context, kind: String, seq: Long) {
        if (!BuildConfig.IS_ADMIN || !prefs(c).getBoolean("active", false)) return
        if (kind in listOf("order", "chat", "test") && seq > 0) {
            if (kind == "test" || seq > prefs(c).getLong("cursor", 0)) notify(c, kind, seq)
        }
    }
    fun test(c: Context): String {
        val key = prefs(c).getString("key", null) ?: return "Prvo se prijavite."
        val (status, data) = request("/api/mobile-admin/events", key, "POST", JSONObject().put("action", "test"))
        return if (status == 200) "Test poslan. Provjerite zvuk i zaključani ekran." else data.optString("error", "Slanje testa nije uspjelo.")
    }
    @Synchronized fun refresh(c: Context, fcm: String) {
        val p = prefs(c)
        val key = p.getString("key", null) ?: return
        if (!p.getBoolean("active", false)) return
        val (status, data) = request("/api/mobile-admin/events", key, "POST", JSONObject().put("action", "refresh").put("fcm", fcm))
        if (status == 200) p.edit().putBoolean("push", fcm.isNotEmpty() && data.optBoolean("pushConfigured")).apply()
    }
    fun token(c: Context, callback: (String) -> Unit) {
        if (FirebaseApp.getApps(c).isEmpty()) { callback(""); return }
        try { FirebaseMessaging.getInstance().token.addOnCompleteListener { callback(if (it.isSuccessful) it.result.orEmpty() else "") } }
        catch (_: Exception) { callback("") }
    }
}
class AdminAlertWorker(c: Context, p: WorkerParameters): Worker(c,p) {
    override fun doWork(): Result = try { if (AdminAlerts.poll(applicationContext)) Result.success() else Result.retry() } catch (_: Exception) { Result.retry() }
}
class AdminPushService: FirebaseMessagingService() {
    override fun onNewToken(token: String) {
        try { AdminAlerts.refresh(applicationContext, token) } catch (_: Exception) {}
    }
    override fun onMessageReceived(message: RemoteMessage) {
        if (message.data["type"] == "admin_event") {
            val kind = message.data["kind"].orEmpty()
            val seq = message.data["seq"]?.toLongOrNull() ?: 0L
            if (seq > 0 && kind in listOf("order", "chat", "test")) {
                AdminAlerts.receive(applicationContext, kind, seq)
                return
            }
            // Compatibility with older server wake-up messages.
            try { if (!AdminAlerts.poll(applicationContext)) WorkManager.getInstance(applicationContext).enqueue(OneTimeWorkRequestBuilder<AdminAlertWorker>().build()) } catch (_: Exception) {
                WorkManager.getInstance(applicationContext).enqueue(OneTimeWorkRequestBuilder<AdminAlertWorker>().build())
            }
        }
    }
}
