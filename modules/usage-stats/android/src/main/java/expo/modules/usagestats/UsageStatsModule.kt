package expo.modules.usagestats

import android.app.usage.UsageEvents
import android.app.usage.UsageStatsManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class UsageAccessDeniedException :
  CodedException(message = "Usage access has not been granted. Ask the user to enable it in Settings.")

/**
 * Screen time from Android's UsageStatsManager. Read-only and on-device: nothing here sends data
 * anywhere. No Accessibility Service, no overlay, no blocking.
 */
class UsageStatsModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("UsageStats")

    // Is the "Usage access" permission granted?
    Function("hasAccess") { UsageAccess.isGranted(context) }

    // Opens the system Usage access screen for this app.
    Function("openAccessSettings") { UsageAccess.openSettings(context) }

    // Which of the given packages are installed (visible through the manifest's <queries>).
    AsyncFunction("getInstalledPackages") { packages: List<String> ->
      packages.filter { isInstalled(context.packageManager, it) }
    }

    // Per local day: total foreground time, and per-package time for [packages].
    // [dayBoundaries] are local midnights in epoch milliseconds (n + 1 of them describe n days),
    // computed by the app so daylight-saving days are cut correctly.
    AsyncFunction("getDailyUsage") { dayBoundaries: List<Long>, packages: List<String> ->
      if (!UsageAccess.isGranted(context)) throw UsageAccessDeniedException()
      readDailyUsage(context, dayBoundaries, packages.toSet()).map { day ->
        mapOf(
          "dayStartMs" to day.dayStartMs,
          "totalMs" to day.totalMs,
          "perPackageMs" to day.perPackageMs,
        )
      }
    }
  }

  private fun readDailyUsage(
    context: Context,
    dayBoundaries: List<Long>,
    packages: Set<String>,
  ): List<DayUsage> {
    if (dayBoundaries.size < 2) return emptyList()
    val now = System.currentTimeMillis()
    val begin = dayBoundaries.first() - LOOKBACK_MS
    val end = minOf(dayBoundaries.last(), now)
    if (end <= begin) return emptyList()

    val manager = context.getSystemService(Context.USAGE_STATS_SERVICE) as UsageStatsManager
    val usageEvents = manager.queryEvents(begin, end)
    val event = UsageEvents.Event()
    val events = ArrayList<UsageEvent>()
    while (usageEvents.hasNextEvent()) {
      usageEvents.getNextEvent(event)
      val kind = kindOf(event.eventType) ?: continue
      events.add(UsageEvent(event.timeStamp, event.packageName ?: continue, event.className ?: "", kind))
    }

    val excluded = launcherPackages(context.packageManager) + context.packageName + "com.android.systemui"
    return UsageAggregator.aggregate(events, dayBoundaries, packages, excluded, end)
  }

  /** Android event type → what the aggregator needs. Numeric values are stable across API levels. */
  private fun kindOf(eventType: Int): EventKind? = when (eventType) {
    1 -> EventKind.RESUMED // ACTIVITY_RESUMED / MOVE_TO_FOREGROUND
    2, 23 -> EventKind.PAUSED // ACTIVITY_PAUSED / MOVE_TO_BACKGROUND, ACTIVITY_STOPPED
    16 -> EventKind.SCREEN_OFF // SCREEN_NON_INTERACTIVE
    26 -> EventKind.SHUTDOWN // DEVICE_SHUTDOWN
    else -> null
  }

  /** The home screen app(s): time on the launcher is not "scrolling" and is left out of the total. */
  private fun launcherPackages(packageManager: PackageManager): Set<String> {
    val home = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME)
    val infos = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      packageManager.queryIntentActivities(home, PackageManager.ResolveInfoFlags.of(0))
    } else {
      @Suppress("DEPRECATION")
      packageManager.queryIntentActivities(home, 0)
    }
    return infos.map { it.activityInfo.packageName }.toSet()
  }

  private fun isInstalled(packageManager: PackageManager, packageName: String): Boolean = try {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      packageManager.getPackageInfo(packageName, PackageManager.PackageInfoFlags.of(0))
    } else {
      @Suppress("DEPRECATION")
      packageManager.getPackageInfo(packageName, 0)
    }
    true
  } catch (_: PackageManager.NameNotFoundException) {
    false
  }

  private companion object {
    /** Events before the first day, so an app already open at midnight is seen resuming. */
    const val LOOKBACK_MS = 6L * 60 * 60 * 1000
  }
}
