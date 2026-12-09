import { calcWordAccuracy, getAccuracyColor } from '../utils/accuracy';

interface WordAccuracyListProps {
  reference: string;
  recognized: string;
}

/**
 * Компонент для отображения точности по каждому слову и общей точности.
 */
export default function WordAccuracyList({ reference, recognized }: WordAccuracyListProps) {
  const wordResults = calcWordAccuracy(reference, recognized);

  const overallAccuracy = wordResults.length > 0
    ? Math.round(wordResults.reduce((sum, w) => sum + w.accuracy, 0) / wordResults.length)
    : 0;

  const getColorClass = (accuracy: number) => {
    const color = getAccuracyColor(accuracy);
    switch (color) {
      case 'green': return 'bg-green-100 text-green-800 border-green-300';
      case 'yellow': return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      case 'red': return 'bg-red-100 text-red-800 border-red-300';
    }
  };

  return (
    <div className="space-y-3">
      <h4 className="font-semibold text-gray-700">Точность по словам:</h4>

      <div className="flex flex-wrap gap-2">
        {wordResults.map((word, index) => (
          <div
            key={index}
            className={`flex flex-col items-center px-3 py-2 rounded-lg border-2 ${getColorClass(word.accuracy)}`}
          >
            <span className="text-xs opacity-75">{word.refWord}</span>
            <span className="font-bold text-lg">{word.accuracy}%</span>
            {word.recWord !== word.refWord && (
              <span className="text-xs opacity-60">→ {word.recWord || '—'}</span>
            )}
          </div>
        ))}
      </div>

      <div className="pt-2 border-t">
        <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg border-2 font-bold ${getColorClass(overallAccuracy)}`}>
          <span>Общая точность:</span>
          <span className="text-xl">{overallAccuracy}%</span>
        </div>
      </div>
    </div>
  );
}
