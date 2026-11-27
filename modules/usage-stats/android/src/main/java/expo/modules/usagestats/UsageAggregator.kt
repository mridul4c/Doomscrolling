package expo.modules.usagestats

/**
 * Turns raw Android usage events into screen time. This file has no Android dependencies, so it is
 * unit-tested on the JVM (see UsageAggregatorTest).
 *
 * Why events, not UsageStatsManager's daily buckets: the buckets are coarse and their day edges do
 * not match the user's local midnight. Events give exact foreground intervals that we cut at the
 * day boundaries the app asks for.
 */

enum class EventKind { RESUMED, PAUSED, SCREEN_OFF, SHUTDOWN }

data class UsageEvent(
  val timeMs: Long,
  val packageName: String,
  val className: String,
  val kind: EventKind,
)

data class Interval(val start: Long, val end: Long)

data class DayUsage(
  val dayStartMs: Long,
  /** Union of foreground time across all apps except the excluded ones. */
  val totalMs: Long,
  /** Foreground time for each requested package that was used that day. */
  val perPackageMs: Map<String, Long>,
)

object UsageAggregator {
  /** No single foreground session is believed to last longer than this (guards a lost "paused" event). */
  const val MAX_SESSION_MS: Long = 12L * 60 * 60 * 1000

  /**
   * Foreground intervals per package.
   *
   * A package is in the foreground while at least one of its activities is resumed. Locking the
   * screen or shutting down closes every open session. A session still open at [endMs] runs to
   * [endMs]. A "paused" with no matching "resumed" (it began before the data we have) is ignored,
   * so the result can only under-count, never invent time.
   */
  fun foregroundIntervals(events: List<UsageEvent>, endMs: Long): Map<String, List<Interval>> {
    val resumed = HashMap<String, MutableSet<String>>()
    val since = HashMap<String, Long>()
    val result = HashMap<String, MutableList<Interval>>()

    fun close(packageName: String, at: Long) {
      val start = since.remove(packageName) ?: return
      if (at > start) {
        result.getOrPut(packageName) { mutableListOf() }
          .add(Interval(start, minOf(at, start + MAX_SESSION_MS)))
      }
    }

    for (event in events.sortedBy { it.timeMs }) {
      when (event.kind) {
        EventKind.RESUMED -> {
          val activities = resumed.getOrPut(event.packageName) { mutableSetOf() }
          if (!since.containsKey(event.packageName)) since[event.packageName] = event.timeMs
          activities.add(event.className)
        }
        EventKind.PAUSED -> {
          val activities = resumed[event.packageName] ?: continue
          activities.remove(event.className)
          if (activities.isEmpty()) close(event.packageName, event.timeMs)
        }
        EventKind.SCREEN_OFF, EventKind.SHUTDOWN -> {
          for (packageName in since.keys.toList()) close(packageName, event.timeMs)
          resumed.values.forEach { it.clear() }
        }
      }
    }
    for (packageName in since.keys.toList()) close(packageName, endMs)
    return result
  }

  /** Sorts and merges overlapping or touching intervals. */
  fun merge(intervals: List<Interval>): List<Interval> {
    if (intervals.isEmpty()) return emptyList()
    val sorted = intervals.sortedBy { it.start }
    val merged = mutableListOf(sorted.first())
    for (next in sorted.drop(1)) {
      val last = merged.last()
      if (next.start <= last.end) {
        merged[merged.lastIndex] = Interval(last.start, maxOf(last.end, next.end))
      } else {
        merged.add(next)
      }
    }
    return merged
  }

  /** Milliseconds of [merged] (already merged) that fall inside [start, end). */
  fun overlap(merged: List<Interval>, start: Long, end: Long): Long {
    var total = 0L
    for (interval in merged) {
      val from = maxOf(interval.start, start)
      val to = minOf(interval.end, end)
      if (to > from) total += to - from
    }
    return total
  }

  /**
   * Usage per day.
   *
   * @param dayBoundaries local midnights, ascending: n + 1 boundaries describe n days
   * @param packages packages to report individually
   * @param excluded packages left out of the day total (launcher, this app, system UI)
   * @param endMs the end of the data we queried (an open session is counted up to here)
   */
  fun aggregate(
    events: List<UsageEvent>,
    dayBoundaries: List<Long>,
    packages: Set<String>,
    excluded: Set<String>,
    endMs: Long,
  ): List<DayUsage> {
    if (dayBoundaries.size < 2) return emptyList()
    val intervals = foregroundIntervals(events, endMs)
    val mergedByPackage = intervals.mapValues { merge(it.value) }
    val allCounted = merge(
      intervals.filterKeys { it !in excluded }.values.flatten(),
    )

    return (0 until dayBoundaries.size - 1).map { i ->
      val start = dayBoundaries[i]
      val end = dayBoundaries[i + 1]
      val perPackage = HashMap<String, Long>()
      for (packageName in packages) {
        val ms = overlap(mergedByPackage[packageName].orEmpty(), start, end)
        if (ms > 0) perPackage[packageName] = ms
      }
      DayUsage(start, overlap(allCounted, start, end), perPackage)
    }
  }
}
