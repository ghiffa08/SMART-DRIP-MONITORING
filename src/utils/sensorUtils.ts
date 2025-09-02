// Utility functions for sensor data calculations

// Battery calculation for Li-ion 3.7V
export const calculateBatteryPercentage = (voltage: number): number => {
  // Li-ion battery curve (more accurate)
  // 4.2V = 100%, 4.0V = 90%, 3.8V = 70%, 3.6V = 40%, 3.4V = 20%, 3.0V = 0%
  
  const voltageMap = [
    { voltage: 4.2, percentage: 100 },
    { voltage: 4.1, percentage: 95 },
    { voltage: 4.0, percentage: 90 },
    { voltage: 3.9, percentage: 80 },
    { voltage: 3.8, percentage: 70 },
    { voltage: 3.7, percentage: 50 },
    { voltage: 3.6, percentage: 40 },
    { voltage: 3.5, percentage: 30 },
    { voltage: 3.4, percentage: 20 },
    { voltage: 3.3, percentage: 15 },
    { voltage: 3.2, percentage: 10 },
    { voltage: 3.1, percentage: 5 },
    { voltage: 3.0, percentage: 0 }
  ];

  // Find the closest voltage points for interpolation
  if (voltage >= 4.2) return 100;
  if (voltage <= 3.0) return 0;

  for (let i = 0; i < voltageMap.length - 1; i++) {
    const upper = voltageMap[i];
    const lower = voltageMap[i + 1];

    if (voltage <= upper.voltage && voltage >= lower.voltage) {
      // Linear interpolation
      const ratio = (voltage - lower.voltage) / (upper.voltage - lower.voltage);
      const percentage = lower.percentage + ratio * (upper.percentage - lower.percentage);
      return Math.round(percentage);
    }
  }

  return 0;
};

// Water level calculation for tank/toren
export const calculateWaterLevelPercentage = (
  levelCm: number, 
  maxCm: number = 100
): number => {
  if (levelCm <= 0) return 0;
  if (levelCm >= maxCm) return 100;
  
  return Math.round((levelCm / maxCm) * 100);
};

// Get battery status based on percentage
export const getBatteryStatus = (percentage: number): 'good' | 'warning' | 'danger' => {
  if (percentage >= 50) return 'good';
  if (percentage >= 20) return 'warning';
  return 'danger';
};

// Get water level status
export const getWaterLevelStatus = (percentage: number): 'good' | 'warning' | 'danger' => {
  if (percentage >= 70) return 'good';
  if (percentage >= 30) return 'warning';
  return 'danger';
};

// Get sensor value status based on thresholds
export const getSensorStatus = (
  value: number, 
  thresholds: { good: number; warning: number },
  inverse: boolean = false
): 'good' | 'warning' | 'danger' => {
  if (inverse) {
    // For values where lower is better (like temperature in hot conditions)
    if (value <= thresholds.good) return 'good';
    if (value <= thresholds.warning) return 'warning';
    return 'danger';
  } else {
    // For values where higher is better (like moisture, pH)
    if (value >= thresholds.good) return 'good';
    if (value >= thresholds.warning) return 'warning';
    return 'danger';
  }
};

// Format timestamp for display
export const formatTimestamp = (timestamp: string | number): string => {
  const date = new Date(timestamp);
  return date.toLocaleString('id-ID', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
};

// Convert voltage to battery health status
export const getBatteryHealth = (voltage: number): string => {
  if (voltage >= 4.0) return 'Excellent';
  if (voltage >= 3.8) return 'Good';
  if (voltage >= 3.6) return 'Fair';
  if (voltage >= 3.4) return 'Poor';
  return 'Critical';
};

// Get water level description
export const getWaterLevelDescription = (percentage: number): string => {
  if (percentage >= 90) return 'Penuh';
  if (percentage >= 70) return 'Tinggi';
  if (percentage >= 50) return 'Sedang';
  if (percentage >= 30) return 'Rendah';
  if (percentage >= 10) return 'Sangat Rendah';
  return 'Kosong';
};
