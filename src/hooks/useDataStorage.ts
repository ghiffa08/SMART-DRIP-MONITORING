import { useState, useEffect, useCallback } from 'react';
import { format } from 'date-fns';
import { calculateBatteryPercentage, calculateWaterLevelPercentage } from '@/utils/sensorUtils';

export interface SensorData {
  moisture: number;
  temperature: number;
  ph: number;
  battery_voltage: number;
  battery_percentage: number;
  water_level_cm: number;
  water_level_percentage: number;
  light?: number;
  rssi?: number;
  snr?: number;
  packets?: number;
  node_id?: string;
  timestamp?: string;
}

export interface HistoricalData {
  period: string;
  moisture: number;
  temperature: number;
  ph: number;
  battery_voltage: number;
  battery_percentage: number;
  water_level_cm: number;
  water_level_percentage: number;
  data_points: number;
  first_reading: string;
  last_reading: string;
}

export type TimeInterval = 'minute' | 'hour' | 'day' | 'week';

export const useDataStorage = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Save sensor data to database
  const saveSensorData = useCallback(async (data: Omit<SensorData, 'battery_percentage' | 'water_level_percentage' | 'timestamp'>) => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/sensor', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        throw new Error('Failed to save sensor data');
      }

      const result = await response.json();
      return result;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error';
      setError(errorMessage);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Get latest sensor reading
  const getLatestReading = useCallback(async (): Promise<SensorData | null> => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/sensor?action=latest');
      
      if (!response.ok) {
        throw new Error('Failed to fetch latest reading');
      }

      const data = await response.json();
      return data;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error';
      setError(errorMessage);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Get historical data with time intervals
  const getHistoricalData = useCallback(async (
    interval: TimeInterval = 'hour',
    limit: number = 50
  ): Promise<HistoricalData[]> => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/sensor?action=history&interval=${interval}&limit=${limit}`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch historical data');
      }

      const data = await response.json();
      return data;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error';
      setError(errorMessage);
      return [];
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Get sensor statistics
  const getSensorStats = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/sensor?action=stats');
      
      if (!response.ok) {
        throw new Error('Failed to fetch sensor stats');
      }

      const data = await response.json();
      return data;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error';
      setError(errorMessage);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  return {
    saveSensorData,
    getLatestReading,
    getHistoricalData,
    getSensorStats,
    isLoading,
    error,
  };
};

// Hook for real-time data with auto-save
export const useRealtimeData = () => {
  // Initialize with default values to prevent undefined errors
  const [currentData, setCurrentData] = useState<SensorData>({
    moisture: 50,
    temperature: 25,
    ph: 7.0,
    battery_voltage: 3.7,
    battery_percentage: 75,
    water_level_cm: 50,
    water_level_percentage: 50,
    light: 500,
    rssi: -70,
    snr: 10,
    packets: 0,
    node_id: '1',
    timestamp: new Date().toISOString()
  });
  const [historicalData, setHistoricalData] = useState<HistoricalData[]>([]);
  const [timeInterval, setTimeInterval] = useState<TimeInterval>('hour');
  const { saveSensorData, getHistoricalData, isLoading, error } = useDataStorage();

  // Update current data and save to database
  const updateSensorData = useCallback(async (data: any) => {
    // Accept flexible incoming shape (may include battery_percentage already)
    const maxWaterLevel = parseInt(process.env.NEXT_PUBLIC_WATER_LEVEL_MAX_CM || '100');
    let waterLevelCm = data.water_level_cm;

    // If only percentage provided (water_level or water_level_percentage) but no cm
    if ((waterLevelCm === undefined || waterLevelCm === null) && data.water_level_percentage !== undefined) {
      waterLevelCm = (data.water_level_percentage / 100) * maxWaterLevel;
    }

    // If provided value seems like percentage (0-100) and original schema put % in sensors.water_level.value
    if (typeof waterLevelCm === 'number' && waterLevelCm <= 100 && maxWaterLevel > 0 && data._source !== 'cm') {
      // treat as percentage convert to cm
      waterLevelCm = (waterLevelCm / 100) * maxWaterLevel;
    }

    const batteryVoltage = data.battery_voltage ?? 3.7;
    const derivedBatteryPct = calculateBatteryPercentage(batteryVoltage);
    const batteryPercentage = data.battery_percentage !== undefined ? data.battery_percentage : (data.battery_percentage_node !== undefined ? data.battery_percentage_node : derivedBatteryPct);
    const waterLevelPercentage = calculateWaterLevelPercentage(waterLevelCm ?? 0, maxWaterLevel);

    const fullData: SensorData = {
      moisture: data.moisture ?? 50,
      temperature: data.temperature ?? 25,
      ph: data.ph ?? 7.0,
      battery_voltage: batteryVoltage,
      battery_percentage: batteryPercentage,
      water_level_cm: waterLevelCm ?? 0,
      water_level_percentage: waterLevelPercentage,
      light: data.light ?? 0,
      rssi: data.rssi ?? -70,
      snr: data.snr ?? 10,
      packets: data.packets ?? 0,
      node_id: data.node_id?.toString() ?? '1',
      timestamp: new Date().toISOString()
    };

    setCurrentData(fullData);

    // TODO: Save to database (currently disabled to avoid API errors)
    // try {
    //   await saveSensorData(data);
    // } catch (err) {
    //   console.error('Failed to save sensor data:', err);
    // }
  }, []);

  // Refresh historical data
  const refreshHistoricalData = useCallback(async () => {
    // TODO: Implement when database API is ready
    // try {
    //   const data = await getHistoricalData(timeInterval, 50);
    //   setHistoricalData(data);
    // } catch (err) {
    //   console.error('Failed to refresh historical data:', err);
    // }
  }, [timeInterval]);

  // Auto-refresh historical data when interval changes
  useEffect(() => {
    refreshHistoricalData();
  }, [timeInterval, refreshHistoricalData]);

  return {
    currentData,
    historicalData,
    timeInterval,
    setTimeInterval,
    updateSensorData,
    refreshHistoricalData,
    isLoading,
    error,
  };
};
