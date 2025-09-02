'use client';

import { Wifi, Server, Clock, Package } from 'lucide-react';

interface GatewayInfoProps {
  gatewayStatus?: string;
  gatewayInfo?: {
    device?: string;
    ip?: string;
    rssi?: number;
    uptime?: number;
    total_packets?: number;
    memory_usage?: number;
    cpu_temperature?: number;
  };
}

export default function GatewayInfo({ gatewayStatus = 'offline', gatewayInfo }: GatewayInfoProps) {
  const formatUptime = (uptimeMs: number) => {
    const hours = Math.floor(uptimeMs / (1000 * 60 * 60));
    const minutes = Math.floor((uptimeMs % (1000 * 60 * 60)) / (1000 * 60));
    return `${hours}h ${minutes}m`;
  };

  const getSignalQuality = (rssi: number) => {
    if (rssi > -50) return { quality: 'Excellent', color: 'bg-green-500' };
    if (rssi > -60) return { quality: 'Good', color: 'bg-blue-500' };
    if (rssi > -70) return { quality: 'Fair', color: 'bg-yellow-500' };
    return { quality: 'Poor', color: 'bg-red-500' };
  };

  return (
    <div className="bg-white rounded-lg shadow-lg border border-gray-200 p-6">
      <div className="mb-4">
        <div className="flex items-center gap-2 mb-2">
          <Server className="h-5 w-5 text-blue-600" />
          <h3 className="text-lg font-semibold">Gateway Status</h3>
          <span 
            className={`px-2 py-1 rounded-full text-xs font-medium ${
              gatewayStatus === 'online' 
                ? 'bg-green-100 text-green-800' 
                : 'bg-red-100 text-red-800'
            }`}
          >
            {gatewayStatus}
          </span>
        </div>
      </div>
      
      <div className="space-y-4">
        {gatewayInfo && (
          <>
            {/* Device Info */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-600">Device</p>
                <p className="font-semibold">{gatewayInfo.device || 'Unknown'}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">IP Address</p>
                <p className="font-semibold font-mono text-sm">{gatewayInfo.ip || 'N/A'}</p>
              </div>
            </div>

            {/* Signal Info */}
            {gatewayInfo.rssi && (
              <div className="flex items-center gap-3">
                <Wifi className="h-4 w-4 text-blue-600" />
                <div className="flex-1">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">WiFi Signal</span>
                    <span 
                      className={`px-2 py-1 rounded-full text-xs font-medium text-white ${
                        getSignalQuality(gatewayInfo.rssi).color
                      }`}
                    >
                      {getSignalQuality(gatewayInfo.rssi).quality}
                    </span>
                  </div>
                  <p className="font-semibold">{gatewayInfo.rssi} dBm</p>
                </div>
              </div>
            )}

            {/* Uptime */}
            {gatewayInfo.uptime && (
              <div className="flex items-center gap-3">
                <Clock className="h-4 w-4 text-green-600" />
                <div>
                  <p className="text-sm text-gray-600">Uptime</p>
                  <p className="font-semibold">{formatUptime(gatewayInfo.uptime)}</p>
                </div>
              </div>
            )}

            {/* Packets */}
            {gatewayInfo.total_packets && (
              <div className="flex items-center gap-3">
                <Package className="h-4 w-4 text-purple-600" />
                <div>
                  <p className="text-sm text-gray-600">Total Packets</p>
                  <p className="font-semibold">{gatewayInfo.total_packets.toLocaleString()}</p>
                </div>
              </div>
            )}

            {/* System Stats */}
            <div className="grid grid-cols-2 gap-4 pt-2 border-t">
              {gatewayInfo.memory_usage && (
                <div>
                  <p className="text-xs text-gray-500">Memory</p>
                  <p className="font-semibold text-sm">{gatewayInfo.memory_usage}%</p>
                </div>
              )}
              {gatewayInfo.cpu_temperature && (
                <div>
                  <p className="text-xs text-gray-500">CPU Temp</p>
                  <p className="font-semibold text-sm">{gatewayInfo.cpu_temperature}°C</p>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
