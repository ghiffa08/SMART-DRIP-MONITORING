// Test MQTT Connection - Node.js version
const mqtt = require('mqtt');

const MQTT_CONFIG = {
  broker: 'mqtt://144.217.86.1:1883', // Standard MQTT port
  username: 'ghiffa',
  password: 'secret404!',
  clientId: `smartdrip-test-${Date.now()}`
};

const topics = [
  'smartdrip/gateway/status',
  'smartdrip/gateway/info',
  'smartdrip/nodes/+/temperature',
  'smartdrip/nodes/+/soil_moisture',
  'smartdrip/nodes/+/water_level',
  'smartdrip/nodes/+/battery',
  'smartdrip/nodes/+/light',
  'smartdrip/nodes/+/data'
];

console.log('🔌 Testing Smart Drip MQTT Connection...');
console.log('Broker:', MQTT_CONFIG.broker);

const client = mqtt.connect(MQTT_CONFIG.broker, {
  clientId: MQTT_CONFIG.clientId,
  username: MQTT_CONFIG.username,
  password: MQTT_CONFIG.password,
  clean: true,
  connectTimeout: 4000,
  keepalive: 60
});

client.on('connect', () => {
  console.log('✅ Connected to Smart Drip MQTT broker');
  
  // Subscribe to all topics
  topics.forEach((topic) => {
    client.subscribe(topic, (err) => {
      if (err) {
        console.error(`❌ Failed to subscribe to ${topic}:`, err);
      } else {
        console.log(`📡 Subscribed to: ${topic}`);
      }
    });
  });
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
    
    console.log(`📥 Received from ${topic}:`, data);
  } catch (error) {
    console.error('❌ Error parsing message:', error);
  }
});

client.on('error', (error) => {
  console.error('❌ MQTT error:', error);
});

client.on('close', () => {
  console.log('🔌 MQTT connection closed');
});

// Keep running for 60 seconds
setTimeout(() => {
  console.log('🔄 Test completed, closing connection...');
  client.end();
  process.exit(0);
}, 60000);
