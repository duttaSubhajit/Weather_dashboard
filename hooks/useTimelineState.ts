import { useCallback, useEffect, useRef, useMemo } from 'react';
import { useDashboardStore } from '@/store';
import { formatHourIndex, formatTimeRange, formatDuration } from '@/utils/format/time';

export interface UseTimelineStateOptions {
  autoPlay?: boolean;
  defaultSpeed?: number;
  enableKeyboardControls?: boolean;
}

export interface TimelineStateResult {
  // Current state
  currentHour: number;
  isPlaying: boolean;
  mode: 'single' | 'range' | 'animation';
  rangeStart: number;
  rangeEnd: number;
  playbackSpeed: number;
  loop: boolean;
  
  // Computed states
  currentTime: string;
  rangeTime: string;
  duration: string;
  progress: number; // 0-1
  remainingTime: string;
  
  // Controls
  play: () => void;
  pause: () => void;
  stop: () => void;
  toggle: () => void;
  stepForward: () => void;
  stepBackward: () => void;
  goToStart: () => void;
  goToEnd: () => void;
  setHour: (hour: number) => void;
  setRange: (start: number, end: number) => void;
  setMode: (mode: 'single' | 'range' | 'animation') => void;
  setSpeed: (speed: number) => void;
  toggleLoop: () => void;
  
  // Utility
  isAtStart: boolean;
  isAtEnd: boolean;
  canStepForward: boolean;
  canStepBackward: boolean;
}

export function useTimelineState(options: UseTimelineStateOptions = {}): TimelineStateResult {
  const { 
    autoPlay = false, 
    defaultSpeed = 500,
    enableKeyboardControls = true 
  } = options;

  const playIntervalRef = useRef<NodeJS.Timeout>();

  const {
    timeline,
    setCurrentHour,
    setRange,
    setMode,
    setPlaybackSpeed,
    toggleLoop,
    play: storePlay,
    pause: storePause,
    stop: storeStop,
    stepForward: storeStepForward,
    stepBackward: storeStepBackward,
    goToStart: storeGoToStart,
    goToEnd: storeGoToEnd
  } = useDashboardStore();

  // Computed states
  const currentTime = useMemo(() => 
    formatHourIndex(timeline.currentHour),
    [timeline.currentHour]
  );

  const rangeTime = useMemo(() => 
    formatTimeRange(timeline.rangeStart, timeline.rangeEnd),
    [timeline.rangeStart, timeline.rangeEnd]
  );

  const duration = useMemo(() => {
    const hours = timeline.mode === 'range' 
      ? timeline.rangeEnd - timeline.rangeStart 
      : timeline.totalHours;
    return formatDuration(hours);
  }, [timeline.mode, timeline.rangeStart, timeline.rangeEnd, timeline.totalHours]);

  const progress = useMemo(() => {
    if (timeline.mode === 'range') {
      const rangeSize = timeline.rangeEnd - timeline.rangeStart;
      const currentInRange = timeline.currentHour - timeline.rangeStart;
      return Math.max(0, Math.min(1, currentInRange / rangeSize));
    } else {
      return timeline.currentHour / (timeline.totalHours - 1);
    }
  }, [timeline.mode, timeline.currentHour, timeline.rangeStart, timeline.rangeEnd, timeline.totalHours]);

  const remainingTime = useMemo(() => {
    const endHour = timeline.mode === 'range' ? timeline.rangeEnd : timeline.totalHours;
    const remaining = endHour - timeline.currentHour;
    return formatDuration(remaining);
  }, [timeline.mode, timeline.currentHour, timeline.rangeEnd, timeline.totalHours]);

  // Computed flags
  const isAtStart = useMemo(() => {
    const startHour = timeline.mode === 'range' ? timeline.rangeStart : 0;
    return timeline.currentHour <= startHour;
  }, [timeline.mode, timeline.currentHour, timeline.rangeStart]);

  const isAtEnd = useMemo(() => {
    const endHour = timeline.mode === 'range' ? timeline.rangeEnd - 1 : timeline.totalHours - 1;
    return timeline.currentHour >= endHour;
  }, [timeline.mode, timeline.currentHour, timeline.rangeEnd, timeline.totalHours]);

  const canStepForward = !isAtEnd || timeline.loop;
  const canStepBackward = !isAtStart || timeline.loop;

  // Playback control functions
  const play = useCallback(() => {
    storePlay();
  }, [storePlay]);

  const pause = useCallback(() => {
    storePause();
  }, [storePause]);

  const stop = useCallback(() => {
    storeStop();
  }, [storeStop]);

  const toggle = useCallback(() => {
    if (timeline.isPlaying) {
      pause();
    } else {
      play();
    }
  }, [timeline.isPlaying, play, pause]);

  const stepForward = useCallback(() => {
    storeStepForward();
  }, [storeStepForward]);

  const stepBackward = useCallback(() => {
    storeStepBackward();
  }, [storeStepBackward]);

  const goToStart = useCallback(() => {
    storeGoToStart();
  }, [storeGoToStart]);

  const goToEnd = useCallback(() => {
    storeGoToEnd();
  }, [storeGoToEnd]);

  const setHour = useCallback((hour: number) => {
    setCurrentHour(hour);
  }, [setCurrentHour]);

  const setSpeed = useCallback((speed: number) => {
    setPlaybackSpeed(speed);
  }, [setPlaybackSpeed]);

  // Auto-play setup
  useEffect(() => {
    if (autoPlay && defaultSpeed) {
      setPlaybackSpeed(defaultSpeed);
      play();
    }
  }, [autoPlay, defaultSpeed, setPlaybackSpeed, play]);

  // Playback interval management
  useEffect(() => {
    if (timeline.isPlaying) {
      playIntervalRef.current = setInterval(() => {
        storeStepForward();
        
        // Auto-pause at end if not looping
        if (isAtEnd && !timeline.loop) {
          pause();
        }
      }, timeline.playbackSpeed);

      return () => {
        if (playIntervalRef.current) {
          clearInterval(playIntervalRef.current);
        }
      };
    }
  }, [timeline.isPlaying, timeline.playbackSpeed, timeline.loop, isAtEnd, storeStepForward, pause]);

  // Keyboard controls
  useEffect(() => {
    if (!enableKeyboardControls) return;

    const handleKeyPress = (event: KeyboardEvent) => {
      // Only handle keys when not in input fields
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) {
        return;
      }

      switch (event.code) {
        case 'Space':
          event.preventDefault();
          toggle();
          break;
        case 'ArrowLeft':
          event.preventDefault();
          stepBackward();
          break;
        case 'ArrowRight':
          event.preventDefault();
          stepForward();
          break;
        case 'Home':
          event.preventDefault();
          goToStart();
          break;
        case 'End':
          event.preventDefault();
          goToEnd();
          break;
        case 'KeyR':
          if (event.ctrlKey || event.metaKey) {
            event.preventDefault();
            stop();
          }
          break;
      }
    };

    document.addEventListener('keydown', handleKeyPress);
    return () => document.removeEventListener('keydown', handleKeyPress);
  }, [enableKeyboardControls, toggle, stepBackward, stepForward, goToStart, goToEnd, stop]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (playIntervalRef.current) {
        clearInterval(playIntervalRef.current);
      }
    };
  }, []);

  return {
    // Current state
    currentHour: timeline.currentHour,
    isPlaying: timeline.isPlaying,
    mode: timeline.mode,
    rangeStart: timeline.rangeStart,
    rangeEnd: timeline.rangeEnd,
    playbackSpeed: timeline.playbackSpeed,
    loop: timeline.loop,
    
    // Computed states
    currentTime,
    rangeTime,
    duration,
    progress,
    remainingTime,
    
    // Controls
    play,
    pause,
    stop,
    toggle,
    stepForward,
    stepBackward,
    goToStart,
    goToEnd,
    setHour,
    setRange,
    setMode,
    setSpeed,
    toggleLoop,
    
    // Utility
    isAtStart,
    isAtEnd,
    canStepForward,
    canStepBackward
  };
}