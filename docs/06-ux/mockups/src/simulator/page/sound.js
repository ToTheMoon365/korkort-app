// What one hears in a lesson: the teacher's voice, which is the phone's own and costs nothing, the
// blinker, and someone who honks. One button turns all of it off, and the device remembers it.
export class Sound {
  constructor() {
    this.on = localStorage.getItem('sound') !== 'off';
    this.box = null;
  }
  /** A phone lets a page sound only after a touch, so each touch calls this. */
  wake() {
    if (!this.on || !window.AudioContext) return;
    this.box ||= new AudioContext();
    if (this.box.state === 'suspended') this.box.resume();
  }
  toggle() {
    this.on = !this.on;
    localStorage.setItem('sound', this.on ? 'on' : 'off');
    if (this.on) this.wake();
    else window.speechSynthesis?.cancel();
  }
  /**
   * Says a line in Swedish, in place of the one before it, and gives whether it could: without a Swedish
   * voice on the device it is silent. What the learner has asked to hear is said also when the sound is off.
   */
  say(text, asked = false) {
    const speech = window.speechSynthesis;
    if ((!this.on && !asked) || !speech) return false;
    const voice = speech
      .getVoices()
      .find((v) => v.localService && v.lang.toLowerCase().startsWith('sv'));
    if (!voice) return false;
    speech.cancel();
    const line = new SpeechSynthesisUtterance(text);
    Object.assign(line, { voice, lang: voice.lang, rate: 1.06 });
    speech.speak(line);
    return true;
  }
  /** A tone from a moment on, for some seconds. */
  tone(kind, pitch, from, long, loud) {
    const { box } = this,
      wave = box.createOscillator(),
      soft = box.createBiquadFilter(),
      level = box.createGain(),
      at = box.currentTime + from;
    wave.type = kind;
    wave.frequency.value = pitch;
    soft.type = 'lowpass';
    soft.frequency.value = 1500;
    level.gain.setValueAtTime(0, at);
    level.gain.linearRampToValueAtTime(loud, at + 0.012);
    level.gain.setValueAtTime(loud, at + long);
    level.gain.linearRampToValueAtTime(0, at + long + 0.05);
    wave.connect(soft).connect(level).connect(box.destination);
    wave.start(at);
    wave.stop(at + long + 0.06);
  }
  /** Two short ones, as from someone who waits behind you. */
  horn() {
    if (!this.on || this.box?.state !== 'running') return;
    for (const [from, long] of [
      [0, 0.1],
      [0.2, 0.26],
    ])
      for (const pitch of [410, 515]) this.tone('sawtooth', pitch, from, long, 0.07);
  }
  /** The relay of the blinker: a tick when the lamp lights, and a lower one when it goes out. */
  tick(lit) {
    if (!this.on || this.box?.state !== 'running') return;
    this.tone('square', lit ? 1150 : 820, 0, 0.004, 0.035);
  }
}
