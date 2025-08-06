import { OpenMeteoResponse, WeatherParameter } from '@/store/types/weather';

const BASE_URL = process.env.NEXT_PUBLIC_OPENMETEO_BASE_URL || 'https://api.open-meteo.com/v1';

export interface FetchWeatherOptions {
  latitude: number;
  longitude: number;
  parameters: string[];
  forecastDays?: number;
  pastDays?: number;
  timezone?: string;
  temperatureUnit?: 'celsius' | 'fahrenheit';
  windspeedUnit?: 'kmh' | 'ms' | 'mph' | 'kn';
  precipitationUnit?: 'mm' | 'inch';
}

/**
 * Fetch weather data from Open-Meteo API
 */
export async function fetchWeatherData(options: FetchWeatherOptions): Promise<OpenMeteoResponse> {
  const {
    latitude,
    longitude,
    parameters,
    forecastDays = 7,
    pastDays = 0,
    timezone = 'auto',
    temperatureUnit = 'celsius',
    windspeedUnit = 'kmh',
    precipitationUnit = 'mm'
  } = options;

  // Validate parameters
  if (!latitude || !longitude) {
    throw new WeatherAPIError('INVALID_COORDINATES', 'Latitude and longitude are required');
  }

  if (parameters.length === 0) {
    throw new WeatherAPIError('NO_PARAMETERS', 'At least one weather parameter is required');
  }

  // Build query parameters
  const searchParams = new URLSearchParams({
    latitude: latitude.toString(),
    longitude: longitude.toString(),
    hourly: parameters.join(','),
    timezone,
    temperature_unit: temperatureUnit,
    windspeed_unit: windspeedUnit,
    precipitation_unit: precipitationUnit
  });

  if (forecastDays > 0) {
    searchParams.append('forecast_days', forecastDays.toString());
  }

  if (pastDays > 0) {
    searchParams.append('past_days', pastDays.toString());
  }

  const url = `${BASE_URL}/forecast?${searchParams.toString()}`;

  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'WeatherDashboard/1.0'
      }
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new WeatherAPIError(
        `HTTP_${response.status}`,
        `API request failed: ${response.status} ${response.statusText}`,
        { responseText: errorText }
      );
    }

    const data: OpenMeteoResponse = await response.json();
    
    // Validate response structure
    if (!data.hourly || !data.hourly.time) {
      throw new WeatherAPIError('INVALID_RESPONSE', 'Invalid API response structure');
    }

    return data;
  } catch (error) {
    if (error instanceof WeatherAPIError) {
      throw error;
    }

    // Handle network errors
    if (error instanceof TypeError && error.message.includes('fetch')) {
      throw new WeatherAPIError('NETWORK_ERROR', 'Failed to connect to weather API', error);
    }

    throw new WeatherAPIError('UNKNOWN_ERROR', 'An unknown error occurred', error);
  }
}

/**
 * Custom Weather API Error class
 */
class WeatherAPIError extends Error {
  constructor(
    public code: string,
    message: string,
    public details?: any
  ) {
    super(message);
    this.name = 'WeatherAPIError';
  }
}

/**
 * Get available weather parameters with metadata
 */
export function getAvailableParameters(): WeatherParameter[] {
  return [
    {
      key: 'temperature_2m',
      name: 'Temperature (2m)',
      unit: '°C',
      description: 'Air temperature at 2 meters above ground',
      decimals: 1
    },
    {
      key: 'relative_humidity_2m',
      name: 'Relative Humidity (2m)',
      unit: '%',
      description: 'Relative humidity at 2 meters above ground',
      decimals: 0
    },
    {
      key: 'precipitation',
      name: 'Precipitation',
      unit: 'mm',
      description: 'Total precipitation (rain, showers, snow)',
      decimals: 1
    },
    {
      key: 'windspeed_10m',
      name: 'Wind Speed (10m)',
      unit: 'km/h',
      description: 'Wind speed at 10 meters above ground',
      decimals: 1
    },
    {
      key: 'winddirection_10m',
      name: 'Wind Direction (10m)',
      unit: '°',
      description: 'Wind direction at 10 meters above ground',
      decimals: 0
    },
    {
      key: 'cloudcover',
      name: 'Cloud Cover',
      unit: '%',
      description: 'Total cloud cover',
      decimals: 0
    },
    {
      key: 'pressure_msl',
      name: 'Sea Level Pressure',
      unit: 'hPa',
      description: 'Atmospheric pressure reduced to mean sea level',
      decimals: 1
    },
    {
      key: 'visibility',
      name: 'Visibility',
      unit: 'm',
      description: 'Viewing distance in atmosphere',
      decimals: 0
    }
  ];
}

/**
 * Validate weather parameter
 */
export function isValidParameter(parameter: string): boolean {
  return getAvailableParameters().some(p => p.key === parameter);
}