import { StateCreator } from 'zustand';
import { 
  MapViewport, 
  DrawingState, 
  SidebarState, 
  TooltipState, 
  UIPreferences, 
  NotificationState 
} from '@/store/types';

export interface UISlice {
  // State
  ui: {
    mapViewport: MapViewport;
    drawing: DrawingState;
    sidebar: SidebarState;
    tooltip: TooltipState;
    preferences: UIPreferences;
    notifications: NotificationState[];
  };
  
  // Map actions
  setMapViewport: (viewport: Partial<MapViewport>) => void;
  
  // Drawing actions
  setDrawingMode: (mode: DrawingState['mode']) => void;
  toggleDrawing: () => void;
  setSnapToGrid: (snap: boolean) => void;
  
  // Sidebar actions
  toggleSidebar: () => void;
  setSidebarTab: (tab: SidebarState['activeTab']) => void;
  setSidebarWidth: (width: number) => void;
  
  // Tooltip actions
  showTooltip: (position: { x: number; y: number }, content: React.ReactNode, polygonId?: string) => void;
  hideTooltip: () => void;
  
  // Preferences
  updatePreferences: (preferences: Partial<UIPreferences>) => void;
  
  // Notifications
  addNotification: (notification: Omit<NotificationState, 'id' | 'isVisible' | 'createdAt'>) => void;
  removeNotification: (id: string) => void;
  clearNotifications: () => void;
}

const defaultMapViewport: MapViewport = {
  center: {
    lat: parseFloat(process.env.NEXT_PUBLIC_DEFAULT_LATITUDE || '22.5726'),
    lng: parseFloat(process.env.NEXT_PUBLIC_DEFAULT_LONGITUDE || '88.3639')
  },
  zoom: 12,
  bearing: 0,
  pitch: 0
};

const defaultDrawingState: DrawingState = {
  isActive: false,
  mode: 'polygon',
  currentPoints: [],
  snapToGrid: false,
  gridSize: 0.001,
  minPoints: 3,
  maxPoints: 12
};

const defaultSidebarState: SidebarState = {
  isOpen: true,
  activeTab: 'polygons',
  width: 320,
  isResizing: false
};

const defaultTooltipState: TooltipState = {
  isVisible: false,
  position: { x: 0, y: 0 },
  content: null
};

const defaultPreferences: UIPreferences = {
  theme: 'light',
  animations: true,
  showGrid: false,
  showCoordinates: true,
  showTooltips: true,
  autoSave: true,
  notifications: true
};

export const uiSlice: StateCreator<
  UISlice,
  [["zustand/immer", never]],
  [],
  UISlice
> = (set, get) => ({
  // Initial state
  ui: {
    mapViewport: defaultMapViewport,
    drawing: defaultDrawingState,
    sidebar: defaultSidebarState,
    tooltip: defaultTooltipState,
    preferences: defaultPreferences,
    notifications: []
  },

  // Map viewport actions
  setMapViewport: (viewport: Partial<MapViewport>) => {
    set(state => {
      Object.assign(state.ui.mapViewport, viewport);
    });
  },

  // Drawing actions
  setDrawingMode: (mode: DrawingState['mode']) => {
    set(state => {
      state.ui.drawing.mode = mode;
    });
  },

  toggleDrawing: () => {
    set(state => {
      state.ui.drawing.isActive = !state.ui.drawing.isActive;
      if (!state.ui.drawing.isActive) {
        state.ui.drawing.currentPoints = [];
      }
    });
  },

  setSnapToGrid: (snap: boolean) => {
    set(state => {
      state.ui.drawing.snapToGrid = snap;
    });
  },

  // Sidebar actions
  toggleSidebar: () => {
    set(state => {
      state.ui.sidebar.isOpen = !state.ui.sidebar.isOpen;
    });
  },

  setSidebarTab: (tab: SidebarState['activeTab']) => {
    set(state => {
      state.ui.sidebar.activeTab = tab;
    });
  },

  setSidebarWidth: (width: number) => {
    set(state => {
      state.ui.sidebar.width = Math.max(280, Math.min(width, 600));
    });
  },

  // Tooltip actions
  showTooltip: (position: { x: number; y: number }, content: React.ReactNode, polygonId?: string) => {
    set(state => {
      state.ui.tooltip = {
        isVisible: true,
        position,
        content,
        polygonId
      };
    });
  },

  hideTooltip: () => {
    set(state => {
      state.ui.tooltip.isVisible = false;
    });
  },

  // Preferences
  updatePreferences: (preferences: Partial<UIPreferences>) => {
    set(state => {
      Object.assign(state.ui.preferences, preferences);
    });
  },

  // Notifications
  addNotification: (notification: Omit<NotificationState, 'id' | 'isVisible' | 'createdAt'>) => {
    const id = `notification_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const newNotification: NotificationState = {
      ...notification,
      id,
      isVisible: true,
      createdAt: new Date()
    };

    set(state => {
      state.ui.notifications.push(newNotification);
    });

    // Auto-remove notification after duration
    if (notification.duration && notification.duration > 0) {
      setTimeout(() => {
        get().removeNotification(id);
      }, notification.duration);
    }
  },

  removeNotification: (id: string) => {
    set(state => {
      state.ui.notifications = state.ui.notifications.filter(n => n.id !== id);
    });
  },

  clearNotifications: () => {
    set(state => {
      state.ui.notifications = [];
    });
  }
});

// Export store instance
export { useDashboardStore } from './dashboardStore';