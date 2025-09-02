'use client';

import { useState, useEffect, useRef } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';
import { 
  Thermometer, 
  Battery, 
  Droplets, 
  Sun, 
  Radio, 
  Signal, 
  Activity,
  Wifi,
  WifiOff,
  History,
  Download,
  Waves,
  TestTube
} from 'lucide-react';
import { useRealtimeData, TimeInterval } from '@/hooks/useDataStorage';
import TimeIntervalSelector from '@/components/TimeIntervalSelector';
import { LoRaStatus } from '@/components/LoRaStatus';
import GatewayInfo from '@/components/GatewayInfo';
import NodeData from '@/components/NodeData';
import { format } from 'date-fns';

// MQTT Hook with Database Integration - Enhanced Smart Drip Connection
// Responsibilities:
// - Establish resilient MQTT connection using env vars & fallbacks
// - Subscribe to gateway + node data topics
// - Parse complete /data payloads (preferred) or assemble from individual sensor topics if needed
// - Forward normalized sensor data to updateSensorData()
// - Expose connection + last node data for UI
const useMQTT = (topics: string[], updateSensorData: any) => {
  const [isConnected, setIsConnected] = useState(false);
  const [lastMessage, setLastMessage] = useState<any>(null);
  const [connectionStatus, setConnectionStatus] = useState<'disconnected' | 'connecting' | 'connected'>('disconnected');
  const [gatewayStatus, setGatewayStatus] = useState<string>('offline');
  const [gatewayInfo, setGatewayInfo] = useState<any>(null);
  const [nodeData, setNodeData] = useState<any>(null);
  
  const mqttClientRef = useRef<any>(null);
  const reconnectTimeoutRef = useRef<any>(null);
  const isConnectingRef = useRef<boolean>(false);

  // Build list of possible WebSocket brokers (primary first)
  const brokerEnv = typeof window !== 'undefined' ? (process.env.NEXT_PUBLIC_MQTT_BROKER || '').trim() : '';
  const brokerAlt1 = typeof window !== 'undefined' ? (process.env.NEXT_PUBLIC_MQTT_BROKER_ALT1 || '').trim() : '';
  const brokerAlt2 = typeof window !== 'undefined' ? (process.env.NEXT_PUBLIC_MQTT_BROKER_ALT2 || '').trim() : '';

  // Build URL variants from a base (add/remove typical websocket paths)
  const buildVariants = (url: string): string[] => {
    if (!url) return [];
    try {
      const u = new URL(url);
      const base = `${u.protocol}//${u.host}`;
      const path = u.pathname.replace(/\/$/, '');
      const variants = new Set<string>();
      // Original
      variants.add(url);
      // Base root
      variants.add(base);
      // Add /mqtt
      variants.add(base + '/mqtt');
      // Add /ws
      variants.add(base + '/ws');
      // If original had /mqtt, also try /ws and root
      if (path && path !== '') variants.add(base + path);
      return Array.from(variants);
    } catch {
      return [url];
    }
  };
  const fallbacks = [
    ...buildVariants(brokerEnv),
    ...buildVariants(brokerAlt1),
    ...buildVariants(brokerAlt2),
    'ws://144.217.86.1:8084/ws',
    'ws://144.217.86.1:9001/mqtt',
    'ws://144.217.86.1:8083/mqtt'
  ].filter((v, i, arr) => !!v && arr.indexOf(v) === i);

  const MQTT_BASE_CONFIG = {
    username: process.env.NEXT_PUBLIC_MQTT_USERNAME || 'ghiffa',
    password: process.env.NEXT_PUBLIC_MQTT_PASSWORD || 'secret404!',
    clientId: `smart-drip-${Math.random().toString(36).substr(2, 9)}`
  };

  // Temporary store for partial sensor values when /data not published
  const partialNodeCache = useRef<Record<string, any>>({});

  useEffect(() => {
    let mounted = true;

  const connectMqtt = async (brokerIndex: number = 0) => {
      if (!mounted || isConnectingRef.current || mqttClientRef.current?.connected) return;
      if (brokerIndex >= fallbacks.length) {
        console.error('❌ All MQTT broker fallbacks failed');
        setConnectionStatus('disconnected');
        return;
      }

      const broker = fallbacks[brokerIndex];

      try {
        isConnectingRef.current = true;
        setConnectionStatus('connecting');
        console.log(`🔌 Connecting to Smart Drip MQTT broker [${brokerIndex + 1}/${fallbacks.length}]: ${broker}`);

        if (typeof window === 'undefined') {
          console.log('❌ MQTT only works on client side');
          isConnectingRef.current = false;
          return;
        }

        // Clean previous client
        if (mqttClientRef.current) {
          try { mqttClientRef.current.end(true); } catch {}
          mqttClientRef.current = null;
        }

        const mqtt = await import('mqtt');
        const connectFn = mqtt.connect || (mqtt as any).default?.connect;
        if (typeof connectFn !== 'function') throw new Error('MQTT connect function not available');

    const client = connectFn(broker, {
          username: MQTT_BASE_CONFIG.username,
            password: MQTT_BASE_CONFIG.password,
            clientId: MQTT_BASE_CONFIG.clientId,
            clean: true,
      connectTimeout: 7000,
            reconnectPeriod: 0, // we handle manual backoff
            keepalive: 60,
      protocolVersion: 4
          });

        mqttClientRef.current = client;
        console.log('📡 MQTT client created');

        // Connection watchdog: if not connected within timeout, force next fallback
  const watchdog = setTimeout(() => {
          if (!client.connected) {
            console.warn('⏱️ MQTT connect timeout, moving to next broker');
            try { client.end(true); } catch {}
          }
        }, 8000);

        client.on('connect', () => {
          if (!mounted) return;
          console.log(`✅ Connected to Smart Drip MQTT broker: ${broker}`);
          setIsConnected(true);
          setConnectionStatus('connected');
          isConnectingRef.current = false;
          clearTimeout(watchdog);
          // Subscribe to topics after slight delay
          setTimeout(() => {
            if (!mounted || !client.connected) return;
            console.log('📡 Subscribing to Smart Drip topics...');
            const smartDripTopics = Array.from(new Set([
              'smartdrip/gateway/status',
              'smartdrip/gateway/info',
              'smartdrip/nodes/+/data',
              'smartdrip/nodes/+/temperature',
              'smartdrip/nodes/+/soil_moisture',
              'smartdrip/nodes/+/water_level',
              'smartdrip/nodes/+/light',
              'smartdrip/nodes/+/voltage',
              'smartdrip/nodes/+/current',
              'smartdrip/nodes/+/battery',
              ...topics
            ]));
            smartDripTopics.forEach((topic, index) => {
              setTimeout(() => {
                if (!mounted || !client.connected) return;
                client.subscribe(topic, { qos: 0 }, (err: any) => {
                  if (err) {
                    console.error(`❌ Failed to subscribe to ${topic}:`, err);
                  } else {
                    console.log(`📡 ✅ Subscribed to ${topic}`);
                  }
                });
              }, index * 300);
            });
          }, 2000);
        });

  client.on('message', async (topic: string, message: Buffer) => {
          if (!mounted) return;
          
          try {
            // Handle different data types (JSON and plain values)
            let data: any;
            const messageStr = message.toString();
            
            try {
              data = JSON.parse(messageStr);
            } catch {
              // If not JSON, treat as plain value
              data = messageStr;
            }
            
            console.log(`📥 Received Smart Drip data from ${topic}:`, data);
            setLastMessage({ topic, data, timestamp: Date.now() });

            // Handle gateway status
            if (topic === 'smartdrip/gateway/status') {
              console.log(`🏢 Gateway status: ${data}`);
              setGatewayStatus(data);
              return;
            }

            // Handle gateway info
            if (topic === 'smartdrip/gateway/info') {
              console.log(`ℹ️ Gateway info:`, data);
              setGatewayInfo(data);
              return;
            }

            // Handle nodes data - ONLY process complete JSON from /data topic
            if (topic.startsWith('smartdrip/nodes/')) {
              const parts = topic.split('/');
              const nodeId = parts[2];
              const leaf = parts[4] || parts[3]; // handle both .../nodes/<id>/data & .../nodes/<id>/<sensor>

              // Complete packet case
              if (topic.endsWith('/data') && typeof data === 'object' && data.sensors) {
                setNodeData(data);
                const sensors = data.sensors || {};
                const sensorData = {
                  temperature: sensors.temperature?.value ?? 25,
                  moisture: sensors.soil_moisture?.value ?? 50,
                  water_level_cm: sensors.water_level?.value ?? 50,
                  battery_voltage: sensors.voltage?.value ?? 3.7,
                  light: sensors.light?.value ?? 0,
                  ph: 7.0,
                  node_id: nodeId,
                  rssi: data.signal?.rssi ?? -70,
                  snr: data.signal?.snr ?? 10,
                  packets: data.packets ?? 0
                };
                try {
                  await updateSensorData(sensorData);
                } catch (dbError) {
                  console.error('❌ Failed to update sensor data (complete):', dbError);
                }
              } else {
                // Partial sensor; cache & assemble after multiple
                const cache = partialNodeCache.current[nodeId] || { collectedAt: Date.now(), fields: {} };
                const numericVal = typeof data === 'object' ? data.value ?? data : data;
                switch (leaf) {
                  case 'temperature': cache.fields.temperature = parseFloat(numericVal); break;
                  case 'soil_moisture': cache.fields.moisture = parseFloat(numericVal); break;
                  case 'water_level': cache.fields.water_level_cm = parseFloat(numericVal); break;
                  case 'voltage': cache.fields.battery_voltage = parseFloat(numericVal); break;
                  case 'light': cache.fields.light = parseFloat(numericVal); break;
                  case 'battery': cache.fields.battery_percentage = parseFloat(numericVal); break;
                  default: break;
                }
                cache.fields.node_id = nodeId;
                partialNodeCache.current[nodeId] = cache;

                const needed = ['temperature','moisture','water_level_cm','battery_voltage'];
                const haveAll = needed.every(k => cache.fields[k] !== undefined);
                const ageMs = Date.now() - cache.collectedAt;
                if (haveAll || ageMs > 5000) {
                  const assembled = {
                    temperature: cache.fields.temperature ?? 25,
                    moisture: cache.fields.moisture ?? 50,
                    water_level_cm: cache.fields.water_level_cm ?? 50,
                    battery_voltage: cache.fields.battery_voltage ?? 3.7,
                    light: cache.fields.light ?? 0,
                    ph: 7.0,
                    node_id: nodeId,
                    rssi: -70,
                    snr: 10,
                    packets: 0
                  };
                  try {
                    await updateSensorData(assembled);
                  } catch (dbErr) {
                    console.error('❌ Failed to update sensor data (assembled):', dbErr);
                  }
                  delete partialNodeCache.current[nodeId];
                }
              }
            }
          } catch (error) {
            console.error('❌ Error parsing MQTT message:', error);
          }
        });

    client.on('error', (error: any) => {
      console.error(`❌ MQTT error (${broker}):`, error?.message || error);
      try { client.end(true); } catch {}
    });
    client.on('close', () => console.log(`🔌 Closed (${broker})`));
    client.on('disconnect', (pkt: any) => console.log('⚠️ Disconnect packet', pkt));
    client.on('end', () => console.log(`🛑 End (${broker})`));

        const scheduleReconnect = (reason: string) => {
          if (!mounted) return;
          setIsConnected(false);
          setConnectionStatus('disconnected');
          isConnectingRef.current = false;
          const nextIndex = brokerIndex + 1; // rotate to next broker on any disconnect before stable reuse
          const delay = 1000 + 500 * brokerIndex; // quicker rotation
          console.log(`� Reconnecting in ${delay}ms (reason: ${reason}) using broker index ${nextIndex}`);
          reconnectTimeoutRef.current = setTimeout(() => connectMqtt(nextIndex >= fallbacks.length ? 0 : nextIndex), delay);
        };

        client.on('close', () => scheduleReconnect('close'));
        client.on('offline', () => scheduleReconnect('offline'));
        client.on('end', () => scheduleReconnect('end'));
        client.on('disconnect', () => scheduleReconnect('disconnect'));

      } catch (error: any) {
        console.error(`❌ Failed to connect to MQTT broker (${broker}):`, error?.message || error);
        isConnectingRef.current = false;
        // Try next fallback quickly
        setTimeout(() => connectMqtt(brokerIndex + 1), 1000);
      }
    };

    // Start connection with first broker
    connectMqtt(0);

    // Cleanup function
    return () => {
      mounted = false;
      
      // Clear any pending reconnection timeouts
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
        reconnectTimeoutRef.current = null;
      }
      
      // Close MQTT connection properly
      if (mqttClientRef.current) {
        try {
          console.log('🧹 Cleaning up MQTT connection...');
          mqttClientRef.current.end(true);
        } catch (error) {
          console.error('Error closing MQTT connection:', error);
        }
        mqttClientRef.current = null;
      }
    };
  }, []); // run once

  return { isConnected, lastMessage, connectionStatus, gatewayStatus, gatewayInfo, nodeData };
};

// Metric Card Component with Percentage Support
const MetricCard = ({ 
  title, 
  value, 
  unit, 
  percentage, 
  icon: Icon, 
  status = 'good',
  className = '' 
}: {
  title: string;
  value: string | number;
  unit: string;
  percentage?: number;
  icon: any;
  status?: 'good' | 'warning' | 'danger';
  className?: string;
}) => {
  const statusColors = {
    good: 'from-green-400/20 to-green-600/20 border-green-500/30',
    warning: 'from-yellow-400/20 to-yellow-600/20 border-yellow-500/30',
    danger: 'from-red-400/20 to-red-600/20 border-red-500/30'
  };

  return (
    <div className={`relative overflow-hidden rounded-xl bg-gradient-to-br ${statusColors[status]} backdrop-blur-sm border p-6 ${className}`}>
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <p className="text-sm font-medium text-gray-400">{title}</p>
          <div className="space-y-1">
            <p className="text-2xl font-bold text-white">
              {value} <span className="text-sm font-normal text-gray-300">{unit}</span>
            </p>
            {percentage !== undefined && (
              <div className="flex items-center space-x-2">
                <div className="w-16 h-2 bg-gray-700 rounded-full overflow-hidden">
                  <div 
                    className={`h-full transition-all duration-500 ${
                      percentage > 70 ? 'bg-green-500' :
                      percentage > 30 ? 'bg-yellow-500' : 'bg-red-500'
                    }`}
                    style={{ width: `${Math.min(100, Math.max(0, percentage))}%` }}
                  />
                </div>
                <span className="text-xs text-gray-400">{percentage}%</span>
              </div>
            )}
          </div>
        </div>
        <div className="p-3 rounded-full bg-white/10">
          <Icon className="w-6 h-6 text-white" />
        </div>
      </div>
    </div>
  );
};

// Chart Component for Historical Data
const HistoricalChart = ({ data, selectedMetric, timeInterval }: {
  data: any[];
  selectedMetric: string;
  timeInterval: TimeInterval;
}) => {
  const formatXAxisLabel = (tickItem: string) => {
    try {
      const date = new Date(tickItem);
      switch (timeInterval) {
        case 'minute':
          return format(date, 'HH:mm');
        case 'hour':
          return format(date, 'HH:mm');
        case 'day':
          return format(date, 'MM/dd');
        case 'week':
          return format(date, 'MM/dd');
        default:
          return format(date, 'HH:mm');
      }
    } catch {
      return tickItem;
    }
  };

  const getMetricColor = (metric: string) => {
    const colors = {
      moisture: '#3B82F6',
      temperature: '#EF4444',
      ph: '#10B981',
      battery_percentage: '#F59E0B',
      water_level_percentage: '#06B6D4',
    };
    return colors[metric as keyof typeof colors] || '#6366F1';
  };

  return (
    <div className="bg-black/20 backdrop-blur-sm border border-white/10 rounded-xl p-6">
      <div className="mb-4">
        <h3 className="text-lg font-semibold text-white mb-2">Data Historis - {selectedMetric}</h3>
      </div>
      <div className="h-80">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
            <XAxis 
              dataKey="period" 
              stroke="#9CA3AF"
              tickFormatter={formatXAxisLabel}
            />
            <YAxis stroke="#9CA3AF" />
            <Tooltip 
              contentStyle={{
                backgroundColor: '#1F2937',
                border: '1px solid #374151',
                borderRadius: '0.5rem',
                color: '#F9FAFB'
              }}
            />
            <Line 
              type="monotone" 
              dataKey={selectedMetric}
              stroke={getMetricColor(selectedMetric)}
              strokeWidth={2}
              dot={{ fill: getMetricColor(selectedMetric), strokeWidth: 2, r: 4 }}
              activeDot={{ r: 6, fill: getMetricColor(selectedMetric) }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

// Main Dashboard Component
export default function SmartDripDashboard() {
  const [selectedMetric, setSelectedMetric] = useState('moisture');
  
  // Use the real-time data hook
  const { 
    currentData, 
    historicalData, 
    timeInterval, 
    setTimeInterval, 
    updateSensorData,
    refreshHistoricalData,
    isLoading,
    error 
  } = useRealtimeData();

  // MQTT connection with Smart Drip topics
  const mqttTopics = [
    'smartdrip/gateway/status',
    'smartdrip/gateway/info',
    'smartdrip/nodes/+/data'
  ];

  const { isConnected, connectionStatus, gatewayStatus, gatewayInfo, nodeData } = useMQTT(mqttTopics, updateSensorData);

  // Get status based on value and thresholds
  const getSensorStatus = (value: number, thresholds: { good: number; warning: number }, reverse = false) => {
    if (reverse) {
      if (value <= thresholds.good) return 'good';
      if (value <= thresholds.warning) return 'warning';
      return 'danger';
    } else {
      if (value >= thresholds.good) return 'good';
      if (value >= thresholds.warning) return 'warning';
      return 'danger';
    }
  };

  const getBatteryStatus = (percentage: number) => {
    if (percentage > 30) return 'good';
    if (percentage > 15) return 'warning';
    return 'danger';
  };

  const getWaterLevelStatus = (percentage: number) => {
    if (percentage > 50) return 'good';
    if (percentage > 20) return 'warning';
    return 'danger';
  };

  const metrics = [
    { key: 'moisture', label: 'Kelembaban Tanah', icon: Droplets },
    { key: 'temperature', label: 'Suhu', icon: Thermometer },
    { key: 'ph', label: 'pH Air', icon: TestTube },
    { key: 'battery_percentage', label: 'Baterai', icon: Battery },
    { key: 'water_level_percentage', label: 'Level Air', icon: Waves },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      {/* Header */}
      <div className="border-b border-white/10 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="p-2 rounded-lg bg-blue-600/20">
                <Droplets className="w-8 h-8 text-blue-400" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-white">Smart Drip Monitoring</h1>
                <p className="text-gray-400">Real-time IoT Monitoring System</p>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <div className={`flex items-center space-x-2 px-3 py-2 rounded-full ${
                isConnected ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'
              }`}>
                {isConnected ? <Wifi className="w-4 h-4" /> : <WifiOff className="w-4 h-4" />}
                <span className="text-sm font-medium">
                  {connectionStatus === 'connecting' ? 'Connecting...' : 
                   connectionStatus === 'connected' ? 'Connected' : 'Disconnected'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        
        {/* Gateway and LoRa Status */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {gatewayInfo && (
            <GatewayInfo 
              gatewayStatus={gatewayStatus}
              gatewayInfo={gatewayInfo}
            />
          )}
          {nodeData && (
            <LoRaStatus 
              rssi={nodeData.signal?.rssi || -70}
              snr={nodeData.signal?.snr || 10}
              isConnected={isConnected}
            />
          )}
        </div>

        {/* Node Sensor Data */}
        {nodeData && (
          <NodeData nodeData={nodeData} />
        )}

        {/* Sensor Metrics Grid */}
        {currentData ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
            <MetricCard
              title="Kelembaban Tanah"
              value={currentData.moisture.toFixed(1)}
              unit="%"
              percentage={currentData.moisture}
              icon={Droplets}
              status={getSensorStatus(currentData.moisture, { good: 60, warning: 40 })}
            />
            
            <MetricCard
              title="Suhu Lingkungan"
              value={currentData.temperature.toFixed(1)}
              unit="°C"
              icon={Thermometer}
              status={getSensorStatus(currentData.temperature, { good: 30, warning: 35 }, true)}
            />
            
            <MetricCard
              title="pH Air"
              value={currentData.ph.toFixed(1)}
              unit=""
              icon={TestTube}
              status={getSensorStatus(currentData.ph, { good: 6.5, warning: 6.0 })}
            />
            
            <MetricCard
              title="Baterai Li-ion"
              value={currentData.battery_voltage.toFixed(2)}
              unit="V"
              percentage={currentData.battery_percentage}
              icon={Battery}
              status={getBatteryStatus(currentData.battery_percentage)}
            />
            
            <MetricCard
              title="Level Air Toren"
              value={currentData.water_level_cm.toFixed(0)}
              unit="cm"
              percentage={currentData.water_level_percentage}
              icon={Waves}
              status={getWaterLevelStatus(currentData.water_level_percentage)}
            />
          </div>
        ) : (
          <div className="bg-black/20 backdrop-blur-sm border border-white/10 rounded-xl p-8 text-center">
            <div className="space-y-4">
              <div className={`mx-auto w-16 h-16 rounded-full flex items-center justify-center ${
                connectionStatus === 'connecting' ? 'bg-yellow-500/20 text-yellow-400' :
                connectionStatus === 'connected' ? 'bg-blue-500/20 text-blue-400' : 'bg-red-500/20 text-red-400'
              }`}>
                {connectionStatus === 'connecting' ? (
                  <div className="animate-spin w-8 h-8 border-4 border-yellow-500 border-t-transparent rounded-full"></div>
                ) : connectionStatus === 'connected' ? (
                  <Wifi className="w-8 h-8" />
                ) : (
                  <WifiOff className="w-8 h-8" />
                )}
              </div>
              <div className="space-y-2">
                <h3 className="text-lg font-semibold text-white">
                  {connectionStatus === 'connecting' ? 'Menghubungkan ke Smart Drip MQTT...' :
                   connectionStatus === 'connected' ? 'Menunggu Data Smart Drip Sensor' : 'Tidak Terhubung ke Smart Drip MQTT'}
                </h3>
                <p className="text-gray-400 text-sm">
                  {connectionStatus === 'connecting' ? 'Sedang mencoba terhubung ke Smart Drip broker MQTT...' :
                   connectionStatus === 'connected' ? 'Terhubung ke Smart Drip MQTT broker, menunggu data dari sensor IoT...' : 
                   'Periksa koneksi Smart Drip MQTT broker dan pastikan sensor IoT mengirim data.'}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Time Interval Controls */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <h2 className="text-xl font-semibold text-white">Data Monitoring & History</h2>
          <TimeIntervalSelector
            selectedInterval={timeInterval}
            onIntervalChange={setTimeInterval}
          />
        </div>

        {/* Metric Selection */}
        <div className="flex flex-wrap gap-2">
          {metrics.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setSelectedMetric(key)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                selectedMetric === key
                  ? 'bg-blue-600 text-white'
                  : 'bg-white/10 text-gray-300 hover:bg-white/20'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </div>

        {/* Historical Chart */}
        <HistoricalChart 
          data={historicalData}
          selectedMetric={selectedMetric}
          timeInterval={timeInterval}
        />

        {/* Error State */}
        {error && (
          <div className="bg-red-500/20 border border-red-500/30 rounded-xl p-4">
            <p className="text-red-400">Error: {error}</p>
          </div>
        )}

        {/* Loading State */}
        {isLoading && (
          <div className="text-center py-8">
            <div className="animate-spin w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full mx-auto mb-2"></div>
            <p className="text-gray-400">Loading Smart Drip data...</p>
          </div>
        )}
      </div>
    </div>
  );
}
