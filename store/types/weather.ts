export interface WeatherParameter {
  key: string;
  name: string;
  unit: string;
  description: string;
  decimals: number;
}

export interface OpenMeteoResponse {
  latitude: number;
  longitude: number;
  generationtime_ms: number;
  utc_offset_seconds: number;
  timezone: string;
  timezone_abbreviation: string;
  elevation: number;
  hourly_units: Record<string, string>;
  hourly: {
    time: string[];
    temperature_2m?: number[];
    relative_humidity_2m?: number[];
    precipitation?: number[];
    windspeed_10m?: number[];
    winddirection_10m?: number[];
    cloudcover?: number[];
    pressure_msl?: number[];
    surface_pressure?: number[];
    visibility?: number[];
    [key: string]: string[] | number[] | undefined;
  };
}

export interface WeatherDataPoint {
  timestamp: Date;
  value: number;
  parameter: string;
}

export interface WeatherCache {
  [cacheKey: string]: {
    data: OpenMeteoResponse;
    lastFetch: Date;
    expiresAt: Date;
    isStale: boolean;
  };
}

export interface WeatherAPIError {
  code: string;
  message: string;
  details?: any;
}