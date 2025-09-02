import React from 'react';
import { Signal, SignalHigh, SignalLow, SignalMedium } from 'lucide-react';

interface LoRaStatusProps {
  rssi?: number;
  snr?: number;
  isConnected: boolean;
  lastUpdate?: string;
  className?: string;
}

export const LoRaStatus: React.FC<LoRaStatusProps> = ({
  rssi = -100,
  snr = 0,
  isConnected,
  lastUpdate,
  className = ''
}) => {
  const getSignalStrength = (rssi: number) => {
    if (rssi >= -50) return { level: 'excellent', icon: SignalHigh, color: 'text-green-400' };
    if (rssi >= -70) return { level: 'good', icon: SignalMedium, color: 'text-blue-400' };
    if (rssi >= -90) return { level: 'fair', icon: SignalLow, color: 'text-yellow-400' };
    return { level: 'poor', icon: Signal, color: 'text-red-400' };
  };

  const signal = getSignalStrength(rssi);

  return (
    <div className={`bg-black/20 backdrop-blur-sm border border-white/10 rounded-xl p-4 ${className}`}>
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <h3 className="text-sm font-medium text-gray-400">LoRa Connection</h3>
          <div className="flex items-center space-x-2">
            <signal.icon className={`w-5 h-5 ${signal.color}`} />
            <span className="text-white font-medium capitalize">{signal.level}</span>
          </div>
        </div>
        
        <div className="text-right space-y-1">
          <div className="text-xs text-gray-400">
            RSSI: <span className={signal.color}>{rssi} dBm</span>
          </div>
          <div className="text-xs text-gray-400">
            SNR: <span className="text-white">{snr.toFixed(1)} dB</span>
          </div>
          {lastUpdate && (
            <div className="text-xs text-gray-500">
              {new Date(lastUpdate).toLocaleTimeString('id-ID')}
            </div>
          )}
        </div>
      </div>
      
      <div className="mt-3">
        <div className={`px-2 py-1 rounded-full text-xs font-medium inline-flex items-center ${
          isConnected ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'
        }`}>
          <div className={`w-2 h-2 rounded-full mr-2 ${
            isConnected ? 'bg-green-400 animate-pulse' : 'bg-red-400'
          }`} />
          {isConnected ? 'Connected' : 'Disconnected'}
        </div>
      </div>
    </div>
  );
};

export default LoRaStatus;
