import React from 'react';
import { CloudRain, Loader2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

export function LoadingScreen() {
  return (
    <div className="h-screen w-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-green-50">
      <Card className="w-96">
        <CardContent className="p-8 text-center">
          <div className="flex justify-center mb-4">
            <CloudRain className="h-12 w-12 text-primary animate-pulse" />
          </div>
          
          <h1 className="text-xl font-bold text-gray-800 mb-2">
            Weather Dashboard
          </h1>
          
          <p className="text-sm text-muted-foreground mb-6">
            Initializing real-time weather monitoring system...
          </p>
          
          <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Loading components and data sources</span>
          </div>
          
          <div className="mt-6 space-y-2">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>✓ Store initialization</span>
              <span>✓ UI components</span>
            </div>
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>✓ Weather API setup</span>
              <span>⏳ Cache warming</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
