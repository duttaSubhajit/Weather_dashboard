import { useCallback, useMemo } from 'react';
import { useDashboardStore } from '@/store';
import { Polygon, Coordinates } from '@/store/types';
import { isPointInPolygon, calculateDistance } from '@/utils/geo/calculations';

export interface UsePolygonStateOptions {
  enableAutoColor?: boolean;
  enableAutoLabels?: boolean;
}

export interface PolygonStateResult {
  // State
  polygons: Polygon[];
  selectedPolygon: Polygon | null;
  editingPolygon: Polygon | null;
  isDrawing: boolean;
  drawingPoints: Coordinates[];
  
  // Computed states
  polygonCount: number;
  totalArea: number;
  selectedArea: number;
  averageValue: number | null;
  
  // Actions
  startDrawing: () => void;
  stopDrawing: () => void;
  addPoint: (coordinate: Coordinates) => void;
  removeLastPoint: () => void;
  finishPolygon: (name?: string) => Promise<string | null>;
  
  // Selection and editing
  selectPolygon: (id: string | null) => void;
  editPolygon: (id: string) => void;
  stopEditing: () => void;
  updatePolygonName: (id: string, name: string) => void;
  
  // Bulk operations
  deleteSelected: () => void;
  duplicateSelected: () => Promise<string | null>;
  exportSelected: () => string;
  clearAll: () => void;
  
  // Utility functions
  findPolygonAt: (coordinate: Coordinates) => Polygon | null;
  getPolygonsNear: (coordinate: Coordinates, radiusKm: number) => Polygon[];
  validatePolygon: (coordinates: Coordinates[]) => { isValid: boolean; errors: string[] };
}

export function usePolygonState(options: UsePolygonStateOptions = {}): PolygonStateResult {
  const { enableAutoColor = true, enableAutoLabels = true } = options;

  const {
    polygons,
    selectedPolygonId,
    editingPolygonId,
    creationState,
    currentDataSourceId,
    dataSources,
    weatherCache,
    timeline,
    
    // Actions from store
    createPolygon,
    updatePolygon,
    deletePolygon,
    selectPolygon,
    startEditing,
    stopEditing: storeStopEditing,
    duplicatePolygon,
    startDrawing: storeStartDrawing,
    stopDrawing: storeStopDrawing,
    addDrawingPoint,
    removeLastDrawingPoint,
    finishDrawing,
    deleteAllPolygons,
    exportPolygons,
    getPolygonById
  } = useDashboardStore();

  // Computed states
  const selectedPolygon = useMemo(() => 
    selectedPolygonId ? getPolygonById(selectedPolygonId) : null,
    [selectedPolygonId, getPolygonById]
  );

  const editingPolygon = useMemo(() => 
    editingPolygonId ? getPolygonById(editingPolygonId) : null,
    [editingPolygonId, getPolygonById]
  );

  const polygonCount = polygons.length;

  const totalArea = useMemo(() => 
    polygons.reduce((sum, polygon) => sum + (polygon.geometry.area || 0), 0),
    [polygons]
  );

  const selectedArea = useMemo(() => 
    selectedPolygon?.geometry.area || 0,
    [selectedPolygon]
  );

  const averageValue = useMemo(() => {
    const currentDataSource = dataSources.find(ds => ds.id === currentDataSourceId);
    if (!currentDataSource) return null;

    const values = polygons
      .map(polygon => {
        const cacheKey = `${polygon.geometry.centroid.lng}_${polygon.geometry.centroid.lat}`;
        const data = weatherCache[cacheKey]?.data;
        if (data && data.hourly[currentDataSource.parameter.key]) {
          return data.hourly[currentDataSource.parameter.key][timeline.currentHour];
        }
        return null;
      })
      .filter((value): value is number => value !== null);

    return values.length > 0 ? values.reduce((sum, val) => sum + val, 0) / values.length : null;
  }, [polygons, currentDataSourceId, dataSources, weatherCache, timeline.currentHour]);

  // Drawing actions
  const startDrawing = useCallback(() => {
    storeStartDrawing();
  }, [storeStartDrawing]);

  const stopDrawing = useCallback(() => {
    storeStopDrawing();
  }, [storeStopDrawing]);

  const addPoint = useCallback((coordinate: Coordinates) => {
    addDrawingPoint(coordinate);
  }, [addDrawingPoint]);

  const removeLastPoint = useCallback(() => {
    removeLastDrawingPoint();
  }, [removeLastDrawingPoint]);

  const finishPolygon = useCallback(async (name?: string) => {
    const polygonId = await finishDrawing(currentDataSourceId, name);
    
    if (polygonId && enableAutoLabels && !name) {
      // Generate auto label based on location or data
      const polygon = getPolygonById(polygonId);
      if (polygon) {
        const autoName = `Region ${polygons.length}`;
        updatePolygon(polygonId, { name: autoName });
      }
    }
    
    return polygonId;
  }, [finishDrawing, currentDataSourceId, enableAutoLabels, getPolygonById, polygons.length, updatePolygon]);

  // Selection and editing actions
  const editPolygon = useCallback((id: string) => {
    startEditing(id);
  }, [startEditing]);

  const stopEditingPolygon = useCallback(() => {
    storeStopEditing();
  }, [storeStopEditing]);

  const updatePolygonName = useCallback((id: string, name: string) => {
    updatePolygon(id, { name });
  }, [updatePolygon]);

  // Bulk operations
  const deleteSelected = useCallback(() => {
    if (selectedPolygonId) {
      deletePolygon(selectedPolygonId);
    }
  }, [selectedPolygonId, deletePolygon]);

  const duplicateSelected = useCallback(async () => {
    if (selectedPolygonId) {
      return await duplicatePolygon(selectedPolygonId);
    }
    return null;
  }, [selectedPolygonId, duplicatePolygon]);

  const exportSelected = useCallback(() => {
    if (selectedPolygon) {
      return JSON.stringify({
        version: '1.0',
        exportDate: new Date().toISOString(),
        polygons: [selectedPolygon]
      }, null, 2);
    }
    return '{"polygons": []}';
  }, [selectedPolygon]);

  const clearAll = useCallback(() => {
    deleteAllPolygons();
  }, [deleteAllPolygons]);

  // Utility functions
  const findPolygonAt = useCallback((coordinate: Coordinates): Polygon | null => {
    // Find the smallest polygon that contains the point
    const containingPolygons = polygons.filter(polygon => 
      isPointInPolygon(coordinate, polygon.geometry.coordinates)
    );

    if (containingPolygons.length === 0) return null;

    // Return the polygon with the smallest area
    return containingPolygons.reduce((smallest, polygon) => 
      (polygon.geometry.area || 0) < (smallest.geometry.area || 0) ? polygon : smallest
    );
  }, [polygons]);

  const getPolygonsNear = useCallback((coordinate: Coordinates, radiusKm: number): Polygon[] => {
    return polygons.filter(polygon => {
      const distance = calculateDistance(coordinate, polygon.geometry.centroid);
      return distance <= radiusKm * 1000; // Convert km to meters
    });
  }, [polygons]);

  const validatePolygon = useCallback((coordinates: Coordinates[]): { isValid: boolean; errors: string[] } => {
    const errors: string[] = [];

    if (coordinates.length < 3) {
      errors.push('Polygon must have at least 3 points');
    }

    if (coordinates.length > 12) {
      errors.push('Polygon cannot have more than 12 points');
    }

    // Check for self-intersection (simplified check)
    if (coordinates.length >= 4) {
      for (let i = 0; i < coordinates.length - 2; i++) {
        for (let j = i + 2; j < coordinates.length; j++) {
          if (j === coordinates.length - 1 && i === 0) continue; // Skip adjacent edges
          
          // Simple line intersection check could be added here
          // For now, we'll skip this complex geometric calculation
        }
      }
    }

    // Check for minimum area
    // This would require implementing area calculation for incomplete polygons

    return {
      isValid: errors.length === 0,
      errors
    };
  }, []);

  return {
    // State
    polygons,
    selectedPolygon,
    editingPolygon,
    isDrawing: creationState.isDrawing,
    drawingPoints: creationState.currentPoints,
    
    // Computed states
    polygonCount,
    totalArea,
    selectedArea,
    averageValue,
    
    // Actions
    startDrawing,
    stopDrawing,
    addPoint,
    removeLastPoint,
    finishPolygon,
    
    // Selection and editing
    selectPolygon,
    editPolygon,
    stopEditing: stopEditingPolygon,
    updatePolygonName,
    
    // Bulk operations
    deleteSelected,
    duplicateSelected,
    exportSelected,
    clearAll,
    
    // Utility functions
    findPolygonAt,
    getPolygonsNear,
    validatePolygon
  };
}
