const mqtt = require('mqtt');

// Konfigurasi MQTT sesuai Smart Drip
const MQTT_CONFIG = {
  broker: 'ws://144.217.86.1:8084/ws',
  username: 'ghiffa',
  password: 'secret404!',
  clientId: `smartdrip-test-${Date.now()}`
};

console.log('🚀 Connecting to Smart Drip MQTT broker...');
const client = mqtt.connect(MQTT_CONFIG.broker, {
  username: MQTT_CONFIG.username,
  password: MQTT_CONFIG.password,
  clientId: MQTT_CONFIG.clientId,
  reconnectPeriod: 5000,
  keepalive: 60
});

client.on('connect', () => {
  console.log('✅ Connected to Smart Drip MQTT broker');
  
  // Subscribe to all Smart Drip topics
  const topics = [
    'smartdrip/gateway/status',
    'smartdrip/gateway/info',
    'smartdrip/nodes/+/data',
    'smartdrip/nodes/+/temperature',
    'smartdrip/nodes/+/soil_moisture',
    'smartdrip/nodes/+/water_level',
    'smartdrip/nodes/+/light',
    'smartdrip/nodes/+/voltage',
    'smartdrip/nodes/+/current',
    'smartdrip/nodes/+/battery'
  ];
  
  topics.forEach(topic => {
    client.subscribe(topic, (err) => {
      if (err) {
        console.error(`❌ Failed to subscribe to ${topic}:`, err);
      } else {
        console.log(`📡 Subscribed to ${topic}`);
      }
    });
  });

  // Send test data sesuai format yang Anda berikan
  setTimeout(() => {
    console.log('\n📤 Sending test data...');
    
    // Gateway status
    client.publish('smartdrip/gateway/status', 'online', { retain: true });
    
    // Gateway info
    const gatewayInfo = {
      gateway_id: 'gateway-001',
      version: '1.0.0',
      uptime: 3600,
      nodes_connected: 1
    };
    client.publish('smartdrip/gateway/info', JSON.stringify(gatewayInfo), { retain: true });
    
    // Node 1 complete data (sesuai format Anda)
    const nodeData = {
      "node_id": 1,
      "timestamp": Date.now(),
      "packets": 42,
      "sensors": {
        "temperature": {"value": 27, "unit": "°C"},
        "soil_moisture": {"value": 44, "unit": "%", "status": "optimal"},
        "water_level": {"value": 89, "unit": "%", "status": "full"},
        "light": {"value": 0, "unit": "lux", "condition": "dark"},
        "voltage": {"value": 2.717, "unit": "V"},
        "current": {"value": 91, "unit": "mA"},
        "battery": {"value": 12, "unit": "%", "alert": "critical"}
      },
      "signal": {
        "rssi": -87,
        "snr": 10.5,
        "distance_m": 363.0781,
        "quality": "fair"
      }
    };
    
    client.publish('smartdrip/nodes/1/data', JSON.stringify(nodeData), { retain: true });
    
    // Individual sensor values
    client.publish('smartdrip/nodes/1/temperature', '27', { retain: true });
    client.publish('smartdrip/nodes/1/soil_moisture', '44', { retain: true });
    client.publish('smartdrip/nodes/1/water_level', '89', { retain: true });
    client.publish('smartdrip/nodes/1/light', '0', { retain: true });
    client.publish('smartdrip/nodes/1/voltage', '2.717', { retain: true });
    client.publish('smartdrip/nodes/1/current', '91', { retain: true });
    client.publish('smartdrip/nodes/1/battery', '12', { retain: true });
    
    console.log('✅ Test data sent successfully');
  }, 2000);
});

client.on('message', (topic, message) => {
  try {
    let data;
    const messageStr = message.toString();
    
    try {
      data = JSON.parse(messageStr);
    } catch {
      data = messageStr;
    }
    
    console.log(`📥 Received: ${topic}`, data);
  } catch (error) {
    console.error('❌ Error processing message:', error);
  }
});

client.on('error', (error) => {
  console.error('❌ MQTT Error:', error);
});

client.on('close', () => {
  console.log('🔌 MQTT connection closed');
});

// Keep running for 30 seconds
setTimeout(() => {
  console.log('⏰ Test completed, closing connection...');
  client.end();
  process.exit(0);
}, 30000);
