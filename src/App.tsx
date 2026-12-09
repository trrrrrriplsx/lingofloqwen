import { useState, useEffect, useRef, useCallback } from 'react';
import AccuracyBadge from './components/AccuracyBadge';
import DiffDisplay from './components/DiffDisplay';
import WordAccuracyList from './components/WordAccuracyList';
import { calcAccuracy, calcOverallWordAccuracy } from './utils/accuracy';

// Импорт тестов — выполняются при загрузке
import './utils/accuracy.test';

// Типы для Web Speech API
interface SpeechRecognitionEvent {
  results: SpeechRecognitionResultList;
  resultIndex: number;
}

interface SpeechRecognitionResultList {
  length: number;
  [index: number]: SpeechRecognitionResult;
}

interface SpeechRecognitionResult {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternative;
}

interface SpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionErrorEvent {
  error: string;
  message: string;
}

// Расширение Window для SpeechRecognition
declare global {
  interface Window {
    SpeechRecognition: new () => SpeechRecognitionInstance;
    webkitSpeechRecognition: new () => SpeechRecognitionInstance;
  }
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

interface RecognitionResult {
  reference: string;
  recognized: string;
  accuracy: number;
  wordAccuracy: number;
  timestamp: number;
}

export default function App() {
  const [referenceText, setReferenceText] = useState('Привет мир как дела');
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [results, setResults] = useState<RecognitionResult[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [diffMode, setDiffMode] = useState<'chars' | 'words'>('words');
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  // Инициализация Speech Recognition
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = true;
      recognitionRef.current.lang = 'ru-RU';

      recognitionRef.current.onresult = (event: SpeechRecognitionEvent) => {
        let finalTranscript = '';
        let interimTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          if (result.isFinal) {
            finalTranscript += result[0].transcript;
          } else {
            interimTranscript += result[0].transcript;
          }
        }

        setTranscript(finalTranscript || interimTranscript);
      };

      recognitionRef.current.onerror = (event: SpeechRecognitionErrorEvent) => {
        setError(`Ошибка распознавания: ${event.error}`);
        setIsListening(false);
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
    } else {
      setError('Web Speech API не поддерживается в этом браузере. Используйте Chrome или Edge.');
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
    };
  }, []);

  // Обработчик начала записи
  const startListening = useCallback(() => {
    if (!recognitionRef.current) return;

    setError(null);
    setTranscript('');
    setIsListening(true);

    try {
      recognitionRef.current.start();
    } catch (e) {
      setError('Не удалось запустить распознавание. Попробуйте ещё раз.');
      setIsListening(false);
    }
  }, []);

  // Функция анализа результата
  const analyzeResult = useCallback((text: string) => {
    if (!text.trim()) return;

    const accuracy = calcAccuracy(referenceText, text);
    const wordAccuracy = calcOverallWordAccuracy(referenceText, text);

    const newResult: RecognitionResult = {
      reference: referenceText,
      recognized: text,
      accuracy,
      wordAccuracy,
      timestamp: Date.now(),
    };

    setResults(prev => [newResult, ...prev]);
  }, [referenceText]);

  // Обработчик остановки
  const stopAndAnalyze = useCallback(() => {
    if (!recognitionRef.current) return;
    recognitionRef.current.stop();
    setIsListening(false);
  }, []);

  // Анализ при завершении распознавания
  const prevListeningRef = useRef(isListening);
  useEffect(() => {
    const wasListening = prevListeningRef.current;
    prevListeningRef.current = isListening;

    // Если только что перестали слушать и есть транскрипт — анализируем
    if (wasListening && !isListening && transcript.trim()) {
      // Небольшая задержка, чтобы transcript успел обновиться
      const timer = setTimeout(() => {
        analyzeResult(transcript);
      }, 200);
      return () => clearTimeout(timer);
    }
  }, [isListening, transcript, analyzeResult]);

  const latestResult = results[0];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4 md:p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Заголовок */}
        <header className="text-center">
          <h1 className="text-3xl md:text-4xl font-bold text-indigo-900">
            🎤 Тренажёр произношения
          </h1>
          <p className="text-gray-600 mt-2">
            Произнесите фразу и получите обратную связь по точности
          </p>
        </header>

        {/* Ввод эталонного текста */}
        <section className="bg-white rounded-xl shadow-lg p-6 space-y-4">
          <h2 className="text-xl font-semibold text-gray-800">📝 Эталонный текст</h2>
          <textarea
            value={referenceText}
            onChange={(e) => setReferenceText(e.target.value)}
            className="w-full p-3 border-2 border-gray-200 rounded-lg focus:border-indigo-500 focus:outline-none resize-none"
            rows={2}
            placeholder="Введите фразу для произнесения..."
          />
        </section>

        {/* Кнопка записи */}
        <section className="bg-white rounded-xl shadow-lg p-6 text-center space-y-4">
          <h2 className="text-xl font-semibold text-gray-800">🎙️ Распознавание речи</h2>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-lg">
              ⚠️ {error}
            </div>
          )}

          <div className="flex flex-col items-center gap-4">
            {!isListening ? (
              <button
                onClick={startListening}
                disabled={!referenceText.trim()}
                className="px-8 py-4 bg-indigo-600 text-white rounded-full text-lg font-semibold hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all transform hover:scale-105 active:scale-95 shadow-lg"
              >
                🎤 Начать запись
              </button>
            ) : (
              <button
                onClick={stopAndAnalyze}
                className="px-8 py-4 bg-red-600 text-white rounded-full text-lg font-semibold hover:bg-red-700 transition-all transform hover:scale-105 active:scale-95 shadow-lg animate-pulse"
              >
                ⏹️ Остановить
              </button>
            )}

            {isListening && (
              <div className="flex items-center gap-2 text-red-600">
                <span className="w-3 h-3 bg-red-500 rounded-full animate-ping"></span>
                <span className="font-medium">Слушаю...</span>
              </div>
            )}
          </div>

          {/* Промежуточный транскрипт */}
          {transcript && (
            <div className="mt-4 p-4 bg-gray-50 rounded-lg border">
              <p className="text-sm text-gray-500 mb-1">Распознанный текст:</p>
              <p className="text-lg text-gray-800 italic">"{transcript}"</p>
            </div>
          )}
        </section>

        {/* Результат анализа */}
        {latestResult && (
          <section className="bg-white rounded-xl shadow-lg p-6 space-y-6">
            <h2 className="text-xl font-semibold text-gray-800">📊 Результат анализа</h2>

            {/* Задача 1.3 — Цветная плашка с процентом */}
            <div className="flex flex-wrap gap-4 items-center">
              <div>
                <p className="text-sm text-gray-500 mb-1">Точность (по символам):</p>
                <AccuracyBadge percent={latestResult.accuracy} label="посимвольно" />
              </div>
              <div>
                <p className="text-sm text-gray-500 mb-1">Точность (по словам):</p>
                <AccuracyBadge percent={latestResult.wordAccuracy} label="по словам" />
              </div>
            </div>

            {/* Задача 1.4 — Подсветка различий */}
            <div>
              <div className="flex items-center gap-2 mb-3">
                <p className="text-sm font-medium text-gray-600">Режим подсветки:</p>
                <button
                  onClick={() => setDiffMode('words')}
                  className={`px-3 py-1 rounded-full text-sm font-medium transition ${
                    diffMode === 'words'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }`}
                >
                  По словам
                </button>
                <button
                  onClick={() => setDiffMode('chars')}
                  className={`px-3 py-1 rounded-full text-sm font-medium transition ${
                    diffMode === 'chars'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }`}
                >
                  По символам
                </button>
              </div>

              <DiffDisplay
                reference={latestResult.reference}
                recognized={latestResult.recognized}
                mode={diffMode}
              />
            </div>

            {/* Задача 1.5 — Точность по словам */}
            <WordAccuracyList
              reference={latestResult.reference}
              recognized={latestResult.recognized}
            />
          </section>
        )}

        {/* История результатов */}
        {results.length > 1 && (
          <section className="bg-white rounded-xl shadow-lg p-6 space-y-4">
            <h2 className="text-xl font-semibold text-gray-800">📜 История</h2>
            <div className="space-y-2">
              {results.slice(1).map((result, index) => (
                <div
                  key={result.timestamp}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                >
                  <span className="text-gray-600 text-sm truncate max-w-[60%]">
                    "{result.recognized}"
                  </span>
                  <AccuracyBadge percent={result.accuracy} />
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Информация */}
        <footer className="text-center text-sm text-gray-500 pt-4">
          <p>💡 Совет: используйте Chrome или Edge для лучшей поддержки распознавания речи</p>
          <p className="mt-1">Пороги: 🟢 ≥85% | 🟡 ≥60% | 🔴 &lt;60%</p>
        </footer>
      </div>
    </div>
  );
}
