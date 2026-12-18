// Tiny generated sound effects (WebAudio, no audio files, works offline).
let context = null;

export function playTone(kind) {
  try {
    context = context || new (window.AudioContext || window.webkitAudioContext)();
    const notes = {
      play: [392, 587], hit: [196, 147], shield: [330, 440],
      heal: [523, 659, 784], win: [523, 659, 784, 1047], loss: [392, 330, 262],
    }[kind] || [440];
    notes.forEach((frequency, i) => {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = kind === 'hit' ? 'sawtooth' : 'sine';
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0.0001, context.currentTime + i * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.12, context.currentTime + i * 0.09 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + i * 0.09 + 0.22);
      oscillator.connect(gain).connect(context.destination);
      oscillator.start(context.currentTime + i * 0.09);
      oscillator.stop(context.currentTime + i * 0.09 + 0.24);
    });
  } catch {
    // Sound is decoration; the game must never fail because audio is blocked.
  }
}
