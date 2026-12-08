"use client";

let cachedJaVoice: SpeechSynthesisVoice | null = null;
let currentAudio: HTMLAudioElement | null = null;

function pickBestJapaneseVoice(): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return cachedJaVoice;

  const jaVoices = voices.filter((v) => v.lang.toLowerCase().startsWith("ja"));
  if (!jaVoices.length) return null;

  const preferred =
    jaVoices.find((v) => /nanami|keita|kyoko|otoya|google|natural/i.test(v.name)) ||
    jaVoices[0];

  cachedJaVoice = preferred;
  return preferred;
}

let dialoguePlaybackToken = 0;

export function stopJapaneseSpeech() {
  dialoguePlaybackToken += 1;
  if (typeof window === "undefined") return;
  if (currentAudio) {
    currentAudio.pause();
    currentAudio = null;
  }
  if ("speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}

export function speakJapaneseDialogue(
  lines: Array<{ speaker: "narrator" | "M" | "F"; speakerName?: string; text: string }>,
  options?: {
    rate?: number;
    onLineChange?: (index: number) => void;
    onEnd?: () => void;
  }
) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    options?.onEnd?.();
    return;
  }
  stopJapaneseSpeech();
  const token = ++dialoguePlaybackToken;
  const rate = options?.rate ?? 0.95;

  const voices = window.speechSynthesis.getVoices();
  const jaVoices = voices.filter((v) => v.lang.toLowerCase().startsWith("ja"));
  const maleVoices = jaVoices.filter((v) => /keita|otoya|ichiro|daichi|naoki|male/i.test(v.name));
  const femaleVoices = jaVoices.filter((v) => /nanami|kyoko|haruka|ayumi|sayaka|mayu|aoi|female/i.test(v.name));
  const defaultVoice = pickBestJapaneseVoice();

  // Gán vai giọng riêng biệt cho từng speakerName để kể cả hội thoại 2 Nam hoặc 2 Nữ vẫn nghe rõ 2 người
  const slotMap = new Map<string, "M1" | "M2" | "F1" | "F2">();
  let maleIdx = 0;
  let femaleIdx = 0;

  const getRoleSlot = (line: { speaker: "narrator" | "M" | "F"; speakerName?: string }) => {
    if (line.speaker === "narrator") return "narrator" as const;
    const key = `${line.speaker}:${line.speakerName ?? "default"}`;
    const existing = slotMap.get(key);
    if (existing) return existing;
    if (line.speaker === "M") {
      maleIdx += 1;
      const slot = maleIdx === 1 ? "M1" : "M2";
      slotMap.set(key, slot);
      return slot;
    }
    femaleIdx += 1;
    const slot = femaleIdx === 1 ? "F1" : "F2";
    slotMap.set(key, slot);
    return slot;
  };

  let i = 0;
  const playNext = () => {
    if (token !== dialoguePlaybackToken) return;
    if (i >= lines.length) {
      options?.onLineChange?.(-1);
      options?.onEnd?.();
      return;
    }
    const line = lines[i];
    const slot = getRoleSlot(line);
    options?.onLineChange?.(i);
    const u = new SpeechSynthesisUtterance(line.text);
    u.lang = "ja-JP";

    if (slot === "M1") {
      u.rate = rate;
      u.pitch = 0.8;
      u.voice = maleVoices[0] || defaultVoice;
    } else if (slot === "M2") {
      u.rate = Math.max(0.65, rate * 0.94);
      u.pitch = 0.6;
      u.voice = maleVoices[1] || maleVoices[0] || defaultVoice;
    } else if (slot === "F1") {
      u.rate = rate;
      u.pitch = 1.2;
      u.voice = femaleVoices[0] || defaultVoice;
    } else if (slot === "F2") {
      u.rate = Math.max(0.65, rate * 0.95);
      u.pitch = 0.98;
      u.voice = femaleVoices[1] || femaleVoices[0] || defaultVoice;
    } else {
      u.rate = Math.max(0.65, rate * 0.92);
      u.pitch = 0.92;
      u.voice = femaleVoices[2] || defaultVoice;
    }

    u.onend = () => {
      if (token !== dialoguePlaybackToken) return;
      i += 1;
      window.setTimeout(playNext, 340);
    };
    u.onerror = () => {
      if (token !== dialoguePlaybackToken) return;
      i += 1;
      window.setTimeout(playNext, 180);
    };
    window.speechSynthesis.speak(u);
  };

  playNext();
}

export function speakJapanese(
  text: string,
  options?: { rate?: number; audioUrl?: string; onEnd?: () => void }
) {
  if (typeof window === "undefined") return;
  stopJapaneseSpeech();

  const rate = options?.rate ?? 0.95;

  if (options?.audioUrl) {
    const audio = new Audio(options.audioUrl);
    audio.playbackRate = rate;
    currentAudio = audio;
    audio.onended = () => {
      currentAudio = null;
      options?.onEnd?.();
    };
    audio.onerror = () => {
      currentAudio = null;
      speakWithTTS(text, rate, options?.onEnd);
    };
    audio.play().catch(() => {
      speakWithTTS(text, rate, options?.onEnd);
    });
    return;
  }

  speakWithTTS(text, rate, options?.onEnd);
}

function speakWithTTS(text: string, rate: number, onEnd?: () => void) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    onEnd?.();
    return;
  }
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "ja-JP";
  utterance.rate = rate;
  utterance.pitch = 1.02;

  const voice = pickBestJapaneseVoice();
  if (voice) utterance.voice = voice;

  utterance.onend = () => onEnd?.();
  utterance.onerror = () => onEnd?.();

  window.speechSynthesis.speak(utterance);
}

export function playSfx(type: "correct" | "wrong" | "celebrate" | "pop") {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const playTone = (freq: number, start: number, duration: number, gainVal: number, oscType: OscillatorType = "sine") => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = oscType;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(gainVal, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + duration);
    };

    if (type === "correct") {
      playTone(587.33, now, 0.12, 0.14, "triangle");
      playTone(880, now + 0.09, 0.22, 0.16, "triangle");
    } else if (type === "wrong") {
      playTone(240, now, 0.16, 0.14, "sawtooth");
      playTone(190, now + 0.11, 0.2, 0.12, "sawtooth");
    } else if (type === "pop") {
      playTone(520, now, 0.07, 0.08, "sine");
    } else if (type === "celebrate") {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, idx) => playTone(n, now + idx * 0.09, 0.28, 0.14, "triangle"));
    }
  } catch {
    // AudioContext blocked or unavailable
  }
}
