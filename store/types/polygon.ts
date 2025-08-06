export interface Coordinates {
  lat: number;
  lng: number;
}

export interface BoundingBox {
  north: number;
  south: number;
  east: number;
  west: number;
}

export interface PolygonGeometry {
  coordinates: Coordinates[];
  centroid: Coordinates;
  boundingBox: BoundingBox;
  area?: number; // in square meters
}

export interface PolygonData {
  currentValue?: number;
  hourlyData?: number[];
  lastUpdated?: Date;
  isLoading?: boolean;
  error?: string;
}

export interface PolygonStyle {
  fillColor: string;
  strokeColor: string;
  fillOpacity: number;
  strokeWeight: number;
  strokeOpacity: number;
}

export interface PolygonLabel {
  text: string;
  position: Coordinates;
  visible: boolean;
  style?: {
    fontSize: number;
    fontColor: string;
    backgroundColor?: string;
    padding?: number;
  };
}

export interface Polygon {
  id: string;
  name?: string;
  geometry: PolygonGeometry;
  dataSourceId: string;
  data: PolygonData;
  style: PolygonStyle;
  label?: PolygonLabel;
  createdAt: Date;
  updatedAt: Date;
  isSelected?: boolean;
  isEditing?: boolean;
}

export interface PolygonCreationState {
  isDrawing: boolean;
  currentPoints: Coordinates[];
  previewPolygon?: Partial<Polygon>;
}