import { StateCreator } from 'zustand';
import { Polygon, Coordinates, PolygonCreationState } from '@/store/types/polygon';
import { calculateCentroid, calculateBoundingBox, calculatePolygonArea } from '@/utils/geo/calculations';


export interface PolygonSlice {
  // State
  polygons: Polygon[];
  creationState: PolygonCreationState;
  selectedPolygonId: string | null;
  editingPolygonId: string | null;

  // Actions
  createPolygon: (coordinates: Coordinates[], dataSourceId: string, name?: string) => Promise<string>;
  updatePolygon: (id: string, updates: Partial<Polygon>) => void;
  deletePolygon: (id: string) => void;
  selectPolygon: (id: string | null) => void;
  startEditing: (id: string) => void;
  stopEditing: () => void;
  duplicatePolygon: (id: string) => Promise<string>;
  
  // Drawing state
  startDrawing: () => void;
  stopDrawing: () => void;
  addDrawingPoint: (coordinate: Coordinates) => void;
  removeLastDrawingPoint: () => void;
  finishDrawing: (dataSourceId: string, name?: string) => Promise<string | null>;
  
  // Bulk operations
  deleteAllPolygons: () => void;
  exportPolygons: () => string;
  importPolygons: (data: string) => Promise<number>;
  
  // Utility
  getPolygonById: (id: string) => Polygon | undefined;
  getPolygonsInBounds: (north: number, south: number, east: number, west: number) => Polygon[];
}

export const polygonSlice: StateCreator<
  PolygonSlice,
  [["zustand/immer", never]],
  [],
  PolygonSlice
> = (set, get) => ({
  // Initial state
  polygons: [],
  creationState: {
    isDrawing: false,
    currentPoints: [],
    previewPolygon: undefined
  },
  selectedPolygonId: null,
  editingPolygonId: null,

  // Create a new polygon
  createPolygon: async (coordinates: Coordinates[], dataSourceId: string, name?: string) => {
    if (coordinates.length < 3) {
      throw new Error('Polygon must have at least 3 points');
    }

    const id = `polygon_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const now = new Date();
    
    const geometry = {
      coordinates,
      centroid: calculateCentroid(coordinates),
      boundingBox: calculateBoundingBox(coordinates),
      area: calculatePolygonArea(coordinates)
    };

    const newPolygon: Polygon = {
      id,
      name: name || `Polygon ${get().polygons.length + 1}`,
      geometry,
      dataSourceId,
      data: {
        isLoading: true
      },
      style: {
        fillColor: '#6b7280', // Default gray until data loads
        strokeColor: '#374151',
        fillOpacity: 0.6,
        strokeWeight: 2,
        strokeOpacity: 1.0
      },
      label: {
        text: name || `P${get().polygons.length + 1}`,
        position: geometry.centroid,
        visible: true,
        style: {
          fontSize: 12,
          fontColor: '#1f2937',
          backgroundColor: '#ffffff',
          padding: 4
        }
      },
      createdAt: now,
      updatedAt: now,
      isSelected: false,
      isEditing: false
    };

    set(state => {
      state.polygons.push(newPolygon);
    });

    return id;
  },

  // Update polygon
  updatePolygon: (id: string, updates: Partial<Polygon>) => {
    set(state => {
      const polygon = state.polygons.find(p => p.id === id);
      if (polygon) {
        Object.assign(polygon, updates, { updatedAt: new Date() });
        
        // Recalculate geometry if coordinates changed
        if (updates.geometry?.coordinates) {
          polygon.geometry = {
            ...polygon.geometry,
            centroid: calculateCentroid(updates.geometry.coordinates),
            boundingBox: calculateBoundingBox(updates.geometry.coordinates),
            area: calculatePolygonArea(updates.geometry.coordinates)
          };
        }
      }
    });
  },

  // Delete polygon
  deletePolygon: (id: string) => {
    set(state => {
      state.polygons = state.polygons.filter(p => p.id !== id);
      if (state.selectedPolygonId === id) {
        state.selectedPolygonId = null;
      }
      if (state.editingPolygonId === id) {
        state.editingPolygonId = null;
      }
    });
  },

  // Select polygon
  selectPolygon: (id: string | null) => {
    set(state => {
      // Deselect all polygons
      state.polygons.forEach(p => p.isSelected = false);
      
      // Select the target polygon
      if (id) {
        const polygon = state.polygons.find(p => p.id === id);
        if (polygon) {
          polygon.isSelected = true;
        }
      }
      
      state.selectedPolygonId = id;
    });
  },

  // Start editing polygon
  startEditing: (id: string) => {
    set(state => {
      const polygon = state.polygons.find(p => p.id === id);
      if (polygon) {
        polygon.isEditing = true;
        state.editingPolygonId = id;
      }
    });
  },

  // Stop editing
  stopEditing: () => {
    set(state => {
      if (state.editingPolygonId) {
        const polygon = state.polygons.find(p => p.id === state.editingPolygonId);
        if (polygon) {
          polygon.isEditing = false;
        }
        state.editingPolygonId = null;
      }
    });
  },

  // Duplicate polygon
  duplicatePolygon: async (id: string) => {
    const original = get().getPolygonById(id);
    if (!original) {
      throw new Error('Polygon not found');
    }

    // Offset coordinates slightly for the duplicate
    const offsetCoordinates = original.geometry.coordinates.map(coord => ({
      lat: coord.lat + 0.001,
      lng: coord.lng + 0.001
    }));

    return get().createPolygon(
      offsetCoordinates,
      original.dataSourceId,
      `${original.name} (Copy)`
    );
  },

  // Drawing state management
  startDrawing: () => {
    set(state => {
      state.creationState.isDrawing = true;
      state.creationState.currentPoints = [];
      state.creationState.previewPolygon = undefined;
    });
  },

  stopDrawing: () => {
    set(state => {
      state.creationState.isDrawing = false;
      state.creationState.currentPoints = [];
      state.creationState.previewPolygon = undefined;
    });
  },

  addDrawingPoint: (coordinate: Coordinates) => {
    set(state => {
      if (state.creationState.isDrawing) {
        state.creationState.currentPoints.push(coordinate);
        
        // Create preview polygon if we have enough points
        if (state.creationState.currentPoints.length >= 3) {
          state.creationState.previewPolygon = {
            geometry: {
              coordinates: state.creationState.currentPoints,
              centroid: calculateCentroid(state.creationState.currentPoints),
              boundingBox: calculateBoundingBox(state.creationState.currentPoints)
            }
          };
        }
      }
    });
  },

  removeLastDrawingPoint: () => {
    set(state => {
      if (state.creationState.isDrawing && state.creationState.currentPoints.length > 0) {
        state.creationState.currentPoints.pop();
        
        // Update preview polygon
        if (state.creationState.currentPoints.length >= 3) {
          state.creationState.previewPolygon = {
            geometry: {
              coordinates: state.creationState.currentPoints,
              centroid: calculateCentroid(state.creationState.currentPoints),
              boundingBox: calculateBoundingBox(state.creationState.currentPoints)
            }
          };
        } else {
          state.creationState.previewPolygon = undefined;
        }
      }
    });
  },

  finishDrawing: async (dataSourceId: string, name?: string) => {
    const state = get();
    if (!state.creationState.isDrawing || state.creationState.currentPoints.length < 3) {
      return null;
    }

    const polygonId = await state.createPolygon(
      state.creationState.currentPoints,
      dataSourceId,
      name
    );

    get().stopDrawing();
    return polygonId;
  },

  // Bulk operations
  deleteAllPolygons: () => {
    set(state => {
      state.polygons = [];
      state.selectedPolygonId = null;
      state.editingPolygonId = null;
    });
  },

  exportPolygons: () => {
    const polygons = get().polygons;
    return JSON.stringify({
      version: '1.0',
      exportDate: new Date().toISOString(),
      polygons: polygons.map(p => ({
        id: p.id,
        name: p.name,
        coordinates: p.geometry.coordinates,
        dataSourceId: p.dataSourceId,
        createdAt: p.createdAt
      }))
    }, null, 2);
  },

  importPolygons: async (data: string) => {
    try {
      const parsed = JSON.parse(data);
      if (!parsed.polygons || !Array.isArray(parsed.polygons)) {
        throw new Error('Invalid polygon data format');
      }

      let importedCount = 0;
      for (const polygonData of parsed.polygons) {
        if (polygonData.coordinates && polygonData.dataSourceId) {
          await get().createPolygon(
            polygonData.coordinates,
            polygonData.dataSourceId,
            polygonData.name
          );
          importedCount++;
        }
      }

      return importedCount;
    } catch (error) {
      throw new Error(`Failed to import polygons: ${error.message}`);
    }
  },

  // Utility functions
  getPolygonById: (id: string) => {
    return get().polygons.find(p => p.id === id);
  },

  getPolygonsInBounds: (north: number, south: number, east: number, west: number) => {
    return get().polygons.filter(polygon => {
      const { boundingBox } = polygon.geometry;
      return boundingBox.north <= north &&
             boundingBox.south >= south &&
             boundingBox.east <= east &&
             boundingBox.west >= west;
    });
  }
});