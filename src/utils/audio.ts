let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) {
    audioCtx = new Ctor();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {
      // Ignore autoplay restrictions before user interaction
    });
  }
  return audioCtx;
}

function playTone(
  frequency: number,
  durationSec: number,
  gainPeak = 0.08,
  type: OscillatorType = 'sine',
  delaySec = 0
): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime + delaySec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(frequency, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + durationSec + 0.02);
}

export function playCountdownBeep(): void {
  playTone(620, 0.09, 0.06, 'sine');
}

export function playWorkStartCue(): void {
  playTone(740, 0.12, 0.09, 'triangle', 0);
  playTone(980, 0.18, 0.09, 'triangle', 0.13);
}

export function playRestCue(): void {
  playTone(520, 0.14, 0.075, 'sine', 0);
  playTone(410, 0.22, 0.065, 'sine', 0.14);
}

export function playWorkoutCompleteCue(): void {
  playTone(523.25, 0.16, 0.09, 'triangle', 0);
  playTone(659.25, 0.16, 0.09, 'triangle', 0.15);
  playTone(783.99, 0.36, 0.1, 'triangle', 0.3);
}

const SPEECH_LOCALE_MAP: Record<string, string> = {
  en: 'en-US',
  sv: 'sv-SE',
  fr: 'fr-FR',
  de: 'de-DE',
};

export function cancelSpeech(): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore speech synthesis errors in restricted environments
  }
}

export function speakText(text: string, locale = 'en'): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  const trimmed = text.trim();
  if (!trimmed) return;

  try {
    const synth = window.speechSynthesis;
    synth.cancel();

    const targetLang = SPEECH_LOCALE_MAP[locale] ?? 'en-US';
    const utterance = new SpeechSynthesisUtterance(trimmed);
    utterance.lang = targetLang;
    utterance.rate = 0.98;
    utterance.pitch = 1;
    utterance.volume = 1;

    const voices = synth.getVoices();
    const langPrefix = targetLang.slice(0, 2).toLowerCase();
    const exactMatch = voices.find(
      (v) => v.lang.toLowerCase() === targetLang.toLowerCase()
    );
    const prefixMatch = voices.find((v) =>
      v.lang.toLowerCase().startsWith(langPrefix)
    );
    if (exactMatch ?? prefixMatch) {
      utterance.voice = exactMatch ?? prefixMatch ?? null;
    }

    synth.speak(utterance);
  } catch {
    // Ignore browsers blocking speech synthesis without gesture
  }
}
