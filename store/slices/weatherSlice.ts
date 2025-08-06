import { StateCreator } from 'zustand';
import { WeatherCache, OpenMeteoResponse } from '@/store/types/weather';
import {  DataSource } from '@/store/types/dataSource';
import { DEFAULT_DATA_SOURCES } from '@/utils/constants/dataSources';
import { fetchWeatherData } from '@/utils/api/openMeteo';
import { generateCacheKey, weatherCache } from '@/utils/cache/weatherCache';

export interface WeatherSlice {
  // State
  weatherCache: WeatherCache;
  dataSources: DataSource[];
  currentDataSourceId: string;
  isLoadingWeather: boolean;
  weatherError: string | null;
  
  // Actions
  fetchWeatherForPolygon: (polygonId: string, lat: number, lng: number) => Promise<void>;
  setWeatherData: (cacheKey: string, data: OpenMeteoResponse) => void;
  clearWeatherCache: () => void;
  
  // Data sources
  setCurrentDataSource: (id: string) => void;
  updateDataSource: (id: string, updates: Partial<DataSource>) => void;
  addDataSource: (dataSource: DataSource) => void;
  removeDataSource: (id: string) => void;
  resetDataSources: () => void;
}

export const weatherSlice: StateCreator<
  WeatherSlice,
  [["zustand/immer", never]],
  [],
  WeatherSlice
> = (set, get) => ({
  // Initial state
  weatherCache: {},
  dataSources: DEFAULT_DATA_SOURCES,
  currentDataSourceId: DEFAULT_DATA_SOURCES[0].id,
  isLoadingWeather: false,
  weatherError: null,

  // Fetch weather data for a polygon
  fetchWeatherForPolygon: async (polygonId: string, lat: number, lng: number) => {
    const currentDataSource = get().dataSources.find(ds => ds.id === get().currentDataSourceId);
    if (!currentDataSource) {
      throw new Error('No data source selected');
    }

    const cacheKey = generateCacheKey(lat, lng, [currentDataSource.parameter.key]);
    
    // Check cache first
    const cachedData = weatherCache.get(cacheKey);
    if (cachedData) {
      get().setWeatherData(cacheKey, cachedData);
      return;
    }

    set(state => {
      state.isLoadingWeather = true;
      state.weatherError = null;
    });

    try {
      const weatherData = await fetchWeatherData({
        latitude: lat,
        longitude: lng,
        parameters: [currentDataSource.parameter.key],
        forecastDays: 7,
        pastDays: 1
      });

      // Cache the data
      weatherCache.set(cacheKey, weatherData);
      
      // Update store
      get().setWeatherData(cacheKey, weatherData);

      set(state => {
        state.isLoadingWeather = false;
      });
    } catch (error) {
      set(state => {
        state.isLoadingWeather = false;
        state.weatherError = error.message || 'Failed to fetch weather data';
      });
      throw error;
    }
  },

  // Set weather data in cache
  setWeatherData: (cacheKey: string, data: OpenMeteoResponse) => {
    set(state => {
      state.weatherCache[cacheKey] = {
        data,
        lastFetch: new Date(),
        expiresAt: new Date(Date.now() + 60 * 60 * 1000), // 1 hour
        isStale: false
      };
    });
  },

  // Clear weather cache
  clearWeatherCache: () => {
    weatherCache.clear();
    set(state => {
      state.weatherCache = {};
    });
  },

  // Set current data source
  setCurrentDataSource: (id: string) => {
    const dataSource = get().dataSources.find(ds => ds.id === id);
    if (dataSource) {
      set(state => {
        state.currentDataSourceId = id;
      });
    }
  },

  // Update data source
  updateDataSource: (id: string, updates: Partial<DataSource>) => {
    set(state => {
      const dataSource = state.dataSources.find(ds => ds.id === id);
      if (dataSource) {
        Object.assign(dataSource, updates);
      }
    });
  },

  // Add new data source
  addDataSource: (dataSource: DataSource) => {
    set(state => {
      state.dataSources.push(dataSource);
    });
  },

  // Remove data source
  removeDataSource: (id: string) => {
    set(state => {
      state.dataSources = state.dataSources.filter(ds => ds.id !== id);
      if (state.currentDataSourceId === id && state.dataSources.length > 0) {
        state.currentDataSourceId = state.dataSources[0].id;
      }
    });
  },

  // Reset to default data sources
  resetDataSources: () => {
    set(state => {
      state.dataSources = DEFAULT_DATA_SOURCES;
      state.currentDataSourceId = DEFAULT_DATA_SOURCES[0].id;
    });
  }
});