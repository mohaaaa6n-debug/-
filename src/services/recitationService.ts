/**
 * Normalize Arabic Quranic text so spoken STT output compares fairly
 * against Uthmani script (diacritics, dagger alif, hamza variants, waqf marks).
 */
export function normalizeArabicWord(raw: string): string {
  return raw
    // Remove tashkeel, tatweel, dagger alif, Quranic annotation marks
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    // Normalize alif variants including alif wasla (ٱ)
    .replace(/[أإآٱ]/g, 'ا')
    // Normalize ya / alif maqsura
    .replace(/ى/g, 'ي')
    // Normalize ta marbuta
    .replace(/ة/g, 'ه')
    // Normalize hamza carriers
    .replace(/[ؤ]/g, 'و')
    .replace(/[ئ]/g, 'ي')
    // Keep only Arabic letters
    .replace(/[^\u0621-\u063A\u0641-\u064A]/g, '')
    .trim();
}

export interface WordCheckResult {
  original: string;
  normalized: string;
  status: 'correct' | 'mismatch';
}

export interface RecitationEvaluation {
  words: WordCheckResult[];
  correctCount: number;
  totalCount: number;
  accuracyPct: number;
}

/**
 * Sequential fuzzy word matcher (handles skipped words without cascading errors).
 */
export function evaluateRecitation(expectedText: string, spokenTranscript: string): RecitationEvaluation {
  const expectedRawWords = expectedText
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => normalizeArabicWord(w).length > 0);

  const spokenWords = spokenTranscript
    .split(/\s+/)
    .map((w) => normalizeArabicWord(w))
    .filter((w) => w.length > 0);

  let spokenCursor = 0;
  let correctCount = 0;

  const words: WordCheckResult[] = expectedRawWords.map((orig) => {
    const norm = normalizeArabicWord(orig);
    // Look ahead up to 4 words in spoken output to absorb fillers or brief skips
    const windowEnd = Math.min(spokenWords.length, spokenCursor + 5);
    let foundIdx = -1;
    for (let i = spokenCursor; i < windowEnd; i++) {
      const sp = spokenWords[i];
      if (sp === norm || isCloseMatch(norm, sp)) {
        foundIdx = i;
        break;
      }
    }

    if (foundIdx !== -1) {
      spokenCursor = foundIdx + 1;
      correctCount += 1;
      return { original: orig, normalized: norm, status: 'correct' };
    }

    return { original: orig, normalized: norm, status: 'mismatch' };
  });

  const totalCount = words.length;
  const accuracyPct = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0;
  return { words, correctCount, totalCount, accuracyPct };
}

function isCloseMatch(a: string, b: string): boolean {
  if (!a || !b) return false;
  if (Math.abs(a.length - b.length) > 1) return false;
  // Simple edit-distance <= 1 tolerance for minor STT spelling quirks (e.g. الرحمن / الرحمان)
  const aNoAlif = a.replace(/ا/g, '');
  const bNoAlif = b.replace(/ا/g, '');
  if (aNoAlif === bNoAlif) return true;
  if (a.length < 3 || b.length < 3) return a === b;
  let diffs = 0;
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i++;
      j++;
    } else {
      diffs++;
      if (diffs > 1) return false;
      if (a.length > b.length) i++;
      else if (b.length > a.length) j++;
      else {
        i++;
        j++;
      }
    }
  }
  return diffs + (a.length - i) + (b.length - j) <= 1;
}
