import { DataSource, ColorThreshold } from '@/store/types/dataSource';
import { getAvailableParameters } from '../api/openMeteo';

const temperatureThresholds: ColorThreshold[] = [
  { id: 'temp-1', min: -Infinity, max: 0, color: '#1e3a8a', label: 'Freezing' },
  { id: 'temp-2', min: 0, max: 10, color: '#3b82f6', label: 'Cold' },
  { id: 'temp-3', min: 10, max: 20, color: '#10b981', label: 'Cool' },
  { id: 'temp-4', min: 20, max: 25, color: '#84cc16', label: 'Comfortable' },
  { id: 'temp-5', min: 25, max: 30, color: '#f59e0b', label: 'Warm' },
  { id: 'temp-6', min: 30, max: 35, color: '#f97316', label: 'Hot' },
  { id: 'temp-7', min: 35, max: Infinity, color: '#dc2626', label: 'Very Hot' }
];

const humidityThresholds: ColorThreshold[] = [
  { id: 'hum-1', min: 0, max: 30, color: '#fbbf24', label: 'Dry' },
  { id: 'hum-2', min: 30, max: 50, color: '#84cc16', label: 'Comfortable' },
  { id: 'hum-3', min: 50, max: 70, color: '#10b981', label: 'Moderate' },
  { id: 'hum-4', min: 70, max: 85, color: '#3b82f6', label: 'Humid' },
  { id: 'hum-5', min: 85, max: Infinity, color: '#1e40af', label: 'Very Humid' }
];

export const DEFAULT_DATA_SOURCES: DataSource[] = [
  {
    id: 'openmeteo-temperature',
    name: 'Temperature',
    parameter: getAvailableParameters().find(p => p.key === 'temperature_2m')!,
    provider: 'openmeteo',
    isActive: true,
    thresholds: temperatureThresholds,
    defaultThresholds: temperatureThresholds,
    updateInterval: 60,
    maxHistoryDays: 30
  },
  {
    id: 'openmeteo-humidity',
    name: 'Humidity',
    parameter: getAvailableParameters().find(p => p.key === 'relative_humidity_2m')!,
    provider: 'openmeteo',
    isActive: false,
    thresholds: humidityThresholds,
    defaultThresholds: humidityThresholds,
    updateInterval: 60,
    maxHistoryDays: 30
  }
];