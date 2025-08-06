import React from 'react';
import { useDashboardStore } from '@/store/dashboardStore';
import { useWeatherAPI } from '@/hooks/useWeatherAPI';
import { cn } from '@/lib/utils';

export interface StatusBarProps {
  className?: string;
}

export function StatusBar({ className }: StatusBarProps) {
  const { 
    polygons,
    currentDataSourceId,
    dataSources,
    timeline,
    metrics,
    isLoadingWeather 
  } = useDashboardStore();

  const { isLoading: isAPILoading } = useWeatherAPI();
  
  const currentDataSource = dataSources.find(ds => ds.id === currentDataSourceId);
  const isLoading = isLoadingWeather || isAPILoading;

  return (
    <div className={cn(
      "bg-white border-t px-4 py-2 flex items-center justify-between text-xs text-muted-foreground",
      className
    )}>
      {/* Left Section - Data Status */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <span>Polygons: {polygons.length}</span>
        </div>
        
        <div className="w-px h-3 bg-border" />
        
        <div className="flex items-center gap-2">
          <span>Data Source: {currentDataSource?.name || 'None'}</span>
        </div>
        
        <div className="w-px h-3 bg-border" />
        
        <div className="flex items-center gap-2">
          <span>Timeline: {timeline.mode === 'single' ? 'Single Hour' : 'Range Mode'}</span>
        </div>
      </div>

      {/* Right Section - System Status */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <div className={cn(
            "w-2 h-2 rounded-full",
            isLoading ? "bg-orange-500 animate-pulse" : "bg-green-500"
          )} />
          <span>{isLoading ? 'Loading...' : 'Ready'}</span>
        </div>
        
        <div className="w-px h-3 bg-border" />
        
        <div className="flex items-center gap-2">
          <span>API Calls: {metrics.apiCallCount}</span>
        </div>
        
        <div className="w-px h-3 bg-border" />
        
        <div className="flex items-center gap-2">
          <span>Cache: {Math.round(metrics.cacheHitRate)}%</span>
        </div>
      </div>
    </div>
  );
}