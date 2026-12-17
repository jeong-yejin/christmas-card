import type React from 'react';
import type { BaseIconKind, IconKind } from '../types';

const STROKE_GROUP_PROPS: React.SVGProps<SVGGElement> = {
  stroke: '#3a1214',
  strokeWidth: 1.8,
  strokeLinejoin: 'round',
  strokeLinecap: 'round',
};

function BaseIconShapes({ kind }: { kind: BaseIconKind }) {
  switch (kind) {
    case 'tree':
      return (
        <>
          <path
            d="M24 6 L35 19 H30 L38 29 H31 L40 40 H8 L17 29 H10 L18 19 H13 Z"
            fill="#2bb35a"
          />
          <rect x="21" y="40" width="6" height="6" fill="#6b3a22" />
          <path
            d="M24 2l2 4 4.5.6-3.2 3 .8 4.4L24 12l-4.1 2 .8-4.4-3.2-3L22 6z"
            fill="#ffd23f"
          />
          <circle cx="20" cy="25" r="1.8" fill="#ffd23f" />
          <circle cx="28" cy="33" r="1.8" fill="#e3303b" />
        </>
      );
    case 'stocking':
      return (
        <>
          <path
            d="M17 11h14v17c0 7-4 13-12 13h-4a6.5 6.5 0 0 1 0-13h2z"
            fill="#f2577c"
          />
          <rect x="15" y="6" width="18" height="8" rx="2" fill="#fff" />
        </>
      );
    case 'gift':
      return (
        <>
          <rect x="9" y="21" width="30" height="21" fill="#ffd23f" />
          <rect x="7" y="15" width="34" height="7" fill="#ffd23f" />
          <rect x="21" y="15" width="6" height="27" fill="#e3303b" />
          <path
            d="M24 15c-4-7-12-7-11-2 1 3 7 3 11 2zm0 0c4-7 12-7 11-2-1 3-7 3-11 2z"
            fill="#e3303b"
          />
        </>
      );
    case 'candy':
      return (
        <>
          <path
            d="M19 43V16a6.5 6.5 0 0 1 13 0v4"
            fill="none"
            stroke="#3a1214"
            strokeWidth="8"
          />
          <path
            d="M19 43V16a6.5 6.5 0 0 1 13 0v4"
            fill="none"
            stroke="#fff"
            strokeWidth="5"
          />
          <path
            d="M19 43V16a6.5 6.5 0 0 1 13 0v4"
            fill="none"
            stroke="#e3303b"
            strokeWidth="5"
            strokeDasharray="3.5 3.5"
            strokeLinecap="butt"
          />
        </>
      );
    case 'bell':
      return (
        <>
          <path
            d="M24 9c-7 0-11 6-11 13v8l-4 6h30l-4-6v-8c0-7-4-13-11-13z"
            fill="#ffd23f"
          />
          <circle cx="24" cy="39" r="3.5" fill="#e3303b" />
          <path
            d="M19 7c2-3 8-3 10 0"
            fill="none"
            stroke="#2bb35a"
            strokeWidth="3"
          />
        </>
      );
    case 'ball':
      return (
        <>
          <circle cx="24" cy="28" r="14" fill="#e3303b" />
          <path d="M10.4 25h27.2v6H10.4z" fill="#ffd23f" />
          <rect x="20" y="10" width="8" height="5" fill="#ffd23f" />
          <circle cx="17" cy="28" r="1.2" fill="#3a1214" />
          <circle cx="24" cy="28" r="1.2" fill="#3a1214" />
          <circle cx="31" cy="28" r="1.2" fill="#3a1214" />
        </>
      );
    case 'star':
      return (
        <path
          d="M24 5l5.6 11.6 12.7 1.7-9.3 8.8 2.3 12.6L24 33.6l-11.3 6.1 2.3-12.6-9.3-8.8 12.7-1.7z"
          fill="#ffd23f"
        />
      );
    case 'candle':
      return (
        <>
          <rect x="18" y="18" width="12" height="23" fill="#2bb35a" />
          <path
            d="M24 5c3 4 4.5 6.5 4.5 8.5a4.5 4.5 0 0 1-9 0c0-2 1.5-4.5 4.5-8.5z"
            fill="#ffb02e"
          />
          <rect x="11" y="40" width="26" height="5" rx="2.5" fill="#ffd23f" />
        </>
      );
    case 'mitten':
      return (
        <>
          <path
            d="M15 39V19a9 9 0 0 1 17-4l5 7c2 3-2 6-5 3v14z"
            fill="#2bb35a"
          />
          <rect x="13" y="37" width="22" height="7" rx="2" fill="#fff" />
        </>
      );
    case 'hat':
      return (
        <>
          <path
            d="M9 36C12 20 20 11 30 12c5 1 7 7 6 13l-5 11z"
            fill="#e3303b"
          />
          <circle cx="36" cy="27" r="4.5" fill="#fff" />
          <rect x="6" y="34" width="32" height="8" rx="4" fill="#fff" />
        </>
      );
    case 'cookie':
      return (
        <>
          <circle cx="24" cy="12" r="6.5" fill="#c9823f" />
          <path
            d="M14 20h20l7 6-7 4v4l4 9h-8l-6-7-6 7h-8l4-9v-4l-7-4z"
            fill="#c9823f"
          />
          <circle cx="24" cy="25" r="1.6" fill="#fff" />
          <circle cx="24" cy="31" r="1.6" fill="#fff" />
          <circle cx="22" cy="11" r="1" fill="#3a1214" />
          <circle cx="26" cy="11" r="1" fill="#3a1214" />
        </>
      );
  }
}

const LIGHT_BULB_COLORS = [
  '#2bb35a',
  '#ffd23f',
  '#e3303b',
  '#f2577c',
  '#ffd23f',
  '#2bb35a',
];

const SCENE_GARLAND_COLORS = [
  '#ffd23f',
  '#e3303b',
  '#ffd23f',
  '#2bb35a',
  '#ffd23f',
];

const SCENE_ITEMS: Array<{
  x: number;
  y: number;
  scale: number;
  kind: BaseIconKind;
}> = [
  { x: 4, y: 16, scale: 0.62, kind: 'stocking' },
  { x: 62, y: 14, scale: 0.62, kind: 'stocking' },
  { x: 36, y: 26, scale: 0.7, kind: 'candy' },
  { x: 2, y: 54, scale: 0.85, kind: 'gift' },
  { x: 46, y: 40, scale: 1.1, kind: 'gift' },
  { x: 30, y: 72, scale: 0.55, kind: 'hat' },
  { x: 56, y: 80, scale: 0.4, kind: 'bell' },
  { x: 74, y: 78, scale: 0.45, kind: 'ball' },
];

export function DoorIcon({ kind }: { kind: IconKind }) {
  if (kind === 'lights') {
    return (
      <svg viewBox="0 0 120 34" aria-hidden="true">
        <g {...STROKE_GROUP_PROPS}>
          <path d="M2 8Q30 22 60 12T118 10" fill="none" />
          {LIGHT_BULB_COLORS.map((color, index) => {
            const x = 12 + index * 19;
            const y = index % 2 ? 16 : 12;
            return (
              <g key={index}>
                <rect x={x - 3} y={y - 2} width="6" height="5" fill="#ffd23f" />
                <ellipse cx={x} cy={y + 10} rx="6.5" ry="8" fill={color} />
              </g>
            );
          })}
        </g>
      </svg>
    );
  }

  if (kind === 'scene') {
    return (
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <g {...STROKE_GROUP_PROPS}>
          <path d="M2 10Q50 30 98 10" fill="none" />
          {SCENE_GARLAND_COLORS.map((color, index) => (
            <circle
              key={index}
              cx={14 + index * 18}
              cy={15 + (index % 2 ? 4 : 0)}
              r="4"
              fill={color}
            />
          ))}
          {SCENE_ITEMS.map((item, index) => (
            <g
              key={index}
              transform={`translate(${item.x} ${item.y}) scale(${item.scale})`}
            >
              <BaseIconShapes kind={item.kind} />
            </g>
          ))}
        </g>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <g {...STROKE_GROUP_PROPS}>
        <BaseIconShapes kind={kind} />
      </g>
    </svg>
  );
}

export function SparkIcon() {
  return (
    <svg className="sp" viewBox="0 0 20 20" aria-hidden="true">
      <path d="M9 0h2v7.6l5.4-5.4 1.4 1.4L12.4 9H20v2h-7.6l5.4 5.4-1.4 1.4L11 12.4V20H9v-7.6l-5.4 5.4-1.4-1.4L7.6 11H0V9h7.6L2.2 3.6l1.4-1.4L9 7.6z" />
    </svg>
  );
}
