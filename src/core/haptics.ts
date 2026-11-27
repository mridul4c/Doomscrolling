import * as Haptics from 'expo-haptics';

function safely(run: () => Promise<void> | void): void {
  // Haptics are a nicety: never let them throw or block, whatever the native side returns.
  try {
    void Promise.resolve(run()).catch(() => {});
  } catch {
    // ignore
  }
}

export const haptics = {
  /** Option picked, slider tick. */
  select: () => safely(() => Haptics.selectionAsync()),
  /** Primary button, step change. */
  light: () => safely(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  /** Reveal moments (the shock number, a finished exercise). */
  success: () => safely(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
};
