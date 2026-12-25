import type { GraphicsQuality } from '../types/game';

/**
 * Detects touch-first mobile phones / small viewports so the game automatically
 * selects a silky-smooth 60 FPS mobile graphics profile while keeping full
 * Ultra quality on desktop GPUs.
 */
export function isMobileDevice(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return false;
  }
  const coarsePointer =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches;
  const smallViewport = Math.min(window.innerWidth, window.innerHeight) < 820;
  const mobileUA = /Mobi|Android|iPhone|iPod|iPad/i.test(navigator.userAgent);
  return mobileUA || (coarsePointer && smallViewport);
}

export function getDefaultGraphicsQuality(): GraphicsQuality {
  return isMobileDevice() ? 'low' : 'high';
}

let activeQuality: GraphicsQuality = getDefaultGraphicsQuality();

export function getActiveGraphicsQuality(): GraphicsQuality {
  return activeQuality;
}

export function setActiveGraphicsQuality(q: GraphicsQuality): void {
  activeQuality = q;
}
