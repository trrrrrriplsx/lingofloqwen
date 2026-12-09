import { DiffSegment, highlightDiffChars, highlightDiffWords } from '../utils/accuracy';

interface DiffDisplayProps {
  reference: string;
  recognized: string;
  mode?: 'chars' | 'words';
}

/**
 * Компонент для визуализации различий между эталонным и распознанным текстом.
 * БЕЗОПАСНО от XSS — рендерит через React-элементы, НЕ использует innerHTML.
 */
export default function DiffDisplay({ reference, recognized, mode = 'words' }: DiffDisplayProps) {
  const segments: DiffSegment[] = mode === 'chars'
    ? highlightDiffChars(reference, recognized)
    : highlightDiffWords(reference, recognized);

  const getSegmentStyle = (type: DiffSegment['type']): string => {
    switch (type) {
      case 'match':
        return 'text-green-700 bg-green-50 px-1 rounded';
      case 'mismatch':
        return 'text-red-700 bg-red-100 px-1 rounded line-through';
      case 'insert':
        return 'text-orange-600 bg-orange-50 px-1 rounded underline';
      case 'delete':
        return 'text-gray-500 bg-gray-100 px-1 rounded line-through opacity-60';
      default:
        return '';
    }
  };

  const getSegmentLabel = (type: DiffSegment['type']): string => {
    switch (type) {
      case 'match': return '✓';
      case 'mismatch': return '✗';
      case 'insert': return '+';
      case 'delete': return '−';
      default: return '';
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-4 text-xs text-gray-500 mb-2">
        <span className="flex items-center gap-1">
          <span className="w-3 h-3 rounded bg-green-100 border border-green-300"></span> Совпадение
        </span>
        <span className="flex items-center gap-1">
          <span className="w-3 h-3 rounded bg-red-100 border border-red-300"></span> Ошибка
        </span>
        <span className="flex items-center gap-1">
          <span className="w-3 h-3 rounded bg-orange-50 border border-orange-300"></span> Лишнее
        </span>
        <span className="flex items-center gap-1">
          <span className="w-3 h-3 rounded bg-gray-100 border border-gray-300"></span> Пропущено
        </span>
      </div>

      <div className="flex flex-wrap gap-1 text-lg leading-relaxed p-3 bg-white rounded-lg border">
        {segments.map((segment, index) => (
          <span
            key={index}
            className={`inline-block ${getSegmentStyle(segment.type)}`}
            title={`${getSegmentLabel(segment.type)} ${segment.text}`}
          >
            {segment.text}
          </span>
        ))}
      </div>
    </div>
  );
}
