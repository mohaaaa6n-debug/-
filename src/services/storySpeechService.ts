export interface SpeechOptions {
  rate?: number; // 0.8 = calm for kids, 0.95 = normal
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (message: string) => void;
}

export function isSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function pickArabicVoice(): SpeechSynthesisVoice | null {
  if (!isSpeechSupported()) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;
  const exact = voices.find((v) => v.lang.toLowerCase().startsWith('ar-eg') || v.lang.toLowerCase().startsWith('ar-sa'));
  if (exact) return exact;
  return voices.find((v) => v.lang.toLowerCase().startsWith('ar')) ?? null;
}

export function stopStorySpeech(): void {
  if (!isSpeechSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // ignore
  }
}

export function speakStoryText(text: string, options: SpeechOptions = {}): boolean {
  if (!isSpeechSupported()) {
    options.onError?.('المتصفح الحالي لا يدعم ميزة القراءة الصوتية.');
    return false;
  }

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'ar-SA';
    utterance.rate = options.rate ?? 0.85;
    utterance.pitch = 1;

    const arVoice = pickArabicVoice();
    if (arVoice) {
      utterance.voice = arVoice;
      utterance.lang = arVoice.lang;
    }

    utterance.onstart = () => options.onStart?.();
    utterance.onend = () => options.onEnd?.();
    utterance.onerror = () =>
      options.onError?.('تعذرت القراءة الصوتية على هذا الجهاز. يمكنك قراءة القصة مباشرة.');

    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    options.onError?.('تعذرت القراءة الصوتية حالياً.');
    return false;
  }
}
