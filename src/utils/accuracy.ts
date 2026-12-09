/**
 * Утилиты для расчёта точности распознавания речи
 */

// Пороги для цветовой индикации
export const ACCURACY_THRESHOLDS = {
  HIGH: 85,   // >= 85% → green
  MEDIUM: 60, // >= 60% → yellow
  // < 60% → red
} as const;

/**
 * Нормализация текста: приведение к нижнему регистру, удаление пунктуации и лишних пробелов
 */
export function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, '') // удаляем всё кроме букв, цифр и пробелов
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Расстояние Левенштейна между двумя строками (классический алгоритм)
 */
export function levenshteinDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;

  // Матрица (m+1) x (n+1)
  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    Array(n + 1).fill(0)
  );

  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,       // удаление
        dp[i][j - 1] + 1,       // вставка
        dp[i - 1][j - 1] + cost // замена
      );
    }
  }

  return dp[m][n];
}

/**
 * Расчёт точности в процентах по расстоянию Левенштейна.
 * Без учёта регистра и пунктуации.
 * Возвращает число от 0 до 100.
 */
export function calcAccuracy(reference: string, recognized: string): number {
  const ref = normalizeText(reference);
  const rec = normalizeText(recognized);

  if (ref.length === 0 && rec.length === 0) return 100;
  if (ref.length === 0) return 0;

  const distance = levenshteinDistance(ref, rec);
  const maxLen = Math.max(ref.length, rec.length);
  const accuracy = ((maxLen - distance) / maxLen) * 100;

  return Math.round(Math.max(0, Math.min(100, accuracy)));
}

/**
 * Расчёт точности по словам для предложения.
 * Возвращает массив объектов с точностью по каждому слову.
 */
export function calcWordAccuracy(
  reference: string,
  recognized: string
): { refWord: string; recWord: string; accuracy: number }[] {
  const refWords = normalizeText(reference).split(' ').filter(Boolean);
  const recWords = normalizeText(recognized).split(' ').filter(Boolean);

  const results: { refWord: string; recWord: string; accuracy: number }[] = [];

  const maxLen = Math.max(refWords.length, recWords.length);

  for (let i = 0; i < maxLen; i++) {
    const refWord = refWords[i] || '';
    const recWord = recWords[i] || '';

    if (!refWord && !recWord) continue;

    const wordAccuracy = calcAccuracy(refWord, recWord);
    results.push({ refWord, recWord, accuracy: wordAccuracy });
  }

  return results;
}

/**
 * Общая точность по словам для предложения (среднее по словам).
 */
export function calcOverallWordAccuracy(
  reference: string,
  recognized: string
): number {
  const wordResults = calcWordAccuracy(reference, recognized);
  if (wordResults.length === 0) return 0;

  const sum = wordResults.reduce((acc, w) => acc + w.accuracy, 0);
  return Math.round(sum / wordResults.length);
}

/**
 * Цветовая индикация по порогам.
 */
export function getAccuracyColor(percent: number): 'green' | 'yellow' | 'red' {
  if (percent >= ACCURACY_THRESHOLDS.HIGH) return 'green';
  if (percent >= ACCURACY_THRESHOLDS.MEDIUM) return 'yellow';
  return 'red';
}

/**
 * Подсветка различий между эталонным и распознанным текстом.
 * Для одного слова — посимвольно, для предложения — по словам.
 *
 * ВАЖНО: НЕ использует innerHTML с пользовательскими данными.
 * Возвращает массив сегментов с типом (match/mismatch/insert/delete),
 * которые рендерятся через React (безопасно от XSS).
 */
export interface DiffSegment {
  type: 'match' | 'mismatch' | 'insert' | 'delete';
  text: string;
}

/**
 * Подсветка различий для одного слова (посимвольно).
 */
export function highlightDiffChars(
  reference: string,
  recognized: string
): DiffSegment[] {
  const ref = normalizeText(reference);
  const rec = normalizeText(recognized);

  // Используем алгоритм Needleman-Wunsch (упрощённый) для выравнивания
  const segments: DiffSegment[] = [];

  // Простой подход: LCS (longest common subsequence) для выравнивания
  const m = ref.length;
  const n = rec.length;

  // DP таблица для LCS
  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    Array(n + 1).fill(0)
  );

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (ref[i - 1] === rec[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }

  // Восстановление выравнивания
  let i = m, j = n;
  const aligned: { char: string; type: 'match' | 'mismatch' | 'insert' | 'delete' }[] = [];

  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && ref[i - 1] === rec[j - 1]) {
      aligned.unshift({ char: ref[i - 1], type: 'match' });
      i--;
      j--;
    } else if (j > 0 && (i === 0 || dp[i][j - 1] >= dp[i - 1][j])) {
      aligned.unshift({ char: rec[j - 1], type: 'insert' });
      j--;
    } else {
      aligned.unshift({ char: ref[i - 1], type: 'delete' });
      i--;
    }
  }

  // Группируем последовательные символы одного типа
  for (const item of aligned) {
    const last = segments[segments.length - 1];
    if (last && last.type === item.type) {
      last.text += item.char;
    } else {
      segments.push({
        type: item.type === 'insert' ? 'insert' : item.type === 'delete' ? 'delete' : 'match',
        text: item.char,
      });
    }
  }

  return segments;
}

/**
 * Подсветка различий для предложения (по словам).
 */
export function highlightDiffWords(
  reference: string,
  recognized: string
): DiffSegment[] {
  const refWords = normalizeText(reference).split(' ').filter(Boolean);
  const recWords = normalizeText(recognized).split(' ').filter(Boolean);

  const segments: DiffSegment[] = [];

  // LCS по словам
  const m = refWords.length;
  const n = recWords.length;

  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    Array(n + 1).fill(0)
  );

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (refWords[i - 1] === recWords[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }

  // Восстановление
  let i = m, j = n;
  const aligned: { word: string; type: 'match' | 'mismatch' | 'insert' | 'delete' }[] = [];

  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && refWords[i - 1] === recWords[j - 1]) {
      aligned.unshift({ word: refWords[i - 1], type: 'match' });
      i--;
      j--;
    } else if (i > 0 && j > 0) {
      // Заменяем: слово из эталона не совпало
      aligned.unshift({ word: refWords[i - 1], type: 'mismatch' });
      i--;
      j--;
    } else if (j > 0 && (i === 0 || dp[i][j - 1] >= dp[i - 1][j])) {
      aligned.unshift({ word: recWords[j - 1], type: 'insert' });
      j--;
    } else {
      aligned.unshift({ word: refWords[i - 1], type: 'delete' });
      i--;
    }
  }

  // Группируем
  for (const item of aligned) {
    const last = segments[segments.length - 1];
    if (last && last.type === item.type) {
      last.text += ' ' + item.word;
    } else {
      segments.push({ type: item.type, text: item.word });
    }
  }

  return segments.map(s => ({ ...s, text: s.text.trim() }));
}
