import Database from 'better-sqlite3';
import path from 'path';
import { calculateBatteryPercentage, calculateWaterLevelPercentage } from '@/utils/sensorUtils';

// Database file path
const dbPath = path.join(process.cwd(), 'data', 'smartdrip.db');

// Initialize database
const db = new Database(dbPath);

// Create table if not exists (initial minimal definition to allow ALTERs later)
db.exec(`
  CREATE TABLE IF NOT EXISTS sensor_data (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    timestamp TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    moisture REAL NOT NULL,
    temperature REAL NOT NULL,
    ph REAL NOT NULL DEFAULT 7.0,
    battery_voltage REAL NOT NULL,
    battery_percentage INTEGER NOT NULL,
    water_level_cm REAL NOT NULL,
    water_level_percentage INTEGER NOT NULL,
    light REAL DEFAULT 0
  );
`);

// Schema migration to ensure all required columns exist
const requiredColumns: Record<string, string> = {
  current_ma: "ALTER TABLE sensor_data ADD COLUMN current_ma REAL DEFAULT 0",
  rssi: "ALTER TABLE sensor_data ADD COLUMN rssi INTEGER DEFAULT -70",
  snr: "ALTER TABLE sensor_data ADD COLUMN snr REAL DEFAULT 10",
  packets: "ALTER TABLE sensor_data ADD COLUMN packets INTEGER DEFAULT 0",
  node_id: "ALTER TABLE sensor_data ADD COLUMN node_id TEXT DEFAULT '1'",
  device_id: "ALTER TABLE sensor_data ADD COLUMN device_id TEXT DEFAULT 'smartdrip-01'",
  timestamp_node: "ALTER TABLE sensor_data ADD COLUMN timestamp_node INTEGER DEFAULT 0",
  moisture_status: "ALTER TABLE sensor_data ADD COLUMN moisture_status TEXT DEFAULT 'unknown'",
  water_status: "ALTER TABLE sensor_data ADD COLUMN water_status TEXT DEFAULT 'unknown'",
  light_condition: "ALTER TABLE sensor_data ADD COLUMN light_condition TEXT DEFAULT 'unknown'",
  battery_alert: "ALTER TABLE sensor_data ADD COLUMN battery_alert TEXT DEFAULT 'ok'",
  signal_quality: "ALTER TABLE sensor_data ADD COLUMN signal_quality TEXT DEFAULT 'good'",
  signal_distance_m: "ALTER TABLE sensor_data ADD COLUMN signal_distance_m REAL DEFAULT 0"
};

try {
  const existingCols = db.prepare(`PRAGMA table_info(sensor_data)`).all().map((r: any) => r.name);
  for (const col of Object.keys(requiredColumns)) {
    if (!existingCols.includes(col)) {
      try { db.exec(requiredColumns[col]); } catch (e) { /* ignore if race */ }
    }
  }
} catch (e) {
  console.error('Schema introspection failed:', e);
}

// Create indexes (guarded)
try { db.exec(`CREATE INDEX IF NOT EXISTS idx_timestamp ON sensor_data(timestamp);`); } catch {}
try { db.exec(`CREATE INDEX IF NOT EXISTS idx_device_timestamp ON sensor_data(device_id, timestamp);`); } catch {}
try { db.exec(`CREATE INDEX IF NOT EXISTS idx_node_timestamp ON sensor_data(node_id, timestamp);`); } catch {}

// Insert sensor data - Smart Drip optimized
export const insertSensorData = (data: {
  moisture: number;
  temperature: number;
  ph?: number;
  battery_voltage: number;
  water_level_cm: number;
  light?: number;
  current_ma?: number;
  rssi?: number;
  snr?: number;
  packets?: number;
  node_id?: string;
  device_id?: string;
  // Smart Drip specific fields
  timestamp_node?: number;
  battery_percentage_node?: number;
  moisture_status?: string;
  water_status?: string;
  light_condition?: string;
  battery_alert?: string;
  signal_quality?: string;
  signal_distance_m?: number;
}) => {
  // Use node's battery percentage if available, otherwise calculate from voltage
  const batteryPercentage = data.battery_percentage_node || calculateBatteryPercentage(data.battery_voltage);

  // Calculate water level percentage (default: 100cm = 100% for tank)
  const maxWaterLevel = parseInt(process.env.WATER_LEVEL_MAX_CM || '100');
  const waterLevelPercentage = calculateWaterLevelPercentage(data.water_level_cm, maxWaterLevel);

  const stmt = db.prepare(`
    INSERT INTO sensor_data 
    (moisture, temperature, ph, battery_voltage, battery_percentage, water_level_cm, water_level_percentage, 
     light, current_ma, rssi, snr, packets, node_id, device_id, timestamp_node, moisture_status, water_status, 
     light_condition, battery_alert, signal_quality, signal_distance_m)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  return stmt.run(
    data.moisture,
    data.temperature,
    data.ph || 7.0,
    data.battery_voltage,
    batteryPercentage,
    data.water_level_cm,
    waterLevelPercentage,
    data.light || 0,
    data.current_ma || 0,
    data.rssi || -70,
    data.snr || 10,
    data.packets || 0,
    data.node_id || '1',
    data.device_id || 'smartdrip-01',
    data.timestamp_node || 0,
    data.moisture_status || 'unknown',
    data.water_status || 'unknown',
    data.light_condition || 'unknown',
    data.battery_alert || 'ok',
    data.signal_quality || 'good',
    data.signal_distance_m || 0
  );
};

// Get sensor data with time intervals
export const getSensorData = (timeInterval: 'minute' | 'hour' | 'day' | 'week', limit: number = 50) => {
  let dateFormat: string;
  let timeSubtract: string;

  switch (timeInterval) {
    case 'minute':
      dateFormat = '%Y-%m-%d %H:%M:00';
      timeSubtract = '-60 minutes';
      break;
    case 'hour':
      dateFormat = '%Y-%m-%d %H:00:00';
      timeSubtract = '-24 hours';
      break;
    case 'day':
      dateFormat = '%Y-%m-%d 00:00:00';
      timeSubtract = '-30 days';
      break;
    case 'week':
      dateFormat = '%Y-%W';
      timeSubtract = '-12 weeks';
      break;
    default:
      dateFormat = '%Y-%m-%d %H:%M:00';
      timeSubtract = '-60 minutes';
  }

  const stmt = db.prepare(`
    SELECT 
      strftime('${dateFormat}', timestamp) as period,
      AVG(moisture) as moisture,
      AVG(temperature) as temperature,
      AVG(ph) as ph,
      AVG(battery_voltage) as battery_voltage,
      AVG(battery_percentage) as battery_percentage,
      AVG(water_level_cm) as water_level_cm,
      AVG(water_level_percentage) as water_level_percentage,
      COUNT(*) as data_points,
      MIN(timestamp) as first_reading,
      MAX(timestamp) as last_reading
    FROM sensor_data 
    WHERE timestamp >= datetime('now', '${timeSubtract}')
    GROUP BY period
    ORDER BY period DESC
    LIMIT ?
  `);

  return stmt.all(limit);
};

// Get latest sensor reading
export const getLatestReading = () => {
  const stmt = db.prepare(`
    SELECT * FROM sensor_data 
    ORDER BY timestamp DESC 
    LIMIT 1
  `);

  return stmt.get();
};

// Get statistics
export const getSensorStats = () => {
  const stmt = db.prepare(`
    SELECT 
      COUNT(*) as total_readings,
      MIN(timestamp) as first_reading,
      MAX(timestamp) as last_reading,
      AVG(moisture) as avg_moisture,
      AVG(temperature) as avg_temperature,
      AVG(ph) as avg_ph,
      AVG(battery_percentage) as avg_battery,
      AVG(water_level_percentage) as avg_water_level
    FROM sensor_data
    WHERE timestamp >= datetime('now', '-7 days')
  `);

  return stmt.get();
};

// Clean old data (keep only last 30 days)
export const cleanOldData = () => {
  const stmt = db.prepare(`
    DELETE FROM sensor_data 
    WHERE timestamp < datetime('now', '-30 days')
  `);

  return stmt.run();
};

export default db;
