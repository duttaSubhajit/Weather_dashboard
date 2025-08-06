import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from '@/components/ui/tooltip';
import { Play, Pause, Square, SkipBack, SkipForward, RotateCcw, Settings } from 'lucide-react';
import { useTimelineState } from '@/hooks/useTimelineState';
import { cn } from '@/lib/utils';

export interface TimelineSliderProps {
  className?: string;
  showAdvancedControls?: boolean;
  showSpeedControl?: boolean;
}

export function TimelineSlider({ 
  className, 
  showAdvancedControls = true,
  showSpeedControl = true 
}: TimelineSliderProps) {
  const {
    currentHour,
    isPlaying,
    mode,
    rangeStart,
    rangeEnd,
    playbackSpeed,
    loop,
    currentTime,
    rangeTime,
    progress,
    isAtStart,
    isAtEnd,
    canStepForward,
    canStepBackward,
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
    toggleLoop
  } = useTimelineState();

  const speedOptions = [
    { value: 100, label: '4x' },
    { value: 200, label: '2x' },
    { value: 500, label: '1x' },
    { value: 1000, label: '0.5x' },
    { value: 2000, label: '0.25x' }
  ];

  return (
    <TooltipProvider>
      <Card className={cn("border-t rounded-none", className)}>
        <CardContent className="p-4 space-y-4">
          {/* Main Controls */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={goToStart}
                    disabled={isAtStart && !loop}
                  >
                    <SkipBack className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Go to start</TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={stepBackward}
                    disabled={!canStepBackward}
                  >
                    <SkipBack className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Step backward</TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant={isPlaying ? "destructive" : "default"}
                    size="icon"
                    onClick={toggle}
                  >
                    {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  </Button>
                </TooltipTrigger>
                <TooltipContent>{isPlaying ? 'Pause' : 'Play'}</TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={stepForward}
                    disabled={!canStepForward}
                  >
                    <SkipForward className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Step forward</TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={goToEnd}
                    disabled={isAtEnd && !loop}
                  >
                    <SkipForward className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Go to end</TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={stop}
                  >
                    <Square className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Stop</TooltipContent>
              </Tooltip>

              {showAdvancedControls && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant={loop ? "default" : "outline"}
                      size="icon"
                      onClick={toggleLoop}
                    >
                      <RotateCcw className="h-4 w-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Toggle loop</TooltipContent>
                </Tooltip>
              )}
            </div>

            {/* Mode Selection */}
            <div className="flex items-center gap-2">
              <div className="flex rounded-md border">
                <Button
                  variant={mode === 'single' ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => setMode('single')}
                  className="rounded-r-none"
                >
                  Single
                </Button>
                <Button
                  variant={mode === 'range' ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => setMode('range')}
                  className="rounded-none border-x-0"
                >
                  Range
                </Button>
                <Button
                  variant={mode === 'animation' ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => setMode('animation')}
                  className="rounded-l-none"
                >
                  Animation
                </Button>
              </div>
            </div>

            {/* Time Display */}
            <div className="text-sm font-mono text-muted-foreground min-w-[200px] text-right">
              {mode === 'single' ? currentTime : rangeTime}
            </div>
          </div>

          {/* Slider Controls */}
          {mode === 'single' ? (
            <div className="space-y-2">
              <Slider
                value={[currentHour]}
                onValueChange={([value]) => setHour(value)}
                max={719} // 30 days * 24 hours - 1
                min={0}
                step={1}
                className="w-full"
              />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Now</span>
                <span className="font-mono">{Math.round(progress * 100)}%</span>
                <span>30 days</span>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Start Time</label>
                <Slider
                  value={[rangeStart]}
                  onValueChange={([value]) => setRange(value, rangeEnd)}
                  max={rangeEnd - 1}
                  min={0}
                  step={1}
                  className="w-full"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">End Time</label>
                <Slider
                  value={[rangeEnd]}
                  onValueChange={([value]) => setRange(rangeStart, value)}
                  max={719}
                  min={rangeStart + 1}
                  step={1}
                  className="w-full"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Current Position</label>
                <Slider
                  value={[currentHour]}
                  onValueChange={([value]) => setHour(value)}
                  max={rangeEnd - 1}
                  min={rangeStart}
                  step={1}
                  className="w-full"
                />
              </div>
            </div>
          )}

          {/* Speed Control */}
          {showSpeedControl && showAdvancedControls && (
            <div className="flex items-center gap-4 pt-2 border-t">
              <span className="text-sm font-medium min-w-[80px]">Speed:</span>
              <div className="flex items-center gap-2 flex-1">
                {speedOptions.map((option) => (
                  <Button
                    key={option.value}
                    variant={playbackSpeed === option.value ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setSpeed(option.value)}
                    className="min-w-[60px]"
                  >
                    {option.label}
                  </Button>
                ))}
              </div>
              <div className="text-sm text-muted-foreground font-mono">
                {playbackSpeed}ms
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </TooltipProvider>
  );
}