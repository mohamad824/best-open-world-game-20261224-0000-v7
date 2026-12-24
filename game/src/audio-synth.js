// audio-synth.js — procedural WebAudio: music layers, ambience, sfx, mixer.

var HD = window.HD || (window.HD = {});

(function () {
  var AudioCtx = window.AudioContext || window.webkitAudioContext;
  HD.audio = {
    ctx: null,
    started: false,
    masterGain: null,
    musicGain: null,
    ambGain: null,
    sfxGain: null,
    oscCache: {},
    musicLoop: null,
    ambLoop: null,
    muted: false,
    state: 'calm', // calm, combat, boss
    init: function () {
      if (!AudioCtx) return;
      try {
        this.ctx = new AudioCtx();
      } catch { return; }
      this.masterGain = this.ctx.createGain();
      this.masterGain.connect(this.ctx.destination);
      this.musicGain = this.ctx.createGain();
      this.ambGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.musicGain.connect(this.masterGain);
      this.ambGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.setMix(1, 1, 1);
    },
    setMix: function (music, amb, sfx) {
      if (this.musicGain) this.musicGain.gain.value = music;
      if (this.ambGain) this.ambGain.gain.value = amb;
      if (this.sfxGain) this.sfxGain.gain.value = sfx;
    },
    start: function () {
      if (!this.ctx || this.started) return;
      this.started = true;
      this.ctx.resume();
      this._music();
      this._ambience();
    },
    mute: function (m) { this.muted = m; if (this.masterGain) this.masterGain.gain.value = m ? 0 : 1; },
    _tone: function (freq, dur, type, gain, when) {
      if (!this.ctx || this.muted) return;
      var t = when || this.ctx.currentTime;
      var o = this.ctx.createOscillator();
      var g = this.ctx.createGain();
      o.type = type || 'sine';
      o.frequency.value = freq;
      o.connect(g);
      g.connect(this.sfxGain);
      g.gain.setValueAtTime(gain || 0.1, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.start(t);
      o.stop(t + dur);
    },
    _noiseBurst: function (dur, gain, when) {
      if (!this.ctx || this.muted) return;
      var t = when || this.ctx.currentTime;
      var bufferSize = this.ctx.sampleRate * dur;
      var buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      var data = buffer.getChannelData(0);
      for (var i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
      var n = this.ctx.createBufferSource();
      n.buffer = buffer;
      var g = this.ctx.createGain();
      n.connect(g);
      g.connect(this.sfxGain);
      g.gain.setValueAtTime(gain || 0.05, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      n.start(t);
      n.stop(t + dur);
    },
    // ---- music layers ----
    _music: function () {
      if (!this.ctx || this.muted) return;
      var ctx = this.ctx;
      var base = 220;
      // calm pad
      var pad = ctx.createOscillator();
      pad.type = 'triangle';
      pad.frequency.value = base / 2;
      var padG = ctx.createGain();
      padG.gain.value = 0.06;
      pad.connect(padG);
      padG.connect(this.musicGain);
      pad.start();
      // plucked melody (repeat)
      var melody = function () {
        if (!HD.audio.ctx || HD.audio.muted) return;
        var notes = [base, base * 1.25, base * 1.5, base * 1.25, base, base * 1.25, base * 1.5, base * 2];
        var n = notes[Math.floor(Math.random() * notes.length)];
        HD.audio._tone(n, 0.3, 'sine', 0.04);
        setTimeout(melody, 1100 + Math.random() * 700);
      };
      melody();
    },
    _ambience: function () {
      var self = this;
      var loop = function () {
        if (!HD.audio.ctx || HD.audio.muted) { setTimeout(loop, 1000); return; }
        var b = HD.sky ? HD.sky.weather : 'clear';
        if (b === 'rain') { self._tone(120, 0.5, 'sine', 0.015); self._noiseBurst(0.4, 0.02); }
        else if (b === 'sandstorm') { self._noiseBurst(0.3, 0.04); }
        else if (b === 'snow') { self._tone(200, 0.4, 'sine', 0.012); }
        else { self._tone(330, 0.2, 'sine', 0.018); }
        setTimeout(loop, 1500 + Math.random() * 1500);
      };
      loop();
    },
    // ---- sfx ----
    footstep: function (surface) {
      var f = surface === 'grass' ? 150 : surface === 'stone' ? 220 : surface === 'sand' ? 110 : surface === 'snow' ? 90 : 150;
      this._tone(f, 0.05, 'square', 0.03);
    },
    swing: function () { this._tone(800, 0.1, 'sine', 0.04); },
    hit: function () { this._tone(160, 0.12, 'square', 0.07); this._noiseBurst(0.08, 0.05); },
    block: function () { this._tone(600, 0.1, 'sine', 0.05); },
    parry: function () { this._tone(1000, 0.15, 'sine', 0.08); this._tone(1500, 0.15, 'sine', 0.05); },
    dodge: function () { this._tone(200, 0.1, 'sine', 0.04); },
    jump: function () { this._tone(400, 0.1, 'sine', 0.04); },
    coin: function () { this._tone(1100, 0.1, 'sine', 0.05); },
    ui: function () { this._tone(900, 0.06, 'sine', 0.03); },
  };
})();
