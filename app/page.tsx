
'use client';

import React, { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Header } from '@/components/layout/Header';
import { StatusBar } from '@/components/layout/StatusBar';
import { InteractiveMap } from '@/components/map/InteractiveMap';
import { TimelineSlider } from '@/components/timeline/TimelineSlider';
import { Sidebar } from '@/components/sidebar/Sidebar';
import { useDashboardStore } from '@/store/dashboardStore';
import { usePolygonState } from '@/hooks/usePolygonState';
import { useTimelineState } from '@/hooks/useTimelineState';
import { useWeatherAPI } from '@/hooks/useWeatherAPI';
import { LoadingScreen } from '@/components/ui/loading-screen';
import { ErrorBoundary } from '@/components/ui/error-boundary';
import { NotificationContainer } from '@/components/ui/notifications';

// Dynamic import for Mapbox (if using Mapbox instead of mock map)
// const MapboxMap = dynamic(() => import('@/components/map/MapboxMap'), {
//   ssr: false,
//   loading: () => <div className="w-full h-full bg-gray-100 animate-pulse" />
// });

export default function DashboardPage() {
  const [isClient, setIsClient] = useState(false);
  const { isInitialized, initialize } = useDashboardStore();

  // Initialize client-side rendering
  useEffect(() => {
    setIsClient(true);
  }, []);

  // Initialize dashboard store
  useEffect(() => {
    if (isClient && !isInitialized) {
      initialize();
    }
  }, [isClient, isInitialized, initialize]);

  // Show loading screen until everything is initialized
  if (!isClient || !isInitialized) {
    return <LoadingScreen />;
  }

  return (
    <ErrorBoundary>
      <TooltipProvider delayDuration={300}>
        <DashboardContent />
        <NotificationContainer />
      </TooltipProvider>
    </ErrorBoundary>
  );
}

/**
 * Dashboard Content Component
 * Main layout and component orchestration
 */
function DashboardContent() {
  const { ui } = useDashboardStore();
  
  // Initialize hooks for side effects and data management
  usePolygonState({ enableAutoColor: true, enableAutoLabels: true });
  useTimelineState({ enableKeyboardControls: true });
  useWeatherAPI({ autoRefresh: true, refreshInterval: 60 });

  return (
    <div className="h-screen flex flex-col bg-gray-50">
      {/* Header */}
      <Header />

      {/* Main Content Area */}
      <div className="flex-1 flex overflow-hidden">
        {/* Map Container */}
        <div className="flex-1 flex flex-col">
          {/* Interactive Map */}
          <div className="flex-1 relative">
            <InteractiveMap
              showControls={true}
              showGrid={ui.preferences.showGrid}
              enableDrawing={true}
              className="w-full h-full"
            />
          </div>

          {/* Timeline Controls */}
          <TimelineSlider
            showAdvancedControls={true}
            showSpeedControl={true}
            className="border-t"
          />
        </div>

        {/* Sidebar */}
        <Sidebar className="flex-shrink-0" />
      </div>

      {/* Status Bar */}
      <StatusBar />
    </div>
  );
}
