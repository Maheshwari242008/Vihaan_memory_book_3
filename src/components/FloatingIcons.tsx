import { Baby, Cake, Cloud, Flower2, Gift, Heart, Moon, Music2, Sparkles, Star, Sun } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';

type Item = { icon: ReactNode; left: number; size: number; dur: number; delay: number; sway: number; tone: 1 | 2 | 3; mobile?: boolean };

const I = (C: typeof Heart, size: number) => <C size={size} strokeWidth={1.6} />;

// Soft little icons that drift upward behind the whole site.
const ITEMS: Item[] = [
  { icon: I(Star, 26), left: 6, size: 26, dur: 26, delay: 0, sway: 28, tone: 1, mobile: true },
  { icon: I(Heart, 22), left: 14, size: 22, dur: 32, delay: -9, sway: 36, tone: 2, mobile: true },
  { icon: I(Cloud, 40), left: 22, size: 40, dur: 44, delay: -20, sway: 50, tone: 3 },
  { icon: I(Moon, 28), left: 31, size: 28, dur: 30, delay: -4, sway: 24, tone: 1, mobile: true },
  { icon: I(Sparkles, 24), left: 40, size: 24, dur: 24, delay: -14, sway: 30, tone: 2 },
  { icon: I(Baby, 30), left: 48, size: 30, dur: 38, delay: -25, sway: 40, tone: 3 },
  { icon: I(Flower2, 26), left: 56, size: 26, dur: 34, delay: -7, sway: 34, tone: 2, mobile: true },
  { icon: I(Gift, 24), left: 64, size: 24, dur: 36, delay: -17, sway: 26, tone: 1 },
  { icon: I(Heart, 18), left: 71, size: 18, dur: 27, delay: -2, sway: 32, tone: 2, mobile: true },
  { icon: I(Cake, 26), left: 78, size: 26, dur: 40, delay: -30, sway: 38, tone: 3 },
  { icon: I(Star, 20), left: 85, size: 20, dur: 25, delay: -11, sway: 22, tone: 1, mobile: true },
  { icon: I(Music2, 22), left: 91, size: 22, dur: 33, delay: -22, sway: 30, tone: 2 },
  { icon: I(Sun, 30), left: 96, size: 30, dur: 46, delay: -16, sway: 44, tone: 3 },
  { icon: I(Sparkles, 18), left: 35, size: 18, dur: 29, delay: -26, sway: 20, tone: 1, mobile: true },
];

export function FloatingIcons() {
  return (
    <div className="floaters" aria-hidden="true">
      {ITEMS.map((it, i) => (
        <span
          key={i}
          className={`floater tone-${it.tone}${it.mobile ? '' : ' desk-only'}`}
          style={{ left: `${it.left}%`, animationDuration: `${it.dur}s`, animationDelay: `${it.delay}s`, ['--sway' as string]: `${it.sway}px` } as CSSProperties}
        >
          <span className="floater-inner" style={{ animationDuration: `${6 + (i % 5)}s` }}>{it.icon}</span>
        </span>
      ))}
    </div>
  );
}
