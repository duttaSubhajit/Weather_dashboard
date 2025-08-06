import React, { useEffect } from 'react';
import { X, CheckCircle, XCircle, AlertTriangle, Info } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useDashboardStore } from '@/store/dashboardStore';
import { NotificationState } from '@/store/types';
import { cn } from '@/lib/utils';

export function NotificationContainer() {
  const { ui, removeNotification } = useDashboardStore();
  
  if (!ui.preferences.notifications || ui.notifications.length === 0) {
    return null;
  }

  return (
    <div className="fixed top-4 right-4 z-50 space-y-2 max-w-sm">
      {ui.notifications.map((notification) => (
        <NotificationCard
          key={notification.id}
          notification={notification}
          onClose={() => removeNotification(notification.id)}
        />
      ))}
    </div>
  );
}

interface NotificationCardProps {
  notification: NotificationState;
  onClose: () => void;
}

function NotificationCard({ notification, onClose }: NotificationCardProps) {
  const [isVisible, setIsVisible] = React.useState(false);

  // Animate in
  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), 100);
    return () => clearTimeout(timer);
  }, []);

  // Auto-close after duration
  useEffect(() => {
    if (notification.duration && notification.duration > 0) {
      const timer = setTimeout(() => {
        setIsVisible(false);
        setTimeout(onClose, 200); // Wait for animation
      }, notification.duration);
      
      return () => clearTimeout(timer);
    }
  }, [notification.duration, onClose]);

  const icons = {
    success: CheckCircle,
    error: XCircle,
    warning: AlertTriangle,
    info: Info
  };

  const colors = {
    success: 'border-green-200 bg-green-50 text-green-800',
    error: 'border-red-200 bg-red-50 text-red-800',
    warning: 'border-orange-200 bg-orange-50 text-orange-800',
    info: 'border-blue-200 bg-blue-50 text-blue-800'
  };

  const iconColors = {
    success: 'text-green-600',
    error: 'text-red-600',
    warning: 'text-orange-600',
    info: 'text-blue-600'
  };

  const Icon = icons[notification.type];

  return (
    <Card className={cn(
      'shadow-lg transition-all duration-200 transform',
      colors[notification.type],
      isVisible ? 'translate-x-0 opacity-100' : 'translate-x-full opacity-0'
    )}>
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          <Icon className={cn('h-5 w-5 mt-0.5 flex-shrink-0', iconColors[notification.type])} />
          
          <div className="flex-1 min-w-0">
            <div className="font-medium text-sm">{notification.title}</div>
            {notification.message && (
              <div className="text-sm opacity-90 mt-1">{notification.message}</div>
            )}
          </div>
          
          <Button
            variant="ghost"
            size="icon"
            onClick={() => {
              setIsVisible(false);
              setTimeout(onClose, 200);
            }}
            className="h-6 w-6 opacity-70 hover:opacity-100 -mt-1 -mr-1"
          >
            <X className="h-3 w-3" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}