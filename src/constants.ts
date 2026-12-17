import type { DoorLayout, FontOption, InkOption, MessageNote } from './types';

export const DOOR_LAYOUTS: DoorLayout[] = [
  { day: 6, col: 1, row: 1, colSpan: 1, rowSpan: 2, icon: 'tree' },
  { day: 13, col: 2, row: 1, colSpan: 1, rowSpan: 1, icon: 'ball' },
  { day: 2, col: 3, row: 1, colSpan: 1, rowSpan: 1, icon: 'star' },
  { day: 19, col: 4, row: 1, colSpan: 1, rowSpan: 1, icon: 'bell' },
  { day: 9, col: 5, row: 1, colSpan: 1, rowSpan: 1, icon: 'mitten' },
  { day: 15, col: 6, row: 1, colSpan: 1, rowSpan: 2, icon: 'candle' },
  { day: 21, col: 2, row: 2, colSpan: 1, rowSpan: 1, icon: 'cookie' },
  { day: 4, col: 5, row: 2, colSpan: 1, rowSpan: 1, icon: 'hat' },
  { day: 24, col: 3, row: 2, colSpan: 2, rowSpan: 3, icon: 'scene' },
  { day: 11, col: 2, row: 3, colSpan: 1, rowSpan: 1, icon: 'candy' },
  { day: 17, col: 5, row: 3, colSpan: 1, rowSpan: 1, icon: 'gift' },
  { day: 1, col: 1, row: 3, colSpan: 1, rowSpan: 2, icon: 'stocking' },
  { day: 22, col: 6, row: 3, colSpan: 1, rowSpan: 2, icon: 'tree' },
  { day: 8, col: 2, row: 4, colSpan: 1, rowSpan: 1, icon: 'star' },
  { day: 14, col: 5, row: 4, colSpan: 1, rowSpan: 1, icon: 'ball' },
  { day: 3, col: 1, row: 5, colSpan: 2, rowSpan: 1, icon: 'gift' },
  { day: 20, col: 3, row: 5, colSpan: 1, rowSpan: 1, icon: 'bell' },
  { day: 10, col: 4, row: 5, colSpan: 1, rowSpan: 1, icon: 'cookie' },
  { day: 16, col: 5, row: 5, colSpan: 2, rowSpan: 1, icon: 'candy' },
  { day: 5, col: 1, row: 6, colSpan: 1, rowSpan: 2, icon: 'candle' },
  { day: 23, col: 2, row: 6, colSpan: 2, rowSpan: 1, icon: 'hat' },
  { day: 12, col: 4, row: 6, colSpan: 2, rowSpan: 1, icon: 'stocking' },
  { day: 18, col: 6, row: 6, colSpan: 1, rowSpan: 2, icon: 'mitten' },
  { day: 7, col: 2, row: 7, colSpan: 4, rowSpan: 1, icon: 'lights' },
];

export const SHADES = ['#e3303b', '#d42430', '#ef4752', '#cc1f2b', '#e8393f'];

export const FONTS: FontOption[] = [
  { family: 'Gaegu', label: '개구' },
  { family: 'Nanum Pen Script', label: '나눔펜' },
  { family: 'Gamja Flower', label: '감자꽃' },
  { family: 'Hi Melody', label: '하이멜로디' },
  { family: 'Poor Story', label: '푸어스토리' },
  { family: 'Single Day', label: '싱글데이' },
  { family: 'Cute Font', label: '귀여운체' },
  { family: 'Nanum Brush Script', label: '나눔붓' },
  { family: 'Dokdo', label: '독도' },
  { family: 'East Sea Dokdo', label: '동해독도' },
  { family: 'Yeon Sung', label: '연성' },
  { family: 'Pretendard Variable', label: '프리텐다드', isGothic: true },
  { family: 'Nanum Gothic', label: '나눔고딕', isGothic: true },
  { family: 'IBM Plex Sans KR', label: 'IBM 플렉스', isGothic: true },
];

export const INKS: InkOption[] = [
  { color: '#26305e', label: '남색' },
  { color: '#c8202e', label: '빨강' },
  { color: '#11743f', label: '초록' },
  { color: '#7a3a14', label: '갈색' },
];

export const INK_COLORS = INKS.map((item) => item.color);

export const isGothicFont = (fontFamily: string): boolean =>
  Boolean(FONTS.find((item) => item.family === fontFamily)?.isGothic);

export const getFontFamily = (fontFamily: string): string =>
  `'${fontFamily}',${isGothicFont(fontFamily) ? 'Pretendard,system-ui,sans-serif' : 'cursive'}`;

export const getFormFontSize = (fontFamily: string): string | undefined =>
  isGothicFont(fontFamily) ? '18px' : undefined;

export const getTodayAdventDay = (): number => {
  const now = new Date();
  return now.getMonth() === 11 && now.getDate() <= 24 ? now.getDate() : 0;
};

export interface RawMessageRow {
  id: string;
  door: number | string | null;
  text: string | null;
  name: string | null;
  ink: string | null;
  font: string | null;
}

export const cleanNote = (row: RawMessageRow): MessageNote => ({
  id: row.id,
  door: Number(row.door) || 0,
  text: String(row.text || '').slice(0, 240),
  name: String(row.name || '').slice(0, 24),
  ink: row.ink && INK_COLORS.includes(row.ink) ? row.ink : INK_COLORS[0],
  font:
    row.font && FONTS.some((item) => item.family === row.font)
      ? row.font
      : FONTS[0].family,
});
