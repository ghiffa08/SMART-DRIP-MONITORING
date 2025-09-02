import { NextRequest, NextResponse } from 'next/server';
import { insertSensorData, getSensorData, getLatestReading, getSensorStats } from '@/lib/database';

export async function POST(request: NextRequest) {
  try {
    const data = await request.json();
    
    // Validate required fields for Smart Drip data
    const requiredFields = ['moisture', 'temperature', 'battery_voltage', 'water_level_cm'];
    for (const field of requiredFields) {
      if (typeof data[field] !== 'number') {
        return NextResponse.json(
          { error: `Missing or invalid field: ${field}` },
          { status: 400 }
        );
      }
    }

    const result = insertSensorData(data);
    
    return NextResponse.json({
      success: true,
      id: result.lastInsertRowid,
      message: 'Sensor data saved successfully'
    });
  } catch (error) {
    console.error('Error saving sensor data:', error);
    return NextResponse.json(
      { error: 'Failed to save sensor data' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const action = searchParams.get('action') || 'latest';
    const interval = searchParams.get('interval') || 'hour';
    const limit = parseInt(searchParams.get('limit') || '50');

    switch (action) {
      case 'latest':
        const latest = getLatestReading();
        return NextResponse.json(latest || {});

      case 'history':
        const validIntervals = ['minute', 'hour', 'day', 'week'];
        const timeInterval = validIntervals.includes(interval) ? interval as any : 'hour';
        const history = getSensorData(timeInterval, limit);
        return NextResponse.json(history);

      case 'stats':
        const stats = getSensorStats();
        return NextResponse.json(stats || {});

      default:
        return NextResponse.json(
          { error: 'Invalid action. Use: latest, history, or stats' },
          { status: 400 }
        );
    }
  } catch (error) {
    console.error('Error fetching sensor data:', error);
    return NextResponse.json(
      { error: 'Failed to fetch sensor data' },
      { status: 500 }
    );
  }
}
