import { StateCreator } from 'zustand';
import { TimelineState, TimelineControls, TimeDisplayOptions } from '@/store/types/timeline';

export interface TimelineSlice {
  // State
  timeline: TimelineState;
  displayOptions: TimeDisplayOptions;
  
  // Actions
  setCurrentHour: (hour: number) => void;
  setRange: (start: number, end: number) => void;
  setMode: (mode: TimelineState['mode']) => void;
  setPlaybackSpeed: (speed: number) => void;
  toggleLoop: () => void;
  
  // Playback controls
  play: () => void;
  pause: () => void;
  stop: () => void;
  stepForward: () => void;
  stepBackward: () => void;
  goToStart: () => void;
  goToEnd: () => void;
  
  // Display options
  setDisplayFormat: (format: TimeDisplayOptions['format']) => void;
  setTimezone: (timezone: string) => void;
}

const defaultTimelineState: TimelineState = {
  mode: 'single',
  currentHour: 0,
  rangeStart: 0,
  rangeEnd: 24,
  totalHours: 24 * 30, // 30 days
  isPlaying: false,
  playbackSpeed: 500, // milliseconds
  loop: false,
  step: 1
};

const defaultDisplayOptions: TimeDisplayOptions = {
  format: 'relative',
  timezone: 'auto',
  showSeconds: false,
  showMilliseconds: false
};

export const timelineSlice: StateCreator<
  TimelineSlice,
  [["zustand/immer", never]],
  [],
  TimelineSlice
> = (set, get) => ({
  // Initial state
  timeline: defaultTimelineState,
  displayOptions: defaultDisplayOptions,

  // Set current hour
  setCurrentHour: (hour: number) => {
    set(state => {
      const clampedHour = Math.max(0, Math.min(hour, state.timeline.totalHours - 1));
      state.timeline.currentHour = clampedHour;
    });
  },

  // Set time range
  setRange: (start: number, end: number) => {
    set(state => {
      const totalHours = state.timeline.totalHours;
      const clampedStart = Math.max(0, Math.min(start, totalHours - 1));
      const clampedEnd = Math.max(clampedStart + 1, Math.min(end, totalHours));
      
      state.timeline.rangeStart = clampedStart;
      state.timeline.rangeEnd = clampedEnd;
      
      // Ensure current hour is within range
      if (state.timeline.currentHour < clampedStart || state.timeline.currentHour >= clampedEnd) {
        state.timeline.currentHour = clampedStart;
      }
    });
  },

  // Set timeline mode
  setMode: (mode: TimelineState['mode']) => {
    set(state => {
      state.timeline.mode = mode;
      if (mode === 'single') {
        // Ensure current hour is valid for single mode
        state.timeline.currentHour = Math.max(0, Math.min(state.timeline.currentHour, state.timeline.totalHours - 1));
      }
    });
  },

  // Set playback speed
  setPlaybackSpeed: (speed: number) => {
    set(state => {
      state.timeline.playbackSpeed = Math.max(50, Math.min(speed, 5000)); // 50ms to 5s
    });
  },

  // Toggle loop mode
  toggleLoop: () => {
    set(state => {
      state.timeline.loop = !state.timeline.loop;
    });
  },

  // Playback controls
  play: () => {
    set(state => {
      state.timeline.isPlaying = true;
    });
  },

  pause: () => {
    set(state => {
      state.timeline.isPlaying = false;
    });
  },

  stop: () => {
    set(state => {
      state.timeline.isPlaying = false;
      state.timeline.currentHour = state.timeline.mode === 'range' ? state.timeline.rangeStart : 0;
    });
  },

  stepForward: () => {
    const state = get();
    const nextHour = state.timeline.currentHour + state.timeline.step;
    const maxHour = state.timeline.mode === 'range' ? state.timeline.rangeEnd - 1 : state.timeline.totalHours - 1;
    
    if (nextHour <= maxHour) {
      get().setCurrentHour(nextHour);
    } else if (state.timeline.loop) {
      const startHour = state.timeline.mode === 'range' ? state.timeline.rangeStart : 0;
      get().setCurrentHour(startHour);
    }
  },

  stepBackward: () => {
    const state = get();
    const prevHour = state.timeline.currentHour - state.timeline.step;
    const minHour = state.timeline.mode === 'range' ? state.timeline.rangeStart : 0;
    
    if (prevHour >= minHour) {
      get().setCurrentHour(prevHour);
    } else if (state.timeline.loop) {
      const endHour = state.timeline.mode === 'range' ? state.timeline.rangeEnd - 1 : state.timeline.totalHours - 1;
      get().setCurrentHour(endHour);
    }
  },

  goToStart: () => {
    const state = get();
    const startHour = state.timeline.mode === 'range' ? state.timeline.rangeStart : 0;
    get().setCurrentHour(startHour);
  },

  goToEnd: () => {
    const state = get();
    const endHour = state.timeline.mode === 'range' ? state.timeline.rangeEnd - 1 : state.timeline.totalHours - 1;
    get().setCurrentHour(endHour);
  },

  // Display options
  setDisplayFormat: (format: TimeDisplayOptions['format']) => {
    set(state => {
      state.displayOptions.format = format;
    });
  },

  setTimezone: (timezone: string) => {
    set(state => {
      state.displayOptions.timezone = timezone;
    });
  }
});
