import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from '@/components/ui/tooltip';
import { 
  Database, 
  Check, 
  RefreshCw,
  Settings,
  Info,
  Activity,
  Clock
} from 'lucide-react';
import { useDashboardStore } from '@/store/dashboardStore';
import { useWeatherAPI } from '@/hooks/useWeatherAPI';
import { getAvailableParameters } from '@/utils/api/openMeteo';
import { cn } from '@/lib/utils';

export function DataSourceConfig() {
  const [isRefreshing, setIsRefreshing] = useState(false);
  
  const {
    dataSources,
    currentDataSourceId,
    weatherCache,
    setCurrentDataSource,
    updateDataSource,
    clearWeatherCache
  } = useDashboardStore();

  const { refetchAll, getCachedData } = useWeatherAPI();
  const availableParameters = getAvailableParameters();

  // Handle data source selection
  const handleDataSourceSelect = (dataSourceId: string) => {
    setCurrentDataSource(dataSourceId);
  };

  // Handle refresh all weather data
  const handleRefreshAll = async () => {
    setIsRefreshing(true);
    try {
      await refetchAll();
    } catch (error) {
      console.error('Failed to refresh weather data:', error);
    } finally {
      setIsRefreshing(false);
    }
  };

  // Handle clear cache
  const handleClearCache = () => {
    clearWeatherCache();
  };

  // Get cache statistics
  const getCacheStats = () => {
    const entries = Object.entries(weatherCache);
    const totalEntries = entries.length;
    const staleEntries = entries.filter(([_, data]) => data.isStale).length;
    const totalSize = JSON.stringify(weatherCache).length;
    
    return {
      totalEntries,
      staleEntries,
      totalSize: Math.round(totalSize / 1024), // KB
      hitRate: totalEntries > 0 ? Math.round(((totalEntries - staleEntries) / totalEntries) * 100) : 0
    };
  };

  const cacheStats = getCacheStats();

  return (
    <TooltipProvider>
      <div className="h-full flex flex-col overflow-y-auto">
        {/* Header */}
        <div className="p-4 border-b">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-semibold flex items-center gap-2">
                <Database className="h-4 w-4" />
                Data Sources
              </h3>
              <p className="text-xs text-muted-foreground">
                Select weather parameters to visualize
              </p>
            </div>
            <div className="flex gap-1">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={handleRefreshAll}
                    disabled={isRefreshing}
                  >
                    <RefreshCw className={cn("h-4 w-4", isRefreshing && "animate-spin")} />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Refresh all data</TooltipContent>
              </Tooltip>
            </div>
          </div>

          {/* Cache Statistics */}
          <Card className="bg-muted/50">
            <CardContent className="p-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium">Cache Status</span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleClearCache}
                  className="h-6 px-2 text-xs"
                >
                  Clear
                </Button>
              </div>
              <div className="grid grid-cols-2 gap-2 mt-2 text-xs text-muted-foreground">
                <div>
                  <div>{cacheStats.totalEntries} entries</div>
                  <div>{cacheStats.totalSize} KB</div>
                </div>
                <div>
                  <div>{cacheStats.hitRate}% fresh</div>
                  <div>{cacheStats.staleEntries} stale</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Data Source List */}
        <div className="flex-1 p-4 space-y-3">
          {dataSources.map((dataSource) => {
            const isActive = currentDataSourceId === dataSource.id;
            const parameter = availableParameters.find(p => p.key === dataSource.parameter.key);
            
            return (
              <Card 
                key={dataSource.id}
                className={cn(
                  "cursor-pointer transition-all duration-200 hover:shadow-md",
                  isActive && "ring-2 ring-primary ring-offset-2"
                )}
                onClick={() => handleDataSourceSelect(dataSource.id)}
              >
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className={cn(
                        "w-3 h-3 rounded-full",
                        isActive ? "bg-primary" : "bg-muted-foreground"
                      )} />
                      <div>
                        <h4 className="font-medium text-sm">{dataSource.name}</h4>
                        <p className="text-xs text-muted-foreground">
                          {parameter?.name || dataSource.parameter.key}
                        </p>
                      </div>
                    </div>
                    
                    {isActive && (
                      <Check className="h-4 w-4 text-primary" />
                    )}
                  </div>

                  {/* Parameter Details */}
                  <div className="space-y-2 mb-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">Unit:</span>
                      <span className="font-mono">{parameter?.unit || dataSource.parameter.unit}</span>
                    </div>
                    
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">Provider:</span>
                      <span className="capitalize">{dataSource.provider}</span>
                    </div>

                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">Update Interval:</span>
                      <span>{dataSource.updateInterval}min</span>
                    </div>
                  </div>

                  {/* Color Thresholds Preview */}
                  <div className="space-y-2">
                    <div className="text-xs font-medium">Color Thresholds</div>
                    <div className="flex gap-1 h-4 rounded overflow-hidden">
                      {dataSource.thresholds.map((threshold, index) => (
                        <Tooltip key={threshold.id}>
                          <TooltipTrigger asChild>
                            <div
                              className="flex-1 min-w-[4px]"
                              style={{ backgroundColor: threshold.color }}
                            />
                          </TooltipTrigger>
                          <TooltipContent>
                            <div className="text-center">
                              <div className="font-medium">{threshold.label}</div>
                              <div className="text-xs">
                                {threshold.min === -Infinity ? '< ' : threshold.min}
                                {threshold.max !== Infinity && threshold.min !== -Infinity ? ' - ' : ''}
                                {threshold.max === Infinity ? '+' : threshold.max}
                                {' '}{parameter?.unit}
                              </div>
                            </div>
                          </TooltipContent>
                        </Tooltip>
                      ))}
                    </div>
                  </div>

                  {/* Data Source Status */}
                  <div className="flex items-center justify-between mt-3 pt-3 border-t">
                    <div className="flex items-center gap-2">
                      <div className={cn(
                        "w-2 h-2 rounded-full",
                        dataSource.isActive ? "bg-green-500" : "bg-gray-400"
                      )} />
                      <span className="text-xs text-muted-foreground">
                        {dataSource.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6"
                            onClick={(e) => {
                              e.stopPropagation();
                              // TODO: Open data source settings
                            }}
                          >
                            <Settings className="h-3 w-3" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>Configure data source</TooltipContent>
                      </Tooltip>

                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6"
                            onClick={(e) => {
                              e.stopPropagation();
                              // TODO: Show data source info
                            }}
                          >
                            <Info className="h-3 w-3" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>View details</TooltipContent>
                      </Tooltip>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}

          {/* Available Parameters */}
          <Card className="bg-muted/50">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <Activity className="h-4 w-4" />
                Available Parameters
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="space-y-2">
                {availableParameters.slice(0, 6).map((param) => {
                  const hasDataSource = dataSources.some(ds => ds.parameter.key === param.key);
                  
                  return (
                    <div 
                      key={param.key}
                      className="flex items-center justify-between text-xs p-2 rounded bg-background/50"
                    >
                      <div>
                        <div className="font-medium">{param.name}</div>
                        <div className="text-muted-foreground">{param.description}</div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-muted-foreground">
                          {param.unit}
                        </span>
                        {hasDataSource ? (
                          <Check className="h-3 w-3 text-green-500" />
                        ) : (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 px-2 text-xs"
                            onClick={() => {
                              // TODO: Add new data source
                            }}
                          >
                            Add
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </TooltipProvider>
  );
}