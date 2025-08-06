import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from '@/components/ui/tooltip';
import { 
  Palette, 
  Plus, 
  Trash2, 
  RotateCcw,
  Eye,
  EyeOff,
  Settings2,
  Download,
  Upload
} from 'lucide-react';
import { useDashboardStore } from '@/store/dashboardStore';
import { validateThresholds } from '@/utils/color/thresholds';
import { ColorThreshold } from '@/store/types/dataSource';
import { cn } from '@/lib/utils';

export function ThresholdConfig() {
  const [editingThreshold, setEditingThreshold] = useState<string | null>(null);
  const [showAdvanced, setShowAdvanced] = useState(false);
  
  const {
    dataSources,
    currentDataSourceId,
    updateDataSource,
    ui
  } = useDashboardStore();

  const currentDataSource = dataSources.find(ds => ds.id === currentDataSourceId);
  
  if (!currentDataSource) {
    return (
      <div className="p-4">
        <Card>
          <CardContent className="p-6 text-center">
            <Palette className="h-12 w-12 text-muted-foreground mx-auto mb-4 opacity-50" />
            <p className="text-sm text-muted-foreground">
              No data source selected. Please select a data source first.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Add new threshold
  const addThreshold = () => {
    const newThreshold: ColorThreshold = {
      id: `threshold_${Date.now()}`,
      min: 0,
      max: 10,
      color: '#3b82f6',
      label: 'New Range',
      description: ''
    };
    
    const updatedThresholds = [...currentDataSource.thresholds, newThreshold];
    updateDataSource(currentDataSourceId, { thresholds: updatedThresholds });
  };

  // Update threshold
  const updateThreshold = (
    thresholdId: string, 
    field: keyof ColorThreshold, 
    value: any
  ) => {
    const updatedThresholds = currentDataSource.thresholds.map(t =>
      t.id === thresholdId ? { ...t, [field]: value } : t
    );
    updateDataSource(currentDataSourceId, { thresholds: updatedThresholds });
  };

  // Remove threshold
  const removeThreshold = (thresholdId: string) => {
    const updatedThresholds = currentDataSource.thresholds.filter(t => t.id !== thresholdId);
    updateDataSource(currentDataSourceId, { thresholds: updatedThresholds });
  };

  // Reset to default thresholds
  const resetToDefaults = () => {
    updateDataSource(currentDataSourceId, { 
      thresholds: [...currentDataSource.defaultThresholds] 
    });
  };

  // Export thresholds
  const exportThresholds = () => {
    const exportData = {
      dataSourceId: currentDataSourceId,
      thresholds: currentDataSource.thresholds,
      exportDate: new Date().toISOString()
    };
    
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `thresholds-${currentDataSource.name.toLowerCase().replace(/\s+/g, '-')}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Validate current thresholds
  const validation = validateThresholds(currentDataSource.thresholds);

  return (
    <TooltipProvider>
      <div className="h-full flex flex-col overflow-y-auto">
        {/* Header */}
        <div className="p-4 border-b">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-semibold flex items-center gap-2">
                <Palette className="h-4 w-4" />
                Color Thresholds
              </h3>
              <p className="text-xs text-muted-foreground">
                Configure visualization colors for {currentDataSource.name}
              </p>
            </div>
            <div className="flex gap-1">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => setShowAdvanced(!showAdvanced)}
                  >
                    <Settings2 className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Advanced settings</TooltipContent>
              </Tooltip>
            </div>
          </div>

          {/* Data Source Info */}
          <Card className="bg-muted/50">
            <CardContent className="p-3">
              <div className="flex items-center justify-between text-xs">
                <div>
                  <div className="font-medium">{currentDataSource.parameter.name}</div>
                  <div className="text-muted-foreground">Unit: {currentDataSource.parameter.unit}</div>
                </div>
                <div className="text-right">
                  <div className="font-medium">{currentDataSource.thresholds.length} ranges</div>
                  <div className={cn(
                    "text-muted-foreground",
                    !validation.isValid && "text-destructive"
                  )}>
                    {validation.isValid ? 'Valid' : 'Invalid'}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Validation Errors */}
          {!validation.isValid && (
            <Card className="bg-destructive/5 border-destructive/20 mt-2">
              <CardContent className="p-3">
                <div className="text-xs text-destructive">
                  <div className="font-medium mb-1">Configuration Issues:</div>
                  <ul className="space-y-1 list-disc list-inside">
                    {validation.errors.map((error, index) => (
                      <li key={index}>{error}</li>
                    ))}
                  </ul>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Threshold List */}
        <div className="flex-1 p-4 space-y-3">
          {currentDataSource.thresholds
            .sort((a, b) => a.min - b.min)
            .map((threshold, index) => {
              const isEditing = editingThreshold === threshold.id;
              
              return (
                <Card 
                  key={threshold.id}
                  className={cn(
                    "transition-all duration-200",
                    isEditing && "ring-2 ring-primary ring-offset-2"
                  )}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      {/* Color Preview */}
                      <div className="flex-shrink-0 mt-1">
                        <input
                          type="color"
                          value={threshold.color}
                          onChange={(e) => updateThreshold(threshold.id, 'color', e.target.value)}
                          className="w-8 h-8 rounded border cursor-pointer"
                          title="Change color"
                        />
                      </div>

                      {/* Threshold Details */}
                      <div className="flex-1 space-y-2">
                        {/* Label */}
                        <div>
                          <input
                            type="text"
                            value={threshold.label}
                            onChange={(e) => updateThreshold(threshold.id, 'label', e.target.value)}
                            className="w-full text-sm font-medium bg-transparent border-none p-0 focus:outline-none focus:ring-0"
                            placeholder="Range label"
                          />
                        </div>

                        {/* Range Values */}
                        <div className="flex items-center gap-2 text-sm">
                          <input
                            type="number"
                            value={threshold.min === -Infinity ? '' : threshold.min}
                            onChange={(e) => {
                              const value = e.target.value === '' ? -Infinity : parseFloat(e.target.value);
                              updateThreshold(threshold.id, 'min', value);
                            }}
                            className="w-20 px-2 py-1 border rounded text-center"
                            placeholder="Min"
                          />
                          <span className="text-muted-foreground">to</span>
                          <input
                            type="number"
                            value={threshold.max === Infinity ? '' : threshold.max}
                            onChange={(e) => {
                              const value = e.target.value === '' ? Infinity : parseFloat(e.target.value);
                              updateThreshold(threshold.id, 'max', value);
                            }}
                            className="w-20 px-2 py-1 border rounded text-center"
                            placeholder="Max"
                          />
                          <span className="text-xs text-muted-foreground font-mono">
                            {currentDataSource.parameter.unit}
                          </span>
                        </div>

                        {/* Description */}
                        {showAdvanced && (
                          <input
                            type="text"
                            value={threshold.description || ''}
                            onChange={(e) => updateThreshold(threshold.id, 'description', e.target.value)}
                            className="w-full text-xs text-muted-foreground bg-transparent border-none p-0 focus:outline-none focus:ring-0"
                            placeholder="Optional description"
                          />
                        )}
                      </div>

                      {/* Actions */}
                      <div className="flex-shrink-0">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => removeThreshold(threshold.id)}
                          className="h-8 w-8 text-destructive hover:text-destructive"
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>

                    {/* Threshold Preview */}
                    <div className="mt-3 pt-3 border-t">
                      <div className="h-2 rounded overflow-hidden" style={{ backgroundColor: threshold.color }} />
                      <div className="flex justify-between text-xs text-muted-foreground mt-1">
                        <span>
                          {threshold.min === -Infinity ? '< ' : threshold.min}
                          {threshold.min !== -Infinity && threshold.max !== Infinity ? ' - ' : ''}
                          {threshold.max === Infinity ? '+' : threshold.max}
                        </span>
                        <span>{threshold.label}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}

          {/* Add Threshold Button */}
          <Button
            variant="outline"
            onClick={addThreshold}
            className="w-full border-dashed"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Color Range
          </Button>
        </div>

        {/* Actions */}
        <div className="p-4 border-t space-y-2">
          {/* Combined Preview */}
          <Card className="bg-muted/50">
            <CardContent className="p-3">
              <div className="text-xs font-medium mb-2">Combined Color Scale</div>
              <div className="flex h-6 rounded overflow-hidden">
                {currentDataSource.thresholds
                  .sort((a, b) => a.min - b.min)
                  .map((threshold) => (
                    <div
                      key={threshold.id}
                      className="flex-1"
                      style={{ backgroundColor: threshold.color }}
                      title={`${threshold.label}: ${threshold.min} - ${threshold.max}`}
                    />
                  ))}
              </div>
              <div className="flex justify-between text-xs text-muted-foreground mt-1">
                <span>Low</span>
                <span>High</span>
              </div>
            </CardContent>
          </Card>

          {/* Action Buttons */}
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={resetToDefaults}
              className="flex-1"
            >
              <RotateCcw className="h-3 w-3 mr-1" />
              Reset
            </Button>
            
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={exportThresholds}
                >
                  <Download className="h-3 w-3" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Export thresholds</TooltipContent>
            </Tooltip>
            
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => {/* TODO: Import thresholds */}}
                >
                  <Upload className="h-3 w-3" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Import thresholds</TooltipContent>
            </Tooltip>
          </div>
        </div>
      </div>
    </TooltipProvider>
  );
}
