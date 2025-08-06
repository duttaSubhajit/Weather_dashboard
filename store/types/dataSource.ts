import { WeatherParameter } from "./weather";

export interface ColorThreshold {
  id: string;
  min: number;
  max: number;
  color: string;
  label: string;
  description?: string;
}

export interface DataSource {
  id: string;
  name: string;
  parameter: WeatherParameter;
  provider: 'openmeteo' | 'custom';
  isActive: boolean;
  thresholds: ColorThreshold[];
  defaultThresholds: ColorThreshold[];
  updateInterval: number; // in minutes
  maxHistoryDays: number;
  apiConfig?: {
    baseUrl: string;
    apiKey?: string;
    rateLimit?: {
      requests: number;
      perMinutes: number;
    };
  };
}

export interface DataSourcePreset {
  id: string;
  name: string;
  description: string;
  dataSources: Omit<DataSource, 'id'>[];
}