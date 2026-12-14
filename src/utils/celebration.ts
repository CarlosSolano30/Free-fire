import confetti from 'canvas-confetti';

const BOOYAH_PALETTE = ['#F97316', '#3B82F6', '#10B981', '#FACC15', '#FFFFFF'];

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Efecto confeti principal tipo celebración Booyah al completarse una entrega exitosa:
 * ráfaga central + cañones laterales cruzados.
 */
export function fireDeliveryConfetti(): void {
  if (prefersReducedMotion()) return;

  confetti({
    particleCount: 70,
    spread: 75,
    startVelocity: 42,
    origin: { y: 0.62 },
    colors: BOOYAH_PALETTE,
  });

  setTimeout(() => {
    if (prefersReducedMotion()) return;
    confetti({
      particleCount: 38,
      angle: 60,
      spread: 55,
      origin: { x: 0.08, y: 0.68 },
      colors: BOOYAH_PALETTE,
    });
    confetti({
      particleCount: 38,
      angle: 120,
      spread: 55,
      origin: { x: 0.92, y: 0.68 },
      colors: BOOYAH_PALETTE,
    });
  }, 180);
}

/**
 * Ráfaga focalizada para nuevas entregas detectadas en el feed en vivo.
 */
export function fireFeedArrivalConfetti(originEl?: HTMLElement | null): void {
  if (prefersReducedMotion()) return;

  let origin = { x: 0.5, y: 0.45 };
  if (originEl && typeof window !== 'undefined') {
    const rect = originEl.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      origin = {
        x: Math.min(0.92, Math.max(0.08, (rect.left + rect.width / 2) / window.innerWidth)),
        y: Math.min(0.85, Math.max(0.15, (rect.top + rect.height / 2) / window.innerHeight)),
      };
    }
  }

  confetti({
    particleCount: 45,
    spread: 68,
    startVelocity: 34,
    ticks: 180,
    origin,
    colors: BOOYAH_PALETTE,
  });
}

export function formatRelativeTimeEs(isoDate: string): string {
  const ts = new Date(isoDate).getTime();
  if (!Number.isFinite(ts)) return 'Reciente';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 45) return 'Justo ahora';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `Hace ${diffMin} min`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `Hace ${diffHr} h`;
  const diffDays = Math.floor(diffHr / 24);
  return `Hace ${diffDays} d`;
}
