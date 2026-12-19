const KEY = 'kifayah:splash-shown';

/** True only when the splash has not been shown this session. Storage errors skip the splash. */
export function shouldShowSplash(storage: Pick<Storage, 'getItem'>): boolean {
  try {
    return storage.getItem(KEY) === null;
  } catch {
    return false;
  }
}

/** Records that the splash was shown. Storage errors are ignored. */
export function markSplashShown(storage: Pick<Storage, 'setItem'>): void {
  try {
    storage.setItem(KEY, '1');
  } catch {
    // Storage unavailable: nothing to record.
  }
}
