'use client';
// The game's pixel art: SVG sprites, and the career wheel drawn pixel by pixel on a canvas.
import { useEffect, useRef, type CSSProperties } from 'react';
import type { SpinQuestion } from '@/lib/types';
import { wheelSegments } from '@/lib/wheel';

export function PixelBall({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" shapeRendering="crispEdges" aria-hidden="true">
      <path d="M5 0h6v1h2v2h2v2h1v6h-1v2h-2v2h-2v1H5v-1H3v-2H1v-2H0V5h1V3h2V1h2Z" fill="#eaf1e4" />
      <path d="M6 5h4v1h1v4h-1v1H6v-1H5V6h1ZM5 0h6v2H9v1H7V2H5ZM0 5h2v2h1v2H2v2H0ZM14 5h2v6h-2V9h-1V7h1ZM5 14h2v-1h2v1h2v2H5Z" fill="#0a1320" />
      <path d="M3 2h2v1H4v2H2V3h1ZM11 2h2v1h1v2h-2V3h-1ZM2 11h2v2h1v1H3v-1H2ZM12 11h2v2h-1v1h-2v-1h1Z" fill="#93a29a" />
    </svg>
  );
}

const KIT_COLORS: Record<string, string> = { lime: '#c5f46d', blue: '#69c9ff', rose: '#ff8ba8', gold: '#ffd86a' };

export function Jersey({ kit = 'lime', size = 120 }: { kit?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" shapeRendering="crispEdges" role="img" aria-label={`${kit} number seven jersey`}>
      <path d="M20 8h8v4h8V8h8v4h4v4h4v4h4v12H44v24H20V32H8V20h4v-4h4v-4h4Z" fill="#070c15" transform="translate(0 3)" />
      <path d="M20 8h8v4h8V8h8v4h4v4h4v4h4v12H44v24H20V32H8V20h4v-4h4v-4h4Z" fill={KIT_COLORS[kit] || KIT_COLORS.lime} />
      <path d="M20 12h4v40h-4ZM40 12h4v40h-4M8 28h12v4H8ZM44 28h12v4H44Z" fill="#143d35" opacity=".45" />
      <path d="M28 8v4h8V8h4v8H24V8Z" fill="#10251c" />
      <path d="M28 24h12v4h-4v4h-4v4h-4v8h-4v-8h4v-4h4v-4h-4Z" fill="#11291d" />
      <path d="M44 12h4v4h4v4h4v4h-8v-4h-4ZM20 8h8v4h-8Z" fill="#f2ffca" opacity=".6" />
      <rect x="23" y="19" width="4" height="3" fill="#fffde6" />
    </svg>
  );
}

export function PixelHeart({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
      <path d="M2 2h4v2h4V2h4v2h2v6h-2v2h-2v2h-2v2H6v-2H4v-2H2v-2H0V4h2Z" fill="#ff8aa9" />
      <path d="M2 4h4v2H2Z" fill="#ffd1dd" />
    </svg>
  );
}

export function PixelTrophy({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
      <path d="M4 0h8v2h4v6h-4v2h-2v3h3v3H3v-3h3v-3H4V8H0V2h4ZM2 4v2h2V4Zm10 0v2h2V4Z" fill="#ffd86a" />
      <path d="M8 1h3v6H8ZM4 14h8v1H4Z" fill="#fff1b3" />
    </svg>
  );
}

type Rgb = [number, number, number];
const WHEEL_PIXELS = 128, WHEEL_CENTRE = 63.5, WHEEL_RADIUS = 63;

const lighten = (color: Rgb) => color.map((channel) => (channel + 255) >> 1) as Rgb;
const darken = (color: Rgb) => color.map((channel) => channel * 0.68 | 0) as Rgb;
const parseHex = (hex: string): Rgb => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];

/** One pixel of the wheel: a riveted gold rim around shaded slices. Angles are in degrees. */
function wheelPixel(radius: number, edgeDistance: number, fromStart: number, span: number, x: number, y: number, color: Rgb): Rgb {
  const checker = (x + y) % 2 === 0;
  if (radius > 61.4) return [123, 63, 18];
  if (radius > 55.5) return (x + y) % 5 ? [255, 217, 94] : [255, 241, 176];
  if (radius > 53.5) return [168, 98, 22];
  if (radius < 15) return [42, 36, 85];
  if (radius < 17) return [27, 21, 51];
  if (edgeDistance < Math.min(1.6, 42 / radius)) return [27, 21, 51];
  if (radius > 49.5) return darken(color);
  if (fromStart < span * 0.16 && checker) return lighten(color);
  if (fromStart > span * 0.84 && checker) return darken(color);
  return color;
}

function drawWheel(context: CanvasRenderingContext2D, options: SpinQuestion['options']) {
  const image = context.createImageData(WHEEL_PIXELS, WHEEL_PIXELS);
  const segments = wheelSegments(options), colors = options.map((option) => parseHex(option.color));
  for (let y = 0; y < WHEEL_PIXELS; y++) {
    for (let x = 0; x < WHEEL_PIXELS; x++) {
      const dx = x - WHEEL_CENTRE, dy = y - WHEEL_CENTRE, radius = Math.sqrt(dx * dx + dy * dy);
      if (radius > WHEEL_RADIUS) continue;
      // Clockwise from the pointer at the top, which rests on the middle of the first slice.
      const angle = (Math.atan2(dy, dx) * 180 / Math.PI + 90 + segments[0].offset + 360) % 360;
      const segment = segments.find((s) => angle < s.end && s.span > 0) || segments[segments.length - 1];
      const fromStart = angle - segment.start, edgeDistance = Math.min(fromStart, segment.end - angle);
      const pixel = wheelPixel(radius, edgeDistance, fromStart, segment.span, x, y, colors[segment.index]);
      image.data.set([...pixel, 255], (y * WHEEL_PIXELS + x) * 4);
    }
  }
  context.putImageData(image, 0, 0);
  context.fillStyle = '#fff7cf';
  for (let rivet = 0; rivet < 20; rivet++) {
    const angle = rivet * 18 * Math.PI / 180;
    context.fillRect(Math.round(62.5 + 57.5 * Math.cos(angle)), Math.round(62.5 + 57.5 * Math.sin(angle)), 3, 3);
  }
}

/** Shrinks a label to fit its slice, then cuts it with an ellipsis if it is still too long. */
function fitLabel(label: string, span: number) {
  const fontSize = Math.min(24, span * 0.55, Math.max(10, 100 / (label.length * 0.6)));
  const room = Math.floor(100 / (fontSize * 0.6));
  return { fontSize, text: label.length > room ? `${label.slice(0, room - 1)}…` : label };
}

type WheelProps = { question: SpinQuestion; rotation: number; spinning: boolean; onSpin: () => void; disabled: boolean; reduced: boolean; duration?: number };
export function Wheel({ question, rotation, spinning, onSpin, disabled, reduced, duration = 2200 }: WheelProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const context = canvas.current?.getContext('2d');
    if (context && question.options.length) drawWheel(context, question.options);
  }, [question]);

  return (
    <div className={`wheel-stage ${spinning ? 'is-spinning' : ''}`}>
      <svg className="pixel-pointer" width="30" height="24" viewBox="0 0 24 20" shapeRendering="crispEdges" aria-hidden="true">
        <path d="M0 0h24v4h-4v4h-4v4h-4v4H8v-4H4V8H0Z" fill="#ffe27a" />
        <path d="M4 0h16v3H4Z" fill="#fff2bf" />
      </svg>
      <div className="wheel-disc" style={{ transform: `rotate(${rotation}deg)`, transitionDuration: reduced ? '0.01s' : `${duration}ms` }}>
        <canvas width={WHEEL_PIXELS} height={WHEEL_PIXELS} ref={canvas} className="pixel-wheel" aria-hidden="true" />
        <svg viewBox="0 0 400 400" className="wheel-labels" role="img" aria-label={question.options.filter((option) => !option.blocked).map((option) => option.label).join(', ')}>
          {wheelSegments(question.options).filter((segment) => segment.span >= 7).map((segment) => {
            const option = question.options[segment.index], { fontSize, text } = fitLabel(option.label, segment.span);
            return <text key={option.id} transform={`rotate(${segment.mid - 90} 200 200)`} x="352" y="200" textAnchor="end" dominantBaseline="central" fontFamily="Pixelify Sans,monospace" fontSize={fontSize} fill="#1b1533">{text}</text>;
          })}
        </svg>
      </div>
      <button onClick={onSpin} disabled={disabled} className="wheel-center" aria-label="Spin career wheel"><PixelBall size={25} /><span>{spinning ? '...' : 'SPIN!'}</span></button>
    </div>
  );
}

type SpriteArt = { rows: string[]; palette: Record<string, string> };
type SpriteProps = SpriteArt & { className?: string; style?: CSSProperties; label?: string };
/** Small pixel sprites drawn from character grids: one letter per art pixel, "." is empty. */
export function Sprite({ rows, palette, className = '', style = {}, label = '' }: SpriteProps) {
  const rects = [];
  for (const [y, row] of rows.entries()) {
    for (let x = 0; x < row.length;) {
      const letter = row[x];
      let width = 1;
      while (row[x + width] === letter) width++;
      if (letter !== '.') rects.push(<rect key={`${x}-${y}`} x={x} y={y} width={width} height={1} fill={palette[letter]} />);
      x += width;
    }
  }
  return <svg className={className} style={style} viewBox={`0 0 ${rows[0].length} ${rows.length}`} shapeRendering="crispEdges" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>{rects}</svg>;
}

export const GLASSES: SpriteArt = {
  rows: [
    'kkkkkkkk....kkkkkkkk',
    'kbbbbbbkkkkkkbbbbbbk',
    'kbwbbbbk....kbwbbbbk',
    'kbbbbbbk....kbbbbbbk',
    '.kkkkkk......kkkkkk.',
  ],
  palette: { k: '#14101f', b: '#8cc8ff', w: '#ffffff' },
};
export const PAROL: SpriteArt = {
  rows: [
    '.....y.....',
    '....yry....',
    '...yrrry...',
    'yyyyrwryyyy',
    '.yrrrwrrry.',
    '..yrrrrry..',
    '..yrryrry..',
    '.yry...yry.',
    '.yy.....yy.',
    '...c.c.c...',
    '...c.c.c...',
    '..c..c..c..',
    '..m..m..m..',
  ],
  palette: { y: '#ffc83d', r: '#ea5f4d', w: '#fff1b3', c: '#ffd86a', m: '#d96aa8' },
};
