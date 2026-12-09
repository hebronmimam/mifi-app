package com.hebronmimam.mifi.balance

import java.util.Calendar

/**
 * Reads a network's data balance reply: how much main data is left and when it expires.
 * Pure, so the tests can feed it real replies. Networks word these differently and change the
 * wording, so this looks for amounts and dates rather than one fixed sentence.
 */
object BalanceText {
    data class Reading(val bytes: Long, val ends: Long?)

    private val AMOUNT = Regex("""(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d+))?\s*(TB|GB|MB|KB)(?![A-Za-z])""", RegexOption.IGNORE_CASE)

    /** Bundles that only work for some things or some hours: not the main balance. */
    private val SIDE = Regex(
        """night|midnight|social|whats\s?app|instagram|tiktok|facebook|youtube|twitter|video|music|game|weekend|""" +
            """\bapp\b|streaming|campus|router only""",
        RegexOption.IGNORE_CASE,
    )

    /** Where one bundle's words end: a full stop, semicolon, comma or line break (not a decimal point). */
    private val BOUNDARY = Regex("""[;\n]|[.,](?=\s|$)""")

    private val MONTHS = listOf("jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec")
    private const val MON = """(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?"""
    private val DMY = Regex("""\b(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})\b""")
    private val YMD = Regex("""\b(\d{4})-(\d{1,2})-(\d{1,2})\b""")
    private val D_MON = Regex("""\b(\d{1,2})(?:st|nd|rd|th)?[\s-]*(?:of\s+)?$MON(?:[\s,-]*(\d{4}))?""", RegexOption.IGNORE_CASE)
    private val MON_D = Regex("""\b$MON\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s*(\d{4}))?""", RegexOption.IGNORE_CASE)
    private val TIME = Regex("""^\s*(?:at\s+)?(\d{1,2}):(\d{2})(?::\d{2})?\s*([ap]\.?m\.?)?""", RegexOption.IGNORE_CASE)
    private val MENU_LINE = Regex("""^\s*(\d{1,2})\s*[.):-]\s*(.+)$""", RegexOption.MULTILINE)

    fun bytes(whole: String, frac: String?, unit: String): Long {
        val n = (whole.replace(",", "") + (frac?.let { ".$it" } ?: "")).toDouble()
        val m = when (unit.uppercase()) { "TB" -> 1e12; "GB" -> 1e9; "MB" -> 1e6; else -> 1e3 }
        return (n * m).toLong()
    }

    /** The main balance, or null when the reply has no amount (a menu, an error, a promotion). */
    fun read(text: String, now: Calendar = Calendar.getInstance()): Reading? {
        val amounts = AMOUNT.findAll(text).toList()
        if (amounts.isEmpty()) return null
        // Each amount's own words: its sentence or clause, and never past the amounts either side.
        val cuts = BOUNDARY.findAll(text).map { it.range.first }.toList()
        fun context(i: Int): String {
            val a = amounts[i].range
            val from = maxOf(cuts.lastOrNull { it < a.first }?.plus(1) ?: 0, if (i == 0) 0 else amounts[i - 1].range.last + 1)
            val to = minOf(cuts.firstOrNull { it > a.last } ?: text.length, if (i == amounts.lastIndex) text.length else amounts[i + 1].range.first)
            return text.substring(from, to)
        }
        val i = amounts.indices.firstOrNull { !SIDE.containsMatchIn(context(it)) } ?: return null
        val a = amounts[i]
        val b = bytes(a.groupValues[1], a.groupValues[2].ifEmpty { null }, a.groupValues[3])
        // The expiry is the first date after the amount, before the next amount; failing that, the only date.
        val after = text.substring(a.range.last + 1, if (i == amounts.lastIndex) text.length else amounts[i + 1].range.first)
        val ends = date(after, now) ?: if (amounts.size == 1) date(text, now) else null
        return Reading(b, ends)
    }

    /** The first date in [s], as the end of that day (or at the time given), in local time. */
    fun date(s: String, now: Calendar = Calendar.getInstance()): Long? {
        data class Hit(val at: Int, val end: Int, val y: Int?, val m: Int, val d: Int)
        val hits = mutableListOf<Hit>()
        YMD.find(s)?.let { hits += Hit(it.range.first, it.range.last + 1, it.groupValues[1].toInt(), it.groupValues[2].toInt(), it.groupValues[3].toInt()) }
        DMY.findAll(s).firstOrNull { YMD.find(s)?.range?.first != it.range.first }?.let {
            val y = it.groupValues[3].toInt().let { v -> if (v < 100) 2000 + v else v }
            // Nigeria writes the day first.
            hits += Hit(it.range.first, it.range.last + 1, y, it.groupValues[2].toInt(), it.groupValues[1].toInt())
        }
        D_MON.find(s)?.let { hits += Hit(it.range.first, it.range.last + 1, it.groupValues[3].toIntOrNull(), MONTHS.indexOf(it.groupValues[2].lowercase()) + 1, it.groupValues[1].toInt()) }
        MON_D.find(s)?.let { hits += Hit(it.range.first, it.range.last + 1, it.groupValues[3].toIntOrNull(), MONTHS.indexOf(it.groupValues[1].lowercase()) + 1, it.groupValues[2].toInt()) }
        val h = hits.filter { it.m in 1..12 && it.d in 1..31 }.minByOrNull { it.at } ?: return null
        val c = Calendar.getInstance().apply {
            timeInMillis = now.timeInMillis
            set(Calendar.MILLISECOND, 0); set(Calendar.SECOND, 0)
            set(Calendar.YEAR, h.y ?: now.get(Calendar.YEAR)); set(Calendar.MONTH, h.m - 1); set(Calendar.DAY_OF_MONTH, h.d)
        }
        val t = TIME.find(s.substring(h.end))
        if (t != null) {
            var hr = t.groupValues[1].toInt()
            val pm = t.groupValues[3].lowercase().startsWith("p")
            if (t.groupValues[3].isNotEmpty()) { if (hr == 12) hr = 0; if (pm) hr += 12 }
            c.set(Calendar.HOUR_OF_DAY, hr.coerceIn(0, 23)); c.set(Calendar.MINUTE, t.groupValues[2].toInt().coerceIn(0, 59))
        } else {
            c.set(Calendar.HOUR_OF_DAY, 23); c.set(Calendar.MINUTE, 59); c.set(Calendar.SECOND, 59)
        }
        // No year given and the day has passed: it means next year (a bundle that runs into January).
        if (h.y == null && c.timeInMillis < now.timeInMillis - 86_400_000L) c.add(Calendar.YEAR, 1)
        return c.timeInMillis
    }

    /** A menu reply ("1. Data balance\n2. Buy data"): the option that checks the balance, if there is one. */
    fun menuChoice(text: String): String? {
        val lines = MENU_LINE.findAll(text).toList()
        if (lines.size < 2) return null
        return lines.firstOrNull { Regex("""balance|check\s+data|data\s+left|my\s+data""", RegexOption.IGNORE_CASE).containsMatchIn(it.groupValues[2]) }
            ?.groupValues?.get(1)
    }

    /** The network saying there is no data bundle at all ("you don't have any active data bundle"). */
    fun none(text: String) = NONE.containsMatchIn(text) && AMOUNT.find(text) == null
    private val NONE = Regex("""(don.?t|do not|dont) have (any )?(an )?active data|no active data|no data bundle|have no data""", RegexOption.IGNORE_CASE)

    fun isMenu(text: String) = MENU_LINE.findAll(text).count() >= 2
}
