import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';
import { persist, createJSONStorage } from 'zustand/middleware';

import { polygonSlice, PolygonSlice } from './slices/polygonSlice';
import { timelineSlice, TimelineSlice } from './slices/timelineSlice';
import { weatherSlice, WeatherSlice } from './slices/weatherSlice';
import { uiSlice, UISlice } from './slices/uiSlice';
import { AppConfig, PerformanceMetrics } from '@/store/types';

// Combined store interface
export interface DashboardStore extends 
  PolygonSlice,
  TimelineSlice, 
  WeatherSlice,
  UISlice {
  // App-level state
  config: AppConfig;
  metrics: PerformanceMetrics;
  isInitialized: boolean;
  
  // App-level actions
  initialize: () => Promise<void>;
  reset: () => void;
  updateMetrics: (metrics: Partial<PerformanceMetrics>) => void;
}

// Default app configuration
const defaultConfig: AppConfig = {
  name: 'Weather Dashboard',
  version: '1.0.0',
  apiBaseUrl: process.env.NEXT_PUBLIC_OPENMETEO_BASE_URL || 'https://api.open-meteo.com/v1',
  mapboxToken: process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN,
  defaultLocation: {
    lat: parseFloat(process.env.NEXT_PUBLIC_DEFAULT_LATITUDE || '22.5726'),
    lng: parseFloat(process.env.NEXT_PUBLIC_DEFAULT_LONGITUDE || '88.3639')
  },
  maxPolygons: 50,
  cacheSize: 100,
  debugMode: process.env.NODE_ENV === 'development'
};

// Default performance metrics
const defaultMetrics: PerformanceMetrics = {
  renderTime: 0,
  apiCallCount: 0,
  cacheHitRate: 0,
  memoryUsage: 0,
  lastUpdated: new Date()
};

// Create the main store
export const useDashboardStore = create<DashboardStore>()(
  subscribeWithSelector(
    persist(
      immer((set, get) => ({
        // App-level state
        config: defaultConfig,
        metrics: defaultMetrics,
        isInitialized: false,

        // Include all slices
        ...polygonSlice(set, get),
        ...timelineSlice(set, get),
        ...weatherSlice(set, get),
        ...uiSlice(set, get),

        // App-level actions
        initialize: async () => {
          console.log('Initializing dashboard store...');
          
          set(state => {
            state.isInitialized = true;
            state.metrics.lastUpdated = new Date();
          });

          // Initialize timeline with current time
          const currentHour = new Date().getHours();
          get().setCurrentHour(currentHour);

          // Load any persisted data
          const persistedPolygons = get().polygons;
          if (persistedPolygons.length > 0) {
            console.log(`Loaded ${persistedPolygons.length} persisted polygons`);
          }

          console.log('Dashboard store initialized successfully');
        },

        reset: () => {
          set(state => {
            // Reset all slices to initial state
            const newState = {
              ...polygonSlice(set, get),
              ...timelineSlice(set, get),
              ...weatherSlice(set, get),
              ...uiSlice(set, get),
              config: defaultConfig,
              metrics: defaultMetrics,
              isInitialized: false
            };
            
            Object.assign(state, newState);
          });
        },

        updateMetrics: (newMetrics: Partial<PerformanceMetrics>) => {
          set(state => {
            Object.assign(state.metrics, newMetrics, {
              lastUpdated: new Date()
            });
          });
        }
      })),
      {
        name: 'weather-dashboard-storage',
        storage: createJSONStorage(() => localStorage),
        partialize: (state) => ({
          // Only persist these parts of the state
          polygons: state.polygons,
          timeline: {
            mode: state.timeline.mode,
            rangeStart: state.timeline.rangeStart,
            rangeEnd: state.timeline.rangeEnd,
            playbackSpeed: state.timeline.playbackSpeed,
            loop: state.timeline.loop
          },
          ui: {
            preferences: state.ui.preferences,
            sidebar: {
              isOpen: state.ui.sidebar.isOpen,
              activeTab: state.ui.sidebar.activeTab,
              width: state.ui.sidebar.width
            },
            mapViewport: state.ui.mapViewport
          },
          dataSources: state.dataSources,
          currentDataSourceId: state.currentDataSourceId
        }),
        version: 1,
        migrate: (persistedState: any, version: number) => {
          // Handle state migrations for future versions
          console.log(`Migrating state from version ${version}`);
          return persistedState;
        }
      }
    )
  )
);

// Store selectors for optimized subscriptions
export const selectPolygons = (state: DashboardStore) => state.polygons;
export const selectActivePolygons = (state: DashboardStore) => 
  state.polygons.filter(p => !p.isDeleted);
export const selectCurrentDataSource = (state: DashboardStore) => 
  state.dataSources.find(ds => ds.id === state.currentDataSourceId);
export const selectTimelineState = (state: DashboardStore) => state.timeline;
export const selectUIState = (state: DashboardStore) => state.ui;
export const selectWeatherCache = (state: DashboardStore) => state.weatherCache;