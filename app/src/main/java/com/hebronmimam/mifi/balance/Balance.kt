package com.hebronmimam.mifi.balance

import com.hebronmimam.mifi.MiFiApp
import com.hebronmimam.mifi.device.Box
import com.hebronmimam.mifi.device.Mifi
import com.hebronmimam.mifi.device.Router
import com.hebronmimam.mifi.service.Notifier
import org.json.JSONObject
import java.io.IOException
import java.util.Calendar

/**
 * Data balance: the network's reply to the balance code, counted down between replies with the
 * box's own byte count (the usage history). One record per device, kept in prefs as "bal:<dev>".
 *
 * Stored: said (bytes the network or the owner gave), at (when), ends (expiry), base (the box's bytes
 * already counted in the hour of [at], so only what came after is subtracted), reply (raw text),
 * manual, tried (last attempt), error, menu (a reply the app couldn't read).
 */
class Balance(private val app: MiFiApp) {

    private fun key(dev: String) = "bal:$dev"
    private fun load(dev: String): JSONObject = app.prefs.getString(key(dev))?.let { runCatching { JSONObject(it) }.getOrNull() } ?: JSONObject()
    private fun save(dev: String, o: JSONObject) = app.prefs.putString(key(dev), o.toString())

    var alert: Boolean
        get() = app.prefs.sp.getBoolean("balAlert", true)
        set(v) = app.prefs.sp.edit().putBoolean("balAlert", v).apply()

    /** The owner's code, or MTN's when the box is on MTN. */
    fun code(): String? {
        app.prefs.ui().optString("ussd").takeIf { it.isNotBlank() }?.let { return it }
        val provider = app.devices.last?.provider ?: ""
        return if (Regex("MTN", RegexOption.IGNORE_CASE).containsMatchIn(provider)) MTN else null
    }

    // ---- counting ----

    private fun hourOf(ms: Long) = ms / HOUR

    /** Box bytes recorded from the hour of [at] on. */
    private fun boxFrom(dev: String, at: Long): Long {
        val rows = app.usage.hours(dev, hourOf(at), Long.MAX_VALUE)
        var sum = 0L
        for (i in 0 until rows.length()) sum += rows.getJSONArray(i).getLong(1)
        return sum
    }

    /** Average a day over the last 7 days with any usage recorded, or null with under 2 such days. */
    private fun pace(dev: String, now: Long): Long? {
        val day0 = Calendar.getInstance().apply { timeInMillis = now; set(Calendar.HOUR_OF_DAY, 0); set(Calendar.MINUTE, 0); set(Calendar.SECOND, 0); set(Calendar.MILLISECOND, 0) }.timeInMillis
        val rows = app.usage.hours(dev, hourOf(day0 - 7 * DAY), hourOf(day0))
        val days = HashMap<Long, Long>()
        for (i in 0 until rows.length()) {
            val r = rows.getJSONArray(i)
            val d = (r.getLong(0) * HOUR - (day0 - 7 * DAY)) / DAY
            days[d] = (days[d] ?: 0) + r.getLong(1)
        }
        val used = days.values.filter { it > 0 }
        return if (used.size < 2) null else used.sum() / used.size
    }

    /** What the screens and the status bar show. */
    fun json(dev: String, now: Long = System.currentTimeMillis()): JSONObject {
        val o = load(dev)
        val out = JSONObject()
        val code = code()
        out.put("code", code ?: JSONObject.NULL).put("alert", alert).put("counting", app.prefs.recordUsage)
        listOf("at", "ends", "tried").forEach { k -> if (o.has(k)) out.put(k, o.getLong(k)) }
        listOf("reply", "error", "menu").forEach { k -> o.optString(k).takeIf { it.isNotEmpty() }?.let { out.put(k, it) } }
        out.put("manual", o.optBoolean("manual"))
        if (o.optBoolean("none")) out.put("none", true)
        if (o.optBoolean("off")) out.put("off", true)
        if (o.has("said")) {
            val said = o.getLong("said")
            val since = if (app.prefs.recordUsage) (boxFrom(dev, o.getLong("at")) - o.optLong("base")).coerceAtLeast(0) else 0
            out.put("said", said).put("since", since).put("left", (said - since).coerceAtLeast(0))
            // A bundle past its expiry is gone, whatever was left.
            if (o.has("ends") && o.getLong("ends") < now) out.put("expired", true)
        }
        pace(dev, now)?.let { out.put("pace", it) }
        return out
    }

    /** "~7.8 GB left", for the status bar; null when there's nothing worth showing. */
    fun short(dev: String): String? {
        val j = json(dev)
        if (j.optBoolean("off") || !j.has("left")) return null
        if (j.optBoolean("expired")) return "Data expired"
        val est = j.optLong("since") > 0 || j.optBoolean("manual")
        return (if (est) "~" else "") + size(j.getLong("left")) + " left"
    }

    // ---- checking ----

    /** Send the code and read the reply. Throws when the box or the network gives no reply. */
    fun check(dev: String): JSONObject {
        val code = code() ?: throw IllegalArgumentException("Add your network’s balance code first")
        val o = load(dev)
        val now = System.currentTimeMillis()
        o.put("tried", now)
        val text = try {
            app.devices.session { b -> ussd(b, code) }
        } catch (e: Exception) {
            o.put("error", e.message ?: "No reply"); save(dev, o)
            throw e
        }
        val r = BalanceText.read(text)
        if (r == null && BalanceText.none(text)) {
            // No bundle on this SIM: nothing to count down. Routers on unlimited plans answer this way too.
            o.put("none", true).put("at", now).put("reply", text).put("manual", false)
            listOf("said", "ends", "base", "menu", "error").forEach { o.remove(it) }
            save(dev, o); app.emit("balance", json(dev))
            return json(dev)
        }
        if (r == null) {
            o.put("menu", text).remove("error"); save(dev, o)
            return json(dev)
        }
        o.remove("none")
        o.put("said", r.bytes).put("at", now).put("base", boxFrom(dev, now)).put("reply", text).put("manual", false)
        r.ends?.let { o.put("ends", it) }
        o.remove("menu"); o.remove("error")
        save(dev, o)
        rearm(dev)
        app.emit("balance", json(dev))
        return json(dev)
    }

    /** The owner's own figure: data left now and the day it expires. */
    fun set(dev: String, left: Long, ends: Long?): JSONObject {
        require(left >= 0) { "Enter the data left" }
        val now = System.currentTimeMillis()
        val o = load(dev)
        o.remove("none")
        o.put("said", left).put("at", now).put("base", boxFrom(dev, now)).put("manual", true)
        if (ends != null) o.put("ends", ends) else o.remove("ends")
        o.remove("menu"); o.remove("error")
        save(dev, o)
        rearm(dev)
        app.emit("balance", json(dev))
        return json(dev)
    }

    /** An unlimited plan: no band and no checks for this device, until the owner saves a balance code. */
    fun off(dev: String, off: Boolean): JSONObject {
        save(dev, load(dev).put("off", off))
        return json(dev)
    }

    /** From the background check: a fresh reply about every 6 hours, an hour after a failed try. */
    fun maybeCheck(dev: String) {
        if (code() == null) return
        val o = load(dev)
        val now = System.currentTimeMillis()
        val tried = o.optLong("tried")
        if (o.optBoolean("off")) return
        val failed = o.has("error") || o.has("menu")
        // No bundle (an unlimited plan, or none bought yet): once a day is enough to notice a new one.
        val wait = if (o.optBoolean("none")) DAY else if (failed) HOUR else 6 * HOUR
        if (now - maxOf(tried, o.optLong("at")) < wait) return
        runCatching { check(dev) }
    }

    // ---- alerts ----

    private fun rearm(dev: String) {
        val o = load(dev)
        if (o.optLong("said") > LOW_REARM) { o.put("lowSent", false); save(dev, o); Notifier.cancelData(app) }
    }

    /** One "Data may be low" at 1 GB; one "expires tomorrow" a day before. */
    fun alerts(dev: String) {
        if (!alert) return
        val j = json(dev)
        if (j.optBoolean("off")) return
        if (!j.has("left") || j.optBoolean("expired")) return
        val o = load(dev)
        val left = j.getLong("left")
        val name = app.prefs.devices().optJSONObject(dev)?.optString("name")?.ifEmpty { null } ?: "MiFi"
        if (left < LOW && !o.optBoolean("lowSent")) {
            Notifier.data(app, "Data may be low", "About ${size(left)} left on $name. Check it in the app.")
            o.put("lowSent", true)
        }
        val ends = j.optLong("ends")
        if (ends > 0 && ends - System.currentTimeMillis() in 0..DAY && left > 50_000_000 && o.optLong("endsSent") != ends) {
            Notifier.data(app, "Data expires tomorrow", "${size(left)} left on $name, gone after ${java.text.DateFormat.getTimeInstance(java.text.DateFormat.SHORT).format(ends)} tomorrow.")
            o.put("endsSent", ends)
        }
        save(dev, o)
    }

    // ---- USSD on each box ----

    private fun ussd(b: Box, code: String): String = when (b) {
        is Mifi -> ussdMifi(b, code)
        is Router -> ussdRouter(b, code, answer = true)
        else -> throw IllegalArgumentException("This box can’t send codes")
    }

    private fun ussdMifi(m: Mifi, code: String): String {
        val r = m.set("USSD_PROCESS", mapOf("USSD_operator" to "ussd_send", "USSD_send_number" to code, "notCallback" to "true"))
        if (r.optString("result") != "success" && r.optString("result") != "0") throw IOException("The MiFi didn’t send the code")
        var text = waitMifi(m)
        // A menu with a balance option: answer it once, as the owner would.
        BalanceText.menuChoice(text.first)?.takeIf { text.second }?.let { n ->
            m.set("USSD_PROCESS", mapOf("USSD_operator" to "ussd_reply", "USSD_reply_number" to n, "notCallback" to "true"))
            text = waitMifi(m)
        }
        if (text.second) runCatching { m.set("USSD_PROCESS", mapOf("USSD_operator" to "ussd_cancel", "notCallback" to "true")) }
        return text.first
    }

    /** The reply, and whether the network is waiting for an answer. */
    private fun waitMifi(m: Mifi): Pair<String, Boolean> {
        repeat(25) { i ->
            Thread.sleep(1000)
            val v = m.get("ussd_write_flag", multi = false).optString("ussd_write_flag")
            if (v == "16") {
                val d = m.get("ussd_data_info", multi = false)
                val info = d.optJSONObject("ussd_data_info") ?: d
                val text = Mifi.ucs2Decode(info.optString("ussd_data")).ifEmpty { "The network answered with no text." }
                return text to (info.optString("ussd_action") == "1")
            }
            if (v.isNotEmpty() && v != "15" && v != "0" && i > 3) throw IOException("The network didn’t answer the code")
        }
        throw IOException("No reply after 25 seconds")
    }

    /**
     * The router's own USSD page has two ways, picked by its firmware: cmd 561 answers in one call;
     * cmd 350 sends (POST) and is then read back (GET). Replies are UCS-2 in hex. [answer] answers a
     * menu's balance option once, for the balance check; the USSD screen leaves menus to the owner.
     */
    private fun ussdRouter(r: Router, code: String, answer: Boolean): String {
        fun send(c: String, sub: String = "0") = JSONObject().put("cmd", 561).put("method", "POST").put("subcmd", sub).apply { if (sub == "0") put("ussd_code", c) }
        val a = r.call(send(code), 17000)
        if (a.optBoolean("success") && a.optString("ret") == "0" && a.optString("message").isNotEmpty()) {
            var text = routerText(a.optString("message"))
            var open = a.optString("ussd_st") == "1"
            BalanceText.menuChoice(text)?.takeIf { open && answer }?.let { n ->
                val b = r.call(send(n), 17000)
                text = routerText(b.optString("message")).ifEmpty { text }
                open = b.optString("ussd_st") == "1"
            }
            if (open && answer) runCatching { r.call(send("", "1"), 8000) }
            return text
        }
        fun set(c: String, sub: String = "0") = r.call(JSONObject().put("cmd", 350).put("method", "POST").put("subcmd", sub).apply { if (sub == "0") put("ussd_code", c) }, 17000)
        fun read(): Pair<String, Boolean> {
            repeat(10) {
                Thread.sleep(2000)
                val g = r.call(JSONObject().put("cmd", 350).put("method", "GET"), 8000)
                val m = g.optString("message")
                if (m == "507") throw IOException("No reply from the network")
                if (m.isNotEmpty() && m != "506" && m != "0") return routerText(m) to (g.optString("need_reply") == "1")
            }
            throw IOException("No reply after 20 seconds")
        }
        val s = set(code)
        if (s.optString("message") != "0") {
            throw IOException("The router didn’t send the code (${a.optString("ret").ifEmpty { a.optString("message").ifEmpty { "no answer" } }})")
        }
        var (text, open) = read()
        BalanceText.menuChoice(text)?.takeIf { open && answer }?.let { n ->
            if (set(n).optString("message") == "0") read().let { text = it.first; open = it.second }
        }
        if (open && answer) runCatching { set("", "1") }
        return text
    }

    /** The router sends text as 4-digit hex (UCS-2); plain text passes through. */
    private fun routerText(m: String): String {
        val t = m.trim()
        if (t.isEmpty() || t.length % 4 != 0 || !Regex("^[0-9A-Fa-f]+$").matches(t)) return t
        return t.chunked(4).filter { it != "0000" && it != "0009" }.joinToString("") { it.toInt(16).toChar().toString() }
    }

    /** Any code from the USSD screen, on either box. MiFi menus stay open for the owner to answer. */
    fun send(code: String): String = app.devices.session { b ->
        when (b) {
            is Router -> ussdRouter(b, code, answer = false)
            is Mifi -> ussdMifi(b, code)
            else -> throw IllegalArgumentException("This box can’t send codes")
        }
    }

    companion object {
        const val MTN = "*323*4#"
        const val HOUR = 3_600_000L
        const val DAY = 86_400_000L
        const val LOW = 1_000_000_000L
        const val LOW_REARM = 1_500_000_000L

        fun size(b: Long): String = when {
            b >= 1_000_000_000 -> String.format(java.util.Locale.US, "%.1f GB", b / 1e9)
            b >= 1_000_000 -> "${b / 1_000_000} MB"
            else -> "${b / 1000} KB"
        }
    }
}
