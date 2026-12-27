import { useState } from 'react';
import { thoracicProjection } from '../utils/exerciseKinematics';
import type { Pt } from './anatomyRenderer';

export function ThoracicMotion({
  blend,
  staticView = false,
  playing,
  onTogglePlay,
}: {
  blend: number;
  staticView?: boolean;
  playing: boolean;
  onTogglePlay?: () => void;
}) {
  const [view, setView] = useState<'front' | 'oblique'>('front');
  // Seated rotation matches the written exercise. Pelvis stays still; ribs, arms and gaze rotate.
  const Frame = staticView ? 'div' : 'button';
  const yaw = -0.55 + blend * 1.1;
  const p = (x: number, y: number, z = 0) =>
    thoracicProjection(x, y, z, yaw, view);
  const ls = p(-27, 83),
    rs = p(27, 83),
    le = p(-35, 115, 5),
    re = p(35, 115, 5);
  const lw = p(18, 94, 13),
    rw = p(-18, 94, 13),
    head = p(0, 57),
    nose = p(0, 59, 14);
  const points = (ps: Pt[]) => ps.map((x) => x.join(',')).join(' ');
  return (
    <div className="h-full w-full">
      {!staticView && (
        <div
          className="absolute left-2 top-2 z-10 flex gap-1"
          role="group"
          aria-label="Camera view"
        >
          {(['front', 'oblique'] as const).map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={view === v}
              className="rounded bg-white px-2 py-1 text-xs text-slate-900"
              onClick={() => setView(v)}
            >
              {v === 'front' ? 'Front' : 'Oblique'}
            </button>
          ))}
        </div>
      )}
      <Frame
        type={staticView ? undefined : 'button'}
        onClick={staticView ? undefined : onTogglePlay}
        aria-label={
          staticView
            ? undefined
            : playing
              ? 'Pause seated thoracic rotation'
              : 'Play seated thoracic rotation'
        }
        className="block h-full w-full"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 320 220"
          role="img"
          aria-label="Seated thoracic rotation: ribcage, crossed arms and gaze turn while the pelvis stays still"
          className="h-full w-full"
        >
          <rect
            width="320"
            height="220"
            fill={staticView ? '#F7F8F4' : '#f5efe4'}
          />
          <ellipse cx="160" cy="204" rx="65" ry="6" fill="#d3cbbb" />
          <path
            d="M115 150 H205 M122 150 V198 M198 150 V198"
            stroke="#8d7965"
            strokeWidth="6"
            fill="none"
          />
          <path
            d="M145 144 L122 165 L130 197 M175 144 L198 165 L190 197"
            stroke={staticView ? '#527F82' : '#223044'}
            strokeWidth="17"
            strokeLinecap="round"
            fill="none"
          />
          <polygon
            points={points([ls, rs, [178, 145], [142, 145]])}
            fill={staticView ? '#D6AD91' : '#d96b43'}
            stroke="#9c4b31"
            strokeWidth="1.5"
          />
          <path
            d={`M${points([p(0, 83)])} L${points([head])}`}
            stroke="#cf916b"
            strokeWidth="12"
          />
          <circle cx={head[0]} cy={head[1]} r="15" fill="#cf916b" />
          <circle cx={nose[0]} cy={nose[1]} r="3" fill="#6d4834" />
          {[
            [ls, le, lw],
            [rs, re, rw],
          ].map((arm, i) => (
            <polyline
              key={i}
              points={points(arm)}
              fill="none"
              stroke={i ? '#d99a73' : '#be7f59'}
              strokeWidth="10"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}
          <path
            d="M142 145 H178"
            stroke={staticView ? '#527F82' : '#223044'}
            strokeWidth="8"
            strokeLinecap="round"
          />
          {!staticView && (
            <text
              x="160"
              y="24"
              textAnchor="middle"
              fontSize="9"
              fill="#344155"
            >
              Seated · pelvis stable · rotate within comfort
            </text>
          )}
          {!staticView && (
            <text
              x="160"
              y="218"
              textAnchor="middle"
              fontSize="8"
              fill="#344155"
            >
              Schematic — awaiting qualified coach review
            </text>
          )}
        </svg>
      </Frame>
    </div>
  );
}
