export type BaseIconKind =
  | 'tree'
  | 'stocking'
  | 'gift'
  | 'candy'
  | 'bell'
  | 'ball'
  | 'star'
  | 'candle'
  | 'mitten'
  | 'hat'
  | 'cookie';

export type IconKind = BaseIconKind | 'lights' | 'scene';

export interface DoorLayout {
  day: number;
  col: number;
  row: number;
  colSpan: number;
  rowSpan: number;
  icon: IconKind;
}

export interface FontOption {
  family: string;
  label: string;
  isGothic?: boolean;
}

export interface InkOption {
  color: string;
  label: string;
}

export interface DoorClaim {
  id: string;
  door: number;
  at: number;
  edited: number;
  mine: boolean;
}

export interface MessageNote {
  id: string;
  door: number;
  text: string;
  name: string;
  ink: string;
  font: string;
}

export interface SaveMessageInput {
  door: number;
  text: string;
  name: string;
  ink: string;
  font: string;
}

/**
 * Modal target:
 * - `1..24`: specific advent door
 * - `0`: gift tag (선물 꼬리표)
 * - `-1`: all messages list (모든 메시지)
 * - `null`: closed
 */
export type ModalTarget = number | null;
