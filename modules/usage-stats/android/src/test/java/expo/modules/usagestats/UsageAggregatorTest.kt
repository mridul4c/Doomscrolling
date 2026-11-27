package expo.modules.usagestats

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class UsageAggregatorTest {
  private val minute = 60_000L
  private val hour = 60 * minute
  private val day = 24 * hour

  private fun resumed(t: Long, pkg: String, cls: String = "Main") = UsageEvent(t, pkg, cls, EventKind.RESUMED)
  private fun paused(t: Long, pkg: String, cls: String = "Main") = UsageEvent(t, pkg, cls, EventKind.PAUSED)
  private fun screenOff(t: Long) = UsageEvent(t, "android", "", EventKind.SCREEN_OFF)

  // Day 1 = [0, day), day 2 = [day, 2 day)
  private val boundaries = listOf(0L, day, 2 * day)

  private fun usage(events: List<UsageEvent>, packages: Set<String> = emptySet(), excluded: Set<String> = emptySet(), end: Long = 2 * day) =
    UsageAggregator.aggregate(events, boundaries, packages, excluded, end)

  @Test
  fun `a single session counts its length`() {
    val days = usage(listOf(resumed(1 * hour, "a"), paused(1 * hour + 20 * minute, "a")), setOf("a"))
    assertEquals(20 * minute, days[0].totalMs)
    assertEquals(mapOf("a" to 20 * minute), days[0].perPackageMs)
    assertEquals(0L, days[1].totalMs)
  }

  @Test
  fun `switching apps counts each app once, back to back`() {
    val days = usage(
      listOf(
        resumed(1 * hour, "a"), paused(1 * hour + 10 * minute, "a"),
        resumed(1 * hour + 10 * minute, "b"), paused(1 * hour + 40 * minute, "b"),
      ),
      setOf("a", "b"),
    )
    assertEquals(40 * minute, days[0].totalMs)
    assertEquals(10 * minute, days[0].perPackageMs["a"])
    assertEquals(30 * minute, days[0].perPackageMs["b"])
  }

  @Test
  fun `moving between an app's own screens does not end its session`() {
    val days = usage(
      listOf(
        resumed(0, "a", "One"), resumed(5 * minute, "a", "Two"), paused(5 * minute, "a", "One"),
        paused(30 * minute, "a", "Two"),
      ),
      setOf("a"),
    )
    assertEquals(30 * minute, days[0].perPackageMs["a"])
  }

  @Test
  fun `locking the screen closes the open session`() {
    val days = usage(listOf(resumed(1 * hour, "a"), screenOff(1 * hour + 15 * minute), resumed(5 * hour, "launcher")), setOf("a"), setOf("launcher"), end = 6 * hour)
    assertEquals(15 * minute, days[0].perPackageMs["a"])
    assertEquals(15 * minute, days[0].totalMs)
  }

  @Test
  fun `a paused event with no resumed event is ignored, never invented time`() {
    val days = usage(listOf(paused(3 * hour, "a")), setOf("a"))
    assertEquals(0L, days[0].totalMs)
    assertTrue(days[0].perPackageMs.isEmpty())
  }

  @Test
  fun `a session still open runs to the end of the data`() {
    val days = usage(listOf(resumed(10 * hour, "a")), setOf("a"), end = 10 * hour + 7 * minute)
    assertEquals(7 * minute, days[0].perPackageMs["a"])
  }

  @Test
  fun `no session is believed to last longer than 12 hours`() {
    val days = usage(listOf(resumed(0, "a"), paused(20 * hour, "a")), setOf("a"))
    assertEquals(12 * hour, days[0].perPackageMs["a"])
  }

  @Test
  fun `a session across local midnight is cut at the boundary`() {
    val days = usage(listOf(resumed(day - 10 * minute, "a"), paused(day + 25 * minute, "a")), setOf("a"))
    assertEquals(10 * minute, days[0].perPackageMs["a"])
    assertEquals(25 * minute, days[1].perPackageMs["a"])
    assertEquals(35 * minute, days[0].totalMs + days[1].totalMs)
  }

  @Test
  fun `events before the first day, from the lookback, are seen but not counted`() {
    val days = usage(listOf(resumed(-30 * minute, "a"), paused(20 * minute, "a")), setOf("a"))
    assertEquals(20 * minute, days[0].perPackageMs["a"])
  }

  @Test
  fun `a daylight-saving day with an odd length still gets exactly its own time`() {
    val short = listOf(0L, 23 * hour, 23 * hour + day) // a 23-hour day, then a normal day
    val days = UsageAggregator.aggregate(
      listOf(resumed(22 * hour, "a"), paused(24 * hour, "a")),
      short, setOf("a"), emptySet(), short.last(),
    )
    assertEquals(1 * hour, days[0].perPackageMs["a"])
    assertEquals(1 * hour, days[1].perPackageMs["a"])
  }

  @Test
  fun `the day total leaves out the launcher, this app and system apps, but per-app still reports requested packages`() {
    val days = usage(
      listOf(
        resumed(1 * hour, "launcher"), paused(1 * hour + 10 * minute, "launcher"),
        resumed(1 * hour + 10 * minute, "insta"), paused(1 * hour + 30 * minute, "insta"),
        resumed(1 * hour + 30 * minute, "self"), paused(1 * hour + 40 * minute, "self"),
      ),
      packages = setOf("insta"),
      excluded = setOf("launcher", "self"),
    )
    assertEquals(20 * minute, days[0].totalMs)
    assertEquals(mapOf("insta" to 20 * minute), days[0].perPackageMs)
  }

  @Test
  fun `apps open at the same time (split screen) count once in the total`() {
    val days = usage(
      listOf(
        resumed(0, "a"), resumed(10 * minute, "b"), paused(30 * minute, "a"), paused(40 * minute, "b"),
      ),
      setOf("a", "b"),
    )
    assertEquals(30 * minute, days[0].perPackageMs["a"])
    assertEquals(30 * minute, days[0].perPackageMs["b"])
    assertEquals(40 * minute, days[0].totalMs) // union 0..40, not 60
  }

  @Test
  fun `unordered events are handled`() {
    val days = usage(listOf(paused(30 * minute, "a"), resumed(10 * minute, "a")), setOf("a"))
    assertEquals(20 * minute, days[0].perPackageMs["a"])
  }

  @Test
  fun `fewer than two boundaries describes no days`() {
    assertEquals(0, UsageAggregator.aggregate(emptyList(), listOf(0L), emptySet(), emptySet(), 0).size)
    assertEquals(0, UsageAggregator.aggregate(emptyList(), emptyList(), emptySet(), emptySet(), 0).size)
  }

  @Test
  fun `merge joins overlapping and touching intervals`() {
    val merged = UsageAggregator.merge(listOf(Interval(5, 10), Interval(0, 5), Interval(8, 12), Interval(20, 30)))
    assertEquals(listOf(Interval(0, 12), Interval(20, 30)), merged)
  }
}
