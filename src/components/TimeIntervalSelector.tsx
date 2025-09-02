import React from 'react';
import { Clock, Calendar, CalendarDays, CalendarCheck } from 'lucide-react';
import { TimeInterval } from '@/hooks/useDataStorage';

interface TimeIntervalSelectorProps {
  selectedInterval: TimeInterval;
  onIntervalChange: (interval: TimeInterval) => void;
  className?: string;
}

const intervals = [
  { value: 'minute' as TimeInterval, label: 'Per Menit', icon: Clock },
  { value: 'hour' as TimeInterval, label: 'Per Jam', icon: Calendar },
  { value: 'day' as TimeInterval, label: 'Per Hari', icon: CalendarDays },
  { value: 'week' as TimeInterval, label: 'Per Minggu', icon: CalendarCheck },
];

export const TimeIntervalSelector: React.FC<TimeIntervalSelectorProps> = ({
  selectedInterval,
  onIntervalChange,
  className = '',
}) => {
  return (
    <div className={`flex flex-wrap gap-2 ${className}`}>
      {intervals.map(({ value, label, icon: Icon }) => (
        <button
          key={value}
          onClick={() => onIntervalChange(value)}
          className={`
            flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200
            ${selectedInterval === value
              ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/25'
              : 'bg-white/10 text-gray-300 hover:bg-white/20 hover:text-white'
            }
          `}
        >
          <Icon className="w-4 h-4" />
          {label}
        </button>
      ))}
    </div>
  );
};

export default TimeIntervalSelector;
