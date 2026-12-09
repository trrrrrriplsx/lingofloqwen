import { getAccuracyColor } from '../utils/accuracy';

interface AccuracyBadgeProps {
  percent: number;
  label?: string;
}

/**
 * Цветная плашка с процентом точности.
 * Цвета: green (>=85%), yellow (>=60%), red (<60%)
 */
export default function AccuracyBadge({ percent, label }: AccuracyBadgeProps) {
  const color = getAccuracyColor(percent);

  const colorClasses = {
    green: 'bg-green-100 text-green-800 border-green-300',
    yellow: 'bg-yellow-100 text-yellow-800 border-yellow-300',
    red: 'bg-red-100 text-red-800 border-red-300',
  };

  const emojiMap = {
    green: '🎉',
    yellow: '👍',
    red: '💪',
  };

  return (
    <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg border-2 font-bold text-lg ${colorClasses[color]}`}>
      <span className="text-2xl">{emojiMap[color]}</span>
      <span>{percent}%</span>
      {label && <span className="text-sm font-normal opacity-75">— {label}</span>}
    </div>
  );
}
