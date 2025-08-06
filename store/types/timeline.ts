export type TimelineMode = 'single' | 'range' | 'animation';

export interface TimelineState {
  mode: TimelineMode;
  currentHour: number;
  rangeStart: number;
  rangeEnd: number;
  totalHours: number;
  isPlaying: boolean;
  playbackSpeed: number; // milliseconds between steps
  loop: boolean;
  step: number; // hour increment for each step
}

export interface TimelineControls {
  play: () => void;
  pause: () => void;
  stop: () => void;
  goToHour: (hour: number) => void;
  setRange: (start: number, end: number) => void;
  setMode: (mode: TimelineMode) => void;
  setSpeed: (speed: number) => void;
  toggleLoop: () => void;
}

export interface TimeDisplayOptions {
  format: 'relative' | 'absolute' | 'duration';
  timezone: string;
  showSeconds: boolean;
  showMilliseconds: boolean;
}