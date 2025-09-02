'use client';

import { 
  Thermometer, 
  Droplets, 
  Waves, 
  Sun, 
  Battery, 
  Zap,
  Radio,
  Clock,
  Package
} from 'lucide-react';

interface NodeDataProps {
  nodeData?: {
    node_id: number;
    timestamp: number;
    packets: number;
    sensors: {
      temperature?: { value: number; unit: string };
      soil_moisture?: { value: number; unit: string; status: string };
      water_level?: { value: number; unit: string; status: string };
      light?: { value: number; unit: string; condition: string };
      voltage?: { value: number; unit: string };
      current?: { value: number; unit: string };
      battery?: { value: number; unit: string; alert: string };
    };
    signal: {
      rssi: number;
      snr: number;
      distance_m: number;
      quality: string;
    };
  };
}

export default function NodeData({ nodeData }: NodeDataProps) {
  if (!nodeData) {
    return (
      <div className="bg-white rounded-lg shadow-lg border border-gray-200 p-6">
        <div className="flex items-center gap-2 mb-4">
          <Radio className="h-5 w-5 text-gray-400" />
          <h3 className="text-lg font-semibold text-gray-500">No Node Data</h3>
        </div>
        <p className="text-gray-400">Waiting for sensor data...</p>
      </div>
    );
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'optimal': return 'bg-green-100 text-green-800';
      case 'full': return 'bg-blue-100 text-blue-800';
      case 'critical': return 'bg-red-100 text-red-800';
      case 'warning': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getSignalColor = (quality: string) => {
    switch (quality) {
      case 'excellent': return 'bg-green-500';
      case 'good': return 'bg-blue-500';
      case 'fair': return 'bg-yellow-500';
      case 'poor': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  const formatTimestamp = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString();
  };

  return (
    <div className="bg-white rounded-lg shadow-lg border border-gray-200 p-6">
      <div className="mb-6">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <Radio className="h-5 w-5 text-blue-600" />
            <h3 className="text-lg font-semibold">Node {nodeData.node_id}</h3>
          </div>
          <div className="text-right text-sm text-gray-500">
            <div>Packet #{nodeData.packets}</div>
            <div>{formatTimestamp(nodeData.timestamp)}</div>
          </div>
        </div>
      </div>

      {/* Sensor Data Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 mb-6">
        {/* Temperature */}
        {nodeData.sensors.temperature && (
          <div className="flex items-center gap-3 p-3 bg-orange-50 rounded-lg">
            <Thermometer className="h-8 w-8 text-orange-600" />
            <div>
              <p className="text-sm text-gray-600">Temperature</p>
              <p className="font-bold text-lg">{nodeData.sensors.temperature.value}°C</p>
            </div>
          </div>
        )}

        {/* Soil Moisture */}
        {nodeData.sensors.soil_moisture && (
          <div className="flex items-center gap-3 p-3 bg-green-50 rounded-lg">
            <Droplets className="h-8 w-8 text-green-600" />
            <div>
              <p className="text-sm text-gray-600">Soil Moisture</p>
              <p className="font-bold text-lg">{nodeData.sensors.soil_moisture.value}%</p>
              <span className={`text-xs px-2 py-1 rounded-full ${getStatusColor(nodeData.sensors.soil_moisture.status)}`}>
                {nodeData.sensors.soil_moisture.status}
              </span>
            </div>
          </div>
        )}

        {/* Water Level */}
        {nodeData.sensors.water_level && (
          <div className="flex items-center gap-3 p-3 bg-blue-50 rounded-lg">
            <Waves className="h-8 w-8 text-blue-600" />
            <div>
              <p className="text-sm text-gray-600">Water Level</p>
              <p className="font-bold text-lg">{nodeData.sensors.water_level.value}%</p>
              <span className={`text-xs px-2 py-1 rounded-full ${getStatusColor(nodeData.sensors.water_level.status)}`}>
                {nodeData.sensors.water_level.status}
              </span>
            </div>
          </div>
        )}

        {/* Light */}
        {nodeData.sensors.light && (
          <div className="flex items-center gap-3 p-3 bg-yellow-50 rounded-lg">
            <Sun className="h-8 w-8 text-yellow-600" />
            <div>
              <p className="text-sm text-gray-600">Light</p>
              <p className="font-bold text-lg">{nodeData.sensors.light.value} lux</p>
              <span className={`text-xs px-2 py-1 rounded-full ${getStatusColor(nodeData.sensors.light.condition)}`}>
                {nodeData.sensors.light.condition}
              </span>
            </div>
          </div>
        )}

        {/* Voltage */}
        {nodeData.sensors.voltage && (
          <div className="flex items-center gap-3 p-3 bg-purple-50 rounded-lg">
            <Zap className="h-8 w-8 text-purple-600" />
            <div>
              <p className="text-sm text-gray-600">Voltage</p>
              <p className="font-bold text-lg">{nodeData.sensors.voltage.value}V</p>
            </div>
          </div>
        )}

        {/* Current */}
        {nodeData.sensors.current && (
          <div className="flex items-center gap-3 p-3 bg-indigo-50 rounded-lg">
            <Zap className="h-8 w-8 text-indigo-600" />
            <div>
              <p className="text-sm text-gray-600">Current</p>
              <p className="font-bold text-lg">{nodeData.sensors.current.value} mA</p>
            </div>
          </div>
        )}

        {/* Battery */}
        {nodeData.sensors.battery && (
          <div className="flex items-center gap-3 p-3 bg-red-50 rounded-lg">
            <Battery className="h-8 w-8 text-red-600" />
            <div>
              <p className="text-sm text-gray-600">Battery</p>
              <p className="font-bold text-lg">{nodeData.sensors.battery.value}%</p>
              {nodeData.sensors.battery.alert && nodeData.sensors.battery.alert !== 'ok' && (
                <span className={`text-xs px-2 py-1 rounded-full ${getStatusColor(nodeData.sensors.battery.alert)}`}>
                  {nodeData.sensors.battery.alert}
                </span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Signal Quality */}
      <div className="border-t pt-4">
        <h4 className="font-semibold mb-3 flex items-center gap-2">
          <Radio className="h-4 w-4" />
          Signal Quality
        </h4>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <p className="text-xs text-gray-500">RSSI</p>
            <p className="font-semibold">{nodeData.signal.rssi} dBm</p>
          </div>
          <div>
            <p className="text-xs text-gray-500">SNR</p>
            <p className="font-semibold">{nodeData.signal.snr} dB</p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Distance</p>
            <p className="font-semibold">{Math.round(nodeData.signal.distance_m)} m</p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Quality</p>
            <span className={`px-2 py-1 rounded-full text-xs font-medium text-white ${getSignalColor(nodeData.signal.quality)}`}>
              {nodeData.signal.quality}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
