# Smart Drip Monitoring System 🌱

Real-time IoT monitoring dashboard untuk sistem irigasi Smart Drip dengan konektifitas LoRa dan MQTT.

![Smart Drip Dashboard](https://img.shields.io/badge/Next.js-14.0.0-black?style=for-the-badge&logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)
![MQTT](https://img.shields.io/badge/MQTT-660066?style=for-the-badge&logo=mqtt&logoColor=white)

## 🚀 Deploy to Vercel

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/yourusername/smart-dripp-monitoring&env=NEXT_PUBLIC_MQTT_BROKER,NEXT_PUBLIC_MQTT_USERNAME,NEXT_PUBLIC_MQTT_PASSWORD,NEXT_PUBLIC_SITE_URL)

### Environment Variables untuk Vercel

Set environment variables berikut di Vercel dashboard:

```bash
# MQTT Configuration
NEXT_PUBLIC_MQTT_BROKER=ws://144.217.86.1:8084/ws
NEXT_PUBLIC_MQTT_USERNAME=ghiffa
NEXT_PUBLIC_MQTT_PASSWORD=secret404!

# Site Configuration
NEXT_PUBLIC_SITE_URL=https://your-app.vercel.app
NEXT_PUBLIC_APP_NAME=Smart Drip Monitoring
NEXT_PUBLIC_APP_DESCRIPTION=Real-time IoT Monitoring for Smart Drip Irrigation System
```

## 📱 Features

- ✅ **Real-time Monitoring** - Live sensor data via MQTT
- ✅ **PWA Support** - Install di mobile device
- ✅ **Responsive Design** - Mobile-first approach
- ✅ **Data Visualization** - Charts untuk analisis data
- ✅ **Auto Reconnection** - MQTT connection resilience
- ✅ **Offline Support** - Service worker caching

## 🛠️ Tech Stack

- **Framework:** Next.js 14 (App Router)
- **Language:** TypeScript
- **Styling:** Tailwind CSS
- **Icons:** Lucide React
- **Charts:** Recharts
- **IoT Protocol:** MQTT over WebSocket
- **PWA:** next-pwa

## 📊 Dashboard Components

### Sensor Metrics
- 💧 **Kelembaban Tanah** - Real-time moisture data
- 🌡️ **Suhu Lingkungan** - Temperature monitoring
- 💦 **pH Air** - Water quality monitoring
- 🔋 **Status Baterai** - Power level tracking

### Data Visualization
- 📈 **Real-time Charts** - Live data streaming
- 📊 **Historical Data** - 24-hour trend analysis
- 🎯 **Status Indicators** - Device connectivity status

## 🔧 Local Development

1. **Clone repository:**
```bash
git clone https://github.com/yourusername/smart-dripp-monitoring.git
cd smart-dripp-monitoring
```

2. **Install dependencies:**
```bash
npm install
```

3. **Setup environment:**
```bash
cp .env.example .env.local
# Edit .env.local dengan MQTT credentials
```

4. **Run development server:**

4. **Run development server:**
```bash
npm run dev
```

5. **Open browser:** http://localhost:3000

## 🚀 Production Build

```bash
# Build for production
npm run build

# Start production server
npm run start

# Lint code
npm run lint
```

## 📦 Deployment Options

### Vercel (Recommended)
1. Connect GitHub repository to Vercel
2. Set environment variables in dashboard
3. Auto-deploy on git push

### Manual Deployment
```bash
npm run build
npm run start
```

## 🌐 MQTT Configuration

Dashboard terhubung ke MQTT broker dengan konfigurasi:

- **Broker:** ws://144.217.86.1:8084/ws
- **Topics:**
  - `smartdrip/sensor/moisture` - Data kelembaban
  - `smartdrip/sensor/temperature` - Data suhu
  - `smartdrip/sensor/ph` - Data pH
  - `smartdrip/sensor/battery` - Status baterai
  - `smartdrip/device/status` - Status perangkat

## 🔒 Security

- Environment variables untuk sensitive data
- CORS protection via Next.js headers
- Security headers in vercel.json
- No hardcoded credentials in client code

## 📱 PWA Features

- ✅ Offline capability
- ✅ Add to home screen
- ✅ Service worker caching
- ✅ Background sync (future)
- ✅ Push notifications (future)

## 🐛 Troubleshooting

### MQTT Connection Issues
1. Check broker connectivity
2. Verify WebSocket ports (8083, 8084)
3. Check firewall settings
4. Review browser console for errors

### Build Issues
```bash
# Clear Next.js cache
rm -rf .next

# Reinstall dependencies
rm -rf node_modules package-lock.json
npm install
```

## 📄 License

MIT License - see [LICENSE](LICENSE) file

## 🤝 Contributing

1. Fork repository
2. Create feature branch
3. Commit changes
4. Push to branch
5. Open Pull Request

## 🎯 Future Roadmap

- [ ] User authentication
- [ ] Data export functionality
- [ ] Alert notifications
- [ ] Multiple device support
- [ ] Historical data storage
- [ ] Machine learning predictions

---

**Smart Drip Monitoring** - Optimizing irrigation through IoT technology 🌱
