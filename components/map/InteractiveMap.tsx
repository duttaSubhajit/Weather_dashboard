import React, { useRef, useEffect, useCallback, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from '@/components/ui/tooltip';
import { MapPin, Crosshair, Hand, Edit3 } from 'lucide-react';
import { usePolygonState } from '@/hooks/usePolygonState';
import { useWeatherAPI } from '@/hooks/useWeatherAPI';
import { useDashboardStore } from '@/store/dashboardStore';
import { Coordinates, Polygon } from '@/store/types/polygon';
import { applyThresholdColor } from '@/utils/color/thresholds';
import { cn } from '@/lib/utils';

export interface InteractiveMapProps {
  className?: string;
  showControls?: boolean;
  showGrid?: boolean;
  enableDrawing?: boolean;
}

export function InteractiveMap({ 
  className,
  showControls = true,
  showGrid = true,
  enableDrawing = true 
}: InteractiveMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const [mapDimensions, setMapDimensions] = useState({ width: 0, height: 0 });
  const [hoveredPolygon, setHoveredPolygon] = useState<string | null>(null);

  const {
    polygons,
    isDrawing,
    drawingPoints,
    selectedPolygon,
    startDrawing,
    stopDrawing,
    addPoint,
    removeLastPoint,
    finishPolygon,
    selectPolygon,
    findPolygonAt
  } = usePolygonState();

  const { fetchWeather } = useWeatherAPI();
  
  const { 
    currentDataSourceId,
    dataSources,
    weatherCache,
    timeline,
    ui 
  } = useDashboardStore();

  const currentDataSource = dataSources.find(ds => ds.id === currentDataSourceId);

  // Update map dimensions on resize
  useEffect(() => {
    const updateDimensions = () => {
      if (mapRef.current) {
        const rect = mapRef.current.getBoundingClientRect();
        setMapDimensions({ width: rect.width, height: rect.height });
      }
    };

    updateDimensions();
    window.addEventListener('resize', updateDimensions);
    return () => window.removeEventListener('resize', updateDimensions);
  }, []);

  // Convert screen coordinates to map coordinates
  const screenToMapCoordinates = useCallback((x: number, y: number): Coordinates => {
    if (!mapRef.current) return { lat: 0, lng: 0 };
    
    const rect = mapRef.current.getBoundingClientRect();
    const relativeX = (x - rect.left) / rect.width;
    const relativeY = (y - rect.top) / rect.height;
    
    // Convert to approximate lat/lng (mock implementation)
    // In real implementation, this would use actual map projection
    const lng = ui.mapViewport.center.lng + (relativeX - 0.5) * 0.02;
    const lat = ui.mapViewport.center.lat + (0.5 - relativeY) * 0.02;
    
    return { lat, lng };
  }, [ui.mapViewport]);

  // Convert map coordinates to screen coordinates
  const mapToScreenCoordinates = useCallback((coord: Coordinates): { x: number; y: number } => {
    const { width, height } = mapDimensions;
    const centerLng = ui.mapViewport.center.lng;
    const centerLat = ui.mapViewport.center.lat;
    
    const x = ((coord.lng - centerLng) / 0.02 + 0.5) * width;
    const y = (0.5 - (coord.lat - centerLat) / 0.02) * height;
    
    return { x, y };
  }, [mapDimensions, ui.mapViewport]);

  // Handle map clicks
  const handleMapClick = useCallback(async (event: React.MouseEvent) => {
    if (!enableDrawing) return;
    
    const coordinate = screenToMapCoordinates(event.clientX, event.clientY);
    
    if (isDrawing) {
      // Add point to current drawing
      addPoint(coordinate);
      
      // Auto-finish polygon on right click or after 12 points
      if (event.button === 2 || drawingPoints.length >= 11) { // 11 because we haven't added the current point yet
        event.preventDefault();
        const polygonId = await finishPolygon();
        
        if (polygonId && currentDataSource) {
          // Fetch weather data for the new polygon
          try {
            await fetchWeather({
              latitude: coordinate.lat,
              longitude: coordinate.lng,
              parameters: [currentDataSource.parameter.key],
              forecastDays: 7
            });
          } catch (error) {
            console.error('Failed to fetch weather data for new polygon:', error);
          }
        }
      }
    } else {
      // Select polygon at click position
      const clickedPolygon = findPolygonAt(coordinate);
      selectPolygon(clickedPolygon?.id || null);
    }
  }, [
    enableDrawing,
    isDrawing,
    addPoint,
    drawingPoints.length,
    finishPolygon,
    currentDataSource,
    fetchWeather,
    findPolygonAt,
    selectPolygon,
    screenToMapCoordinates
  ]);

  // Handle right-click context menu
  const handleContextMenu = useCallback((event: React.MouseEvent) => {
    event.preventDefault();
    
    if (isDrawing && drawingPoints.length >= 3) {
      finishPolygon();
    }
  }, [isDrawing, drawingPoints.length, finishPolygon]);

  // Get polygon color based on current weather data
  const getPolygonColor = useCallback((polygon: Polygon) => {
    if (!currentDataSource) return '#6b7280';
    
    const cacheKey = `${polygon.geometry.centroid.lng}_${polygon.geometry.centroid.lat}`;
    const data = weatherCache[cacheKey]?.data;
    
    if (data && data.hourly[currentDataSource.parameter.key]) {
      // const value = data.hourly[currentDataSource.parameter.key][timeline.currentHour] || 0;
      const value = data.hourly[currentDataSource.parameter.key][timeline.currentHour] || 0;
      return applyThresholdColor(value, currentDataSource.thresholds);
    }
    
    return '#6b7280';
  }, [currentDataSource, weatherCache, timeline.currentHour]);

  // Get polygon value for display
  const getPolygonValue = useCallback((polygon: Polygon): number | null => {
    if (!currentDataSource) return null;
    
    const cacheKey = `${polygon.geometry.centroid.lng}_${polygon.geometry.centroid.lat}`;
    const data = weatherCache[cacheKey]?.data;
    
    if (data && data.hourly[currentDataSource.parameter.key]) {
      return data.hourly[currentDataSource.parameter.key][timeline.currentHour] || null;
    }
    
    return null;
  }, [currentDataSource, weatherCache, timeline.currentHour]);

  return (
    <TooltipProvider>
      <div className={cn("relative w-full h-full bg-gradient-to-br from-blue-50 to-green-50", className)}>
        {/* Map Container */}
        <div
          ref={mapRef}
          className="w-full h-full cursor-crosshair relative overflow-hidden"
          onClick={handleMapClick}
          onContextMenu={handleContextMenu}
        >
          {/* Grid Overlay */}
          {showGrid && (
            <div className="absolute inset-0 pointer-events-none">
              {Array.from({ length: 50 }).map((_, i) => (
                <div
                  key={`grid-h-${i}`}
                  className="absolute border-t border-gray-200 opacity-20"
                  style={{ top: `${(i / 50) * 100}%`, width: '100%' }}
                />
              ))}
              {Array.from({ length: 50 }).map((_, i) => (
                <div
                  key={`grid-v-${i}`}
                  className="absolute border-l border-gray-200 opacity-20"
                  style={{ left: `${(i / 50) * 100}%`, height: '100%' }}
                />
              ))}
            </div>
          )}

          {/* Rendered Polygons */}
          <svg className="absolute inset-0 w-full h-full pointer-events-none">
            <defs>
              {polygons.map(polygon => (
                <filter key={`glow-${polygon.id}`} id={`glow-${polygon.id}`}>
                  <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
                  <feMerge>
                    <feMergeNode in="coloredBlur"/>
                    <feMergeNode in="SourceGraphic"/>
                  </feMerge>
                </filter>
              ))}
            </defs>

            {polygons.map(polygon => {
              const screenPoints = polygon.geometry.coordinates.map((coord: Coordinates) => 
                mapToScreenCoordinates(coord)
              );
              const pathString = `M ${screenPoints.map((p: { x: any; y: any; }) => `${p.x},${p.y}`).join(' L ')} Z`;
              const color = getPolygonColor(polygon);
              const value = getPolygonValue(polygon);
              const isSelected = selectedPolygon?.id === polygon.id;
              const isHovered = hoveredPolygon === polygon.id;

              return (
                <g key={polygon.id}>
                  <path
                    d={pathString}
                    fill={color}
                    stroke={isSelected ? '#ffffff' : '#374151'}
                    strokeWidth={isSelected ? 3 : 2}
                    fillOpacity={isHovered ? 0.8 : 0.6}
                    filter={isSelected ? `url(#glow-${polygon.id})` : undefined}
                    className="pointer-events-auto cursor-pointer transition-all duration-200"
                    onMouseEnter={() => setHoveredPolygon(polygon.id)}
                    onMouseLeave={() => setHoveredPolygon(null)}
                    onClick={(e) => {
                      e.stopPropagation();
                      selectPolygon(polygon.id);
                    }}
                  />
                  
                  {/* Centroid Marker */}
                  {(isSelected || isHovered) && (
                    <circle
                      cx={mapToScreenCoordinates(polygon.geometry.centroid).x}
                      cy={mapToScreenCoordinates(polygon.geometry.centroid).y}
                      r="4"
                      fill="white"
                      stroke={color}
                      strokeWidth="2"
                      className="pointer-events-none"
                    />
                  )}
                  
                  {/* Value Label */}
                  {value !== null && (isSelected || isHovered) && (
                    <text
                      x={mapToScreenCoordinates(polygon.geometry.centroid).x}
                      y={mapToScreenCoordinates(polygon.geometry.centroid).y + 20}
                      className="text-xs font-bold pointer-events-none drop-shadow-sm"
                      fill="#1f2937"
                      textAnchor="middle"
                      dominantBaseline="middle"
                    >
                      {value.toFixed(1)}{currentDataSource?.parameter.unit}
                    </text>
                  )}
                  
                  {/* Polygon Label */}
                  {polygon.label?.visible && (
                    <text
                      x={mapToScreenCoordinates(polygon.label.position).x}
                      y={mapToScreenCoordinates(polygon.label.position).y - 10}
                      className="text-xs font-medium pointer-events-none"
                      fill={polygon.label.style?.fontColor || '#1f2937'}
                      textAnchor="middle"
                      dominantBaseline="middle"
                    >
                      {polygon.label.text}
                    </text>
                  )}
                </g>
              );
            })}

            {/* Drawing Preview */}
            {isDrawing && drawingPoints.length > 0 && (
              <g>
                {drawingPoints.map((point, index) => {
                  const screenPoint = mapToScreenCoordinates(point);
                  return (
                    <circle
                      key={index}
                      cx={screenPoint.x}
                      cy={screenPoint.y}
                      r="4"
                      fill="#ef4444"
                      stroke="#ffffff"
                      strokeWidth="2"
                      className="animate-pulse"
                    />
                  );
                })}
                
                {drawingPoints.length > 1 && (
                  <path
                    d={`M ${drawingPoints.map(point => {
                      const screenPoint = mapToScreenCoordinates(point);
                      return `${screenPoint.x},${screenPoint.y}`;
                    }).join(' L ')}`}
                    stroke="#ef4444"
                    strokeWidth="2"
                    fill="none"
                    strokeDasharray="5,5"
                    className="animate-pulse"
                  />
                )}
              </g>
            )}
          </svg>

          {/* Drawing Instructions */}
          {isDrawing && (
            <Card className="absolute top-4 left-4 bg-black/80 text-white border-none">
              <CardContent className="p-3">
                <div className="flex items-center gap-2 text-sm">
                  <Crosshair className="h-4 w-4" />
                  <div>
                    <div>Click to add points (3-12)</div>
                    <div className="text-xs text-gray-300 mt-1">
                      Right-click to finish • Points: {drawingPoints.length}/12
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Map Controls */}
          {showControls && (
            <div className="absolute top-4 right-4 flex flex-col gap-2">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant={isDrawing ? "destructive" : "default"}
                    size="icon"
                    onClick={isDrawing ? stopDrawing : startDrawing}
                    disabled={!enableDrawing}
                  >
                    {isDrawing ? <Hand className="h-4 w-4" /> : <Edit3 className="h-4 w-4" />}
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  {isDrawing ? 'Stop drawing' : 'Start drawing polygon'}
                </TooltipContent>
              </Tooltip>

              {isDrawing && drawingPoints.length > 0 && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={removeLastPoint}
                    >
                      <MapPin className="h-4 w-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Remove last point</TooltipContent>
                </Tooltip>
              )}
            </div>
          )}
        </div>
      </div>
      </TooltipProvider>
      );
    }
      