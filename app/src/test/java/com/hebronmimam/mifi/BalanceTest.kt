package com.hebronmimam.mifi

import com.hebronmimam.mifi.balance.BalanceText
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test
import java.util.Calendar

class BalanceTest {
    private val now = Calendar.getInstance().apply { set(2026, Calendar.DECEMBER, 9, 10, 0, 0); set(Calendar.MILLISECOND, 0) }

    private fun day(ms: Long?) = ms?.let { Calendar.getInstance().apply { timeInMillis = it }.let { c -> "${c.get(Calendar.YEAR)}-${c.get(Calendar.MONTH) + 1}-${c.get(Calendar.DAY_OF_MONTH)} ${c.get(Calendar.HOUR_OF_DAY)}:${c.get(Calendar.MINUTE)}" } }

    @Test fun readsMainBalanceAndExpiry() {
        val r = BalanceText.read("Data balance: Main 8.40GB exp 21 Dec. Night 1.50GB (12am-5am) exp 10 Dec 05:00.", now)!!
        assertEquals(8_400_000_000L, r.bytes)
        assertEquals("2026-12-21 23:59", day(r.ends))
    }

    @Test fun skipsSideBundlesListedFirst() {
        val r = BalanceText.read("Your Night data: 1.5GB valid till 10/12/2026. Your data balance is 2,048.00MB valid till 21/12/2026 11:59 PM.", now)!!
        assertEquals(2_048_000_000L, r.bytes)
        assertEquals("2026-12-21 23:59", day(r.ends))
    }

    @Test fun readsIsoDatesAndTimes() {
        val r = BalanceText.read("You have 750MB data left, expires 2026-12-30 18:30.", now)!!
        assertEquals(750_000_000L, r.bytes)
        assertEquals("2026-12-30 18:30", day(r.ends))
    }

    @Test fun aDateWithNoYearThatHasPassedIsNextYear() {
        val r = BalanceText.read("Balance 3GB valid to Jan 4", now)!!
        assertEquals("2027-1-4 23:59", day(r.ends))
    }

    @Test fun noAmountIsNoReading() {
        assertNull(BalanceText.read("Data services\n1. Buy data\n2. Gift data\n0. Exit", now))
        assertNull(BalanceText.read("Service unavailable, try again later.", now))
    }

    @Test fun findsTheBalanceOptionInAMenu() {
        assertEquals("1", BalanceText.menuChoice("Data services\n1. Data balance\n2. Buy data\n0. Exit"))
        assertEquals("3", BalanceText.menuChoice("1) Buy\n2) Gift\n3) Check data balance"))
        assertNull(BalanceText.menuChoice("1. Buy data\n2. Gift data"))
        assertNull(BalanceText.menuChoice("Balance: 4.2 GB"))
    }

    @Test fun amountWithoutExpiry() {
        val r = BalanceText.read("Balance: 12.0 GB.", now)!!
        assertEquals(12_000_000_000L, r.bytes)
        assertNull(r.ends)
    }

    @Test fun mtnNoBundleReplyIsNone() {
        // Real reply from an MTN router SIM to *323*4# and *461*4#, 2026-12-09.
        val t = "Dear Customer, you don't have any active data bundle. Please dial *312*1# to buy another data bundle."
        assertNull(BalanceText.read(t, now))
        assertEquals(true, BalanceText.none(t))
        assertEquals(false, BalanceText.none("Data balance: 8.40GB exp 21 Dec."))
    }
}
