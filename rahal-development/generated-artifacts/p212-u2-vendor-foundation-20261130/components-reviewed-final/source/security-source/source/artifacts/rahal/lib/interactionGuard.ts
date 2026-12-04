/** A tiny async mutex for controls that must not submit twice. */
export type InteractionGuard = {
  tryAcquire: () => boolean;
  release: () => void;
  isHeld: () => boolean;
};

export function createInteractionGuard(): InteractionGuard {
  let held = false;
  return {
    tryAcquire() {
      if (held) return false;
      held = true;
      return true;
    },
    release() {
      held = false;
    },
    isHeld() {
      return held;
    },
  };
}

export async function withInteractionGuard<T>(
  guard: InteractionGuard,
  operation: () => Promise<T>,
): Promise<T | undefined> {
  if (!guard.tryAcquire()) return undefined;
  try {
    return await operation();
  } finally {
    guard.release();
  }
}