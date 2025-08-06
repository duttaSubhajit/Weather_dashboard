import React from 'react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from '@/components/ui/tooltip';
import { 
  CloudRain, 
  Edit3, 
  Play, 
  Pause,
  Settings,
  HelpCircle,
  Download,
  Menu
} from 'lucide-react';
import { usePolygonState } from '@/hooks/usePolygonState';
import { useTimelineState } from '@/hooks/useTimelineState';
import { useDashboardStore } from '@/store/dashboardStore';
import { cn } from '@/lib/utils';

export interface HeaderProps {
  className?: string;
}

export function Header({ className }: HeaderProps) {
  const { 
    isDrawing, 
    startDrawing, 
    stopDrawing,
    polygonCount,
    exportSelected 
  } = usePolygonState();
  
  const { 
    isPlaying, 
    toggle: togglePlayback,
    currentTime 
  } = useTimelineState();

  const { 
    currentDataSourceId,
    dataSources,
    toggleSidebar,
    ui
  } = useDashboardStore();

  const currentDataSource = dataSources.find(ds => ds.id === currentDataSourceId);

  const handleExportAll = () => {
    const exportData = exportSelected();
    const blob = new Blob([exportData], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `weather-dashboard-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <TooltipProvider>
      <header className={cn("bg-white shadow-sm border-b", className)}>
        <div className="px-4 py-3">
          <div className="flex items-center justify-between">
            {/* Left Section - Brand and Status */}
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <CloudRain className="h-6 w-6 text-primary" />
                <div>
                  <h1 className="text-xl font-bold text-gray-800">Weather Dashboard</h1>
                  <p className="text-xs text-muted-foreground">
                    Real-time weather monitoring and analysis
                  </p>
                </div>
              </div>

              {/* Status Indicators */}
              <div className="hidden md:flex items-center gap-4 text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full" />
                  <span className="text-muted-foreground">
                    {polygonCount} region{polygonCount !== 1 ? 's' : ''}
                  </span>
                </div>
                
                {currentDataSource && (
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-blue-500 rounded-full" />
                    <span className="text-muted-foreground">
                      {currentDataSource.parameter.name}
                    </span>
                  </div>
                )}

                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-orange-500 rounded-full animate-pulse" />
                  <span className="text-muted-foreground font-mono text-xs">
                    {currentTime}
                  </span>
                </div>
              </div>
            </div>

            {/* Right Section - Controls */}
            <div className="flex items-center gap-2">
              {/* Mobile Menu */}
              <div className="md:hidden">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={toggleSidebar}
                >
                  <Menu className="h-4 w-4" />
                </Button>
              </div>

              {/* Main Controls */}
              <div className="hidden md:flex items-center gap-2">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant={isPlaying ? "default" : "outline"}
                      size="sm"
                      onClick={togglePlayback}
                    >
                      {isPlaying ? <Pause className="h-4 w-4 mr-1" /> : <Play className="h-4 w-4 mr-1" />}
                      {isPlaying ? 'Pause' : 'Play'}
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    {isPlaying ? 'Pause timeline' : 'Play timeline animation'}
                  </TooltipContent>
                </Tooltip>

                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant={isDrawing ? "destructive" : "default"}
                      size="sm"
                      onClick={isDrawing ? stopDrawing : startDrawing}
                    >
                      <Edit3 className="h-4 w-4 mr-1" />
                      {isDrawing ? 'Cancel' : 'Draw'}
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    {isDrawing ? 'Cancel polygon drawing' : 'Start drawing new polygon'}
                  </TooltipContent>
                </Tooltip>

                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleExportAll}
                      disabled={polygonCount === 0}
                    >
                      <Download className="h-4 w-4 mr-1" />
                      Export
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Export all data</TooltipContent>
                </Tooltip>
              </div>

              {/* Settings and Help */}
              <div className="flex items-center gap-1 border-l pl-2 ml-2">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button variant="ghost" size="icon">
                      <Settings className="h-4 w-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Settings</TooltipContent>
                </Tooltip>

                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button 
                      variant="ghost" 
                      size="icon"
                      onClick={() => {
                        useDashboardStore.getState().setSidebarTab('help');
                        if (!ui.sidebar.isOpen) {
                          toggleSidebar();
                        }
                      }}
                    >
                      <HelpCircle className="h-4 w-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Help and shortcuts</TooltipContent>
                </Tooltip>
              </div>
            </div>
          </div>
        </div>
      </header>
    </TooltipProvider>
  );
}