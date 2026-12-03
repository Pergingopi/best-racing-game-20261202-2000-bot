// Senja Circuit — sound, synthesized live with WebAudio oscillators. No
// audio files: an engine hum that follows speed, a skid hiss while drifting,
// a beep for lap lines and a short fanfare at the finish. Everything is
// created lazily on the first user gesture, so loading the page is silent.
export function createAudio() {
  let ctx = null;
  let engineOsc = null;
  let engineOsc2 = null;
  let engineGain = null;
  let engineFilter = null;
  let skidSrc = null;
  let skidGain = null;
  let muted = false;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') void ctx.resume();
      return true;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    // Engine: two detuned saws through a lowpass, gain follows the throttle.
    engineOsc = ctx.createOscillator();
    engineOsc.type = 'sawtooth';
    engineOsc2 = ctx.createOscillator();
    engineOsc2.type = 'square';
    engineFilter = ctx.createBiquadFilter();
    engineFilter.type = 'lowpass';
    engineFilter.frequency.value = 900;
    engineFilter.Q.value = 2;
    engineGain = ctx.createGain();
    engineGain.gain.value = 0;
    engineOsc.connect(engineFilter);
    engineOsc2.connect(engineFilter);
    engineFilter.connect(engineGain);
    engineGain.connect(ctx.destination);
    engineOsc.start();
    engineOsc2.start();
    // Skid: looped white noise through a bandpass.
    const len = ctx.sampleRate;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    skidSrc = ctx.createBufferSource();
    skidSrc.buffer = buf;
    skidSrc.loop = true;
    const skidFilter = ctx.createBiquadFilter();
    skidFilter.type = 'bandpass';
    skidFilter.frequency.value = 900;
    skidFilter.Q.value = 0.8;
    skidGain = ctx.createGain();
    skidGain.gain.value = 0;
    skidSrc.connect(skidFilter);
    skidFilter.connect(skidGain);
    skidGain.connect(ctx.destination);
    skidSrc.start();
    return true;
  }

  function beep(freq, dur, when = 0, type = 'sine', vol = 0.16) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  return {
    // Call from any key/click handler: unlocks audio for the session.
    unlock() { ensure(); },
    get muted() { return muted; },
    toggleMute() {
      muted = !muted;
      if (engineGain) engineGain.gain.value = 0;
      if (skidGain) skidGain.gain.value = 0;
      return muted;
    },
    // Called every frame while racing: speedRatio 0..1, throttle 0..1.
    engine(speedRatio, throttle, racing) {
      if (!ctx || muted) return;
      const t = ctx.currentTime;
      const freq = 58 + speedRatio * 175 + throttle * 22;
      engineOsc.frequency.setTargetAtTime(freq, t, 0.06);
      engineOsc2.frequency.setTargetAtTime(freq * 1.494, t, 0.06);
      engineFilter.frequency.setTargetAtTime(500 + speedRatio * 1600, t, 0.08);
      const target = racing ? 0.028 + throttle * 0.05 + speedRatio * 0.03 : 0;
      engineGain.gain.setTargetAtTime(target, t, 0.09);
    },
    skid(amount) {
      if (!ctx || muted || !skidGain) return;
      skidGain.gain.setTargetAtTime(Math.min(0.12, amount * 0.12), ctx.currentTime, 0.05);
    },
    countdownBeep(final) {
      beep(final ? 880 : 440, final ? 0.45 : 0.18, 0, 'square', 0.12);
    },
    lapBeep() {
      beep(660, 0.12, 0, 'sine', 0.18);
      beep(990, 0.22, 0.12, 'sine', 0.18);
    },
    finishFanfare() {
      const notes = [523, 659, 784, 1047, 784, 1047];
      notes.forEach((f, i) => beep(f, 0.22, i * 0.14, 'triangle', 0.2));
    },
    click() { beep(1200, 0.05, 0, 'sine', 0.08); },
  };
}
