/**
 * Юнит-тесты для утилит точности
 * Запускаются в консоли при импорте
 */

import {
  calcAccuracy,
  getAccuracyColor,
  levenshteinDistance,
  normalizeText,
  calcWordAccuracy,
  calcOverallWordAccuracy,
  highlightDiffChars,
  highlightDiffWords,
} from './accuracy';

function assert(condition: boolean, message: string) {
  if (!condition) {
    console.error(`❌ FAIL: ${message}`);
  } else {
    console.log(`✅ PASS: ${message}`);
  }
}

console.group('=== Тесты calcAccuracy ===');

// Тест 1: Полное совпадение
{
  const result = calcAccuracy('привет', 'привет');
  assert(result === 100, `Полное совпадение: "привет" vs "привет" → ${result}% (ожидалось 100%)`);
}

// Тест 2: Без учёта регистра
{
  const result = calcAccuracy('Привет', 'привет');
  assert(result === 100, `Без учёта регистра: "Привет" vs "привет" → ${result}% (ожидалось 100%)`);
}

// Тест 3: Без учёта пунктуации
{
  const result = calcAccuracy('Привет!', 'привет');
  assert(result === 100, `Без учёта пунктуации: "Привет!" vs "привет" → ${result}% (ожидалось 100%)`);
}

// Тест 4: Одна ошибка в слове из 6 символов
{
  const result = calcAccuracy('привет', 'привед');
  // Левенштейн = 1, maxLen = 6, accuracy = (6-1)/6 * 100 = 83.33 → 83
  assert(result === 83, `Одна замена: "привет" vs "привед" → ${result}% (ожидалось 83%)`);
}

// Тест 5: Полное несовпадение
{
  const result = calcAccuracy('abc', 'xyz');
  // Левенштейн = 3, maxLen = 3, accuracy = (3-3)/3 * 100 = 0
  assert(result === 0, `Полное несовпадение: "abc" vs "xyz" → ${result}% (ожидалось 0%)`);
}

console.groupEnd();

console.group('=== Тесты getAccuracyColor ===');

// Тест 6: 90 → green
{
  const color = getAccuracyColor(90);
  assert(color === 'green', `90% → ${color} (ожидалось green)`);
}

// Тест 7: 70 → yellow
{
  const color = getAccuracyColor(70);
  assert(color === 'yellow', `70% → ${color} (ожидалось yellow)`);
}

// Тест 8: 50 → red
{
  const color = getAccuracyColor(50);
  assert(color === 'red', `50% → ${color} (ожидалось red)`);
}

// Тест 9: Граничные значения
{
  assert(getAccuracyColor(85) === 'green', `85% → green (граница HIGH)`);
  assert(getAccuracyColor(84) === 'yellow', `84% → yellow (граница HIGH-1)`);
  assert(getAccuracyColor(60) === 'yellow', `60% → yellow (граница MEDIUM)`);
  assert(getAccuracyColor(59) === 'red', `59% → red (граница MEDIUM-1)`);
}

console.groupEnd();

console.group('=== Тесты calcWordAccuracy ===');

// Тест 10: Точность по словам
{
  const results = calcWordAccuracy('я люблю кодить', 'я люблю писать');
  console.log('Слова:', results);
  assert(results.length === 3, `Должно быть 3 слова, получено ${results.length}`);
  assert(results[0].accuracy === 100, `"я" vs "я" → ${results[0].accuracy}% (ожидалось 100%)`);
  assert(results[1].accuracy === 100, `"люблю" vs "люблю" → ${results[1].accuracy}% (ожидалось 100%)`);
  assert(results[2].accuracy < 100, `"кодить" vs "писать" → ${results[2].accuracy}% (ожидалось < 100%)`);
}

console.groupEnd();

console.group('=== Тесты highlightDiffChars ===');

// Тест 11: Подсветка символов
{
  const segments = highlightDiffChars('привет', 'привед');
  console.log('Сегменты (посимвольно):', segments);
  assert(segments.length > 0, `Должны быть сегменты, получено ${segments.length}`);
}

console.groupEnd();

console.group('=== Тесты highlightDiffWords ===');

// Тест 12: Подсветка слов
{
  const segments = highlightDiffWords('я люблю кодить каждый день', 'я люблю писать каждый');
  console.log('Сегменты (по словам):', segments);
  assert(segments.length > 0, `Должны быть сегменты, получено ${segments.length}`);
}

console.groupEnd();

console.group('=== Тесты calcOverallWordAccuracy ===');

// Тест 13: Общая точность по словам
{
  const overall = calcOverallWordAccuracy('я люблю кодить', 'я люблю писать');
  console.log('Общая точность по словам:', overall);
  assert(overall >= 0 && overall <= 100, `Общая точность в пределах 0-100: ${overall}%`);
}

console.groupEnd();

console.log('\n🎉 Все тесты завершены!');
