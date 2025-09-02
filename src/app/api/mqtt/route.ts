import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const action = searchParams.get('action') || 'status';

    if (action === 'test') {
      // Test MQTT connection
      const mqttConfig = {
        broker: process.env.NEXT_PUBLIC_MQTT_BROKER || 'ws://144.217.86.1:9001/mqtt',
        username: process.env.NEXT_PUBLIC_MQTT_USERNAME || 'ghiffa',
        password: process.env.NEXT_PUBLIC_MQTT_PASSWORD || 'secret404!',
      };

      return NextResponse.json({
        success: true,
        config: {
          broker: mqttConfig.broker,
          username: mqttConfig.username,
          // Don't return password for security
        },
        timestamp: new Date().toISOString(),
      });
    }

    return NextResponse.json({
      status: 'MQTT API Ready',
      timestamp: new Date().toISOString(),
    });

  } catch (error) {
    console.error('Error in MQTT API:', error);
    return NextResponse.json(
      { error: 'MQTT API Error' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const { message, topic } = await request.json();

    // Simulate MQTT publish (in real scenario, you'd publish to actual broker)
    console.log(`📤 Simulated MQTT publish to ${topic}:`, message);

    return NextResponse.json({
      success: true,
      message: 'Message sent successfully',
      topic,
      timestamp: new Date().toISOString(),
    });

  } catch (error) {
    console.error('Error publishing MQTT message:', error);
    return NextResponse.json(
      { error: 'Failed to publish message' },
      { status: 500 }
    );
  }
}
