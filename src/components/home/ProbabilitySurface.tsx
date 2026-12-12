'use client';

import { useEffect, useRef, type RefObject } from 'react';
import styles from './ProbabilitySurface.module.css';

const W = 900;
const H = 350;
const normal = (t: number) => Math.exp(-0.5 * t * t);

// Each depth slice of a tilted bivariate Gaussian is a 1D Gaussian.
function hill(z: number, mid: number, depth: number, breadth: number, spread: number, tilt: number, peak: number) {
  const center = mid + tilt * (z - depth);
  const amplitude = peak * normal((z - depth) / spread);
  return (x: number) => amplitude * normal((x - center) / breadth);
}

// Keep the original 900 × 350 projection and deterministic sampling from A.html.
// Rasterize only on size or palette changes, never on each pointer movement.
function drawWave(canvas: HTMLCanvasElement, dark: boolean, compact: boolean) {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (!width || !height) return;

  const scale = Math.min(2, Math.max(1.5, window.devicePixelRatio));
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const g = canvas.getContext('2d');
  if (!g) return;
  g.scale(canvas.width / W, canvas.height / H);

  let seed = 1024;
  const random = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296);
  const dot = (x: number, y: number, radius: number) => {
    g.beginPath();
    g.arc(x, y, radius, 0, Math.PI * 2);
    g.fill();
  };
  const haze = (x: number, y: number, rx: number, ry: number, ink: string, alpha: number) => {
    g.save();
    g.globalAlpha = alpha;
    g.translate(x, y);
    g.scale(rx, ry);
    const mist = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    mist.addColorStop(0, ink);
    mist.addColorStop(1, ink + '00');
    g.fillStyle = mist;
    g.fillRect(-1, -1, 2, 2);
    g.restore();
  };

  const spectrum = g.createLinearGradient(0, 0, W, 0);
  const colors = dark
    ? ['#3462ea', '#637eff', '#96c9ff', '#41baff', '#49ebfc', '#a4ffff', '#56bdff', '#617aee', '#aca7ff']
    : ['#2040be', '#3033bc', '#3762dd', '#005cda', '#0086be', '#0092b2', '#1a67e0', '#413ccc', '#6654c9'];
  [0, .22, .34, .46, .565, .627, .708, .84, 1].forEach((t, i) => spectrum.addColorStop(t, colors[i]));
  haze(550, 164, 255, 184, dark ? '#0078c4' : '#65c8ff', dark ? .23 : .17);
  haze(765, 222, 250, 160, dark ? '#4547b8' : '#6f84ff', .14);
  haze(310, 213, 194, 129, '#335fff', dark ? .13 : .07);

  const cols = compact ? 360 : 540;
  const rows = compact ? 80 : 104;
  const skyline = new Float32Array(cols + 1).fill(H * 2);
  const line = new Float32Array(cols + 1);
  g.fillStyle = g.strokeStyle = spectrum;
  g.lineJoin = g.lineCap = 'round';

  // Draw front to back. The skyline hides points behind nearer crests.
  for (let j = rows; j >= 0; j--) {
    const z = j / rows;
    const crest = hill(z, .635, .44, .094, .163, .18, .493);
    const left = hill(z, .335, .56, .087, .158, -.21, .314);
    const right = hill(z, .963, .30, .108, .172, -.20, .27);
    const near = hill(z, .845, .775, .108, .126, .33, .235);
    const fold = hill(z, .531, .907, .094, .128, -.29, .153);
    const band = normal((z - .542) / .042) + .7 * normal((z - .72) / .024);
    const brightness = .31 + z * .51 + band * .26;
    g.beginPath();
    let visible = false;
    for (let i = 0; i <= cols; i++) {
      const x = i / cols;
      const base = .535 + .423 * z + .02 * Math.sin(13 * x - 4 * z - .7) + .034 * Math.sin(7 * x + 3 * z - .45);
      const y = H * (base - crest(x) - left(x) - right(x) - near(x) - fold(x));
      line[i] = y;
      if (y > skyline[i]) {
        visible = false;
        continue;
      }
      if (visible) g.lineTo(x * W, y);
      else g.moveTo(x * W, y);
      visible = true;
    }
    g.globalAlpha = brightness * (j % 5 === 0 ? .6 : .14 + .22 * band);
    g.lineWidth = j % 5 === 0 ? .72 : .48;
    g.stroke();

    // Increase the projected grid spacing toward the camera. Compensate for
    // fewer samples on small screens with slightly larger points.
    const step = (2.75 + 2.22 * z) * (compact ? 1.16 : 1);
    for (let x = (W * .59 + z * 91) % step; x < W; x += step) {
      const q = x / W * cols;
      const i = Math.floor(q);
      const y = line[i] + (line[i + 1] - line[i]) * (q - i);
      if (y > skyline[i] + (skyline[i + 1] - skyline[i]) * (q - i)) continue;
      const spark = random();
      const r = (.46 + .72 * z + .18 * band + .14 * random()) * (compact ? 1.2 : 1);
      g.globalAlpha = Math.min(1, brightness * (.68 + .5 * random()) + .21 * (1 - y / H));
      dot(x, y, r);
      if (spark > .996) {
        g.globalAlpha = .18;
        dot(x, y, r * 2.5);
        g.fillStyle = dark ? '#eeffff' : '#213796';
        g.globalAlpha = .93;
        dot(x, y, r * 1.36);
        g.fillStyle = spectrum;
      }
    }
    for (let i = 0; i <= cols; i++) skyline[i] = Math.min(skyline[i], line[i]);
  }

  // Exponential falloff keeps most scattered samples close to the ridgeline.
  for (let k = 0; k < (compact ? 650 : 1080); k++) {
    const i = Math.floor(random() * cols);
    const x = i * W / cols;
    const y = skyline[i] + 4 + Math.log(1 - random()) * (k % 5 ? 14 : 74);
    const r = .23 + .71 * random() ** 2;
    if (y < 0) continue;
    g.globalAlpha = (.21 + random() * .54) * (dark ? 1 : .8);
    dot(x, y, r);
    if (k % 43 === 0) {
      g.globalAlpha = .19;
      dot(x, y, r * 3.6);
      g.globalAlpha = .94;
      dot(x, y, r * 1.9);
    }
  }

  g.globalAlpha = 1;
  g.globalCompositeOperation = 'destination-in';
  const fade = (gradient: CanvasGradient, stops: [number, number][]) => {
    for (const [t, opacity] of stops) gradient.addColorStop(t, `rgba(0,0,0,${opacity})`);
    g.fillStyle = gradient;
    g.fillRect(0, 0, W, H);
  };
  fade(g.createLinearGradient(0, 0, W, 0), [[0, 0], [.06, .025], [.15, .27], [.245, .76], [.315, 1]]);
  fade(g.createLinearGradient(0, 0, 0, H), [[0, 0], [.105, 1], [.70, 1], [.82, .65], [.94, .09], [1, 0]]);
  g.globalCompositeOperation = 'source-over';
}

export default function ProbabilitySurface({ container }: { container: RefObject<HTMLElement | null> }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const hero = container.current;
    if (!canvas || !hero) return;

    const root = document.documentElement;
    const mobile = matchMedia('(max-width: 760px)');
    const motion = matchMedia('(prefers-reduced-motion: no-preference) and (pointer: fine)');
    let inView = false;
    let frame = 0;
    let lastPaint = '';
    let x = 0;
    let y = 0;

    const paint = () => {
      frame = 0;
      const dark = root.dataset.theme === 'dark';
      const key = [canvas.clientWidth, canvas.clientHeight, devicePixelRatio, dark, mobile.matches].join('/');
      if (key !== lastPaint) {
        drawWave(canvas, dark, mobile.matches);
        lastPaint = key;
      }
      canvas.style.transform = x || y
        ? `perspective(1100px) rotateX(${-y}deg) rotateY(${x}deg) scale(1.009)`
        : '';
    };

    const schedule = () => {
      if (inView && !document.hidden && !frame) frame = requestAnimationFrame(paint);
    };
    const reset = () => {
      x = y = 0;
      schedule();
    };
    const move = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      const rect = hero.getBoundingClientRect();
      x = ((event.clientX - rect.left) / rect.width - .5) * 1.4;
      y = ((event.clientY - rect.top) / rect.height - .5) * 2;
      schedule();
    };
    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      hero.removeEventListener('pointermove', move);
      hero.removeEventListener('pointerleave', reset);
      canvas.removeAttribute('data-active');
    };
    const sync = () => {
      stop();
      if (!inView || document.hidden) return;
      if (!mobile.matches && motion.matches) {
        canvas.dataset.active = '';
        hero.addEventListener('pointermove', move);
        hero.addEventListener('pointerleave', reset);
      }
      reset();
    };

    const visibility = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      sync();
    });
    const size = new ResizeObserver(schedule);
    const theme = new MutationObserver(schedule);
    visibility.observe(canvas);
    size.observe(canvas);
    theme.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    document.addEventListener('visibilitychange', sync);
    motion.addEventListener('change', sync);
    mobile.addEventListener('change', sync);
    return () => {
      stop();
      visibility.disconnect();
      size.disconnect();
      theme.disconnect();
      document.removeEventListener('visibilitychange', sync);
      motion.removeEventListener('change', sync);
      mobile.removeEventListener('change', sync);
    };
  }, [container]);

  return (
    <div className={styles.art} aria-hidden="true">
      <canvas ref={ref} />
    </div>
  );
}
