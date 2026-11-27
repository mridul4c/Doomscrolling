/** The exit offer is shown at most once per app session. */
const session = { shown: false };

export function hasShownExitOffer(): boolean {
  return session.shown;
}

export function markExitOfferShown(): void {
  session.shown = true;
}

/** Tests only. */
export function resetExitOfferSession(): void {
  session.shown = false;
}
