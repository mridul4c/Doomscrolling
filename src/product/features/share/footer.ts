/** Footer line for share cards: the call to action, plus the store URL once there is one. */
export function shareFooter(cta: string, storeUrl: string): string {
  return [cta, storeUrl.trim()].filter(Boolean).join('\n');
}
