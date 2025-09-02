import { Droplets } from 'lucide-react';

export default function Loading() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin">
          <Droplets size={64} className="mx-auto text-blue-600 mb-4" />
        </div>
        <h2 className="text-2xl font-semibold text-gray-900 mb-2">Loading Smart Drip Monitor</h2>
        <p className="text-gray-600">Initializing IoT monitoring system...</p>
      </div>
    </div>
  );
}
