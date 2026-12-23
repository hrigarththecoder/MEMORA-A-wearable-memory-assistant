/* MEMORA Audio Recording Engine
 * - Consent-gated MediaRecorder lifecycle (start / pause / resume / stop)
 * - Web Audio API AnalyserNode live waveform rendering on <canvas>
 * - Accurate elapsed timer excluding paused duration
 * - Graceful error messages for permission denied / missing mic / unsupported browser
 */

(function (global) {
  'use strict';

  function pickSupportedMimeType() {
    if (typeof global.MediaRecorder === 'undefined') return '';
    const candidates = [
      'audio/webm;codecs=opus',
      'audio/webm',
      'audio/mp4',
      'audio/ogg;codecs=opus',
      'audio/ogg'
    ];
    for (const type of candidates) {
      if (typeof MediaRecorder.isTypeSupported === 'function' && MediaRecorder.isTypeSupported(type)) {
        return type;
      }
    }
    return '';
  }

  function mapMicError(err) {
    const name = (err && err.name) || '';
    if (!global.isSecureContext && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') {
      return {
        title: 'Secure connection required',
        message: 'Browsers only allow microphone access on HTTPS or http://localhost. You can still save a typed memory anytime.'
      };
    }
    if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
      return {
        title: 'Microphone permission denied',
        message: 'Allow microphone access in your browser site settings, then tap Record again. No audio was captured.'
      };
    }
    if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
      return {
        title: 'No microphone detected',
        message: 'Connect a microphone or headset and try again, or add a typed memory instead.'
      };
    }
    if (name === 'NotReadableError' || name === 'TrackStartError') {
      return {
        title: 'Microphone is busy',
        message: 'Another app may be using your microphone right now. Close it and try again.'
      };
    }
    if (name === 'SecurityError') {
      return {
        title: 'Microphone blocked by browser',
        message: 'Audio capture is blocked in this context. Try opening MEMORA over http://localhost or HTTPS.'
      };
    }
    return {
      title: 'Could not start recording',
      message: (err && err.message) || 'Your browser could not access the microphone. You can still create a typed memory.'
    };
  }

  class WaveformRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas ? canvas.getContext('2d') : null;
      this.rafId = null;
      this.analyser = null;
      this.dataArray = null;
      this.mode = 'idle'; // idle | recording | paused
      this.phase = 0;
      this.bars = new Array(44).fill(0.12);
    }

    setCanvas(canvas) {
      this.canvas = canvas;
      this.ctx = canvas ? canvas.getContext('2d') : null;
      this.resize();
    }

    resize() {
      if (!this.canvas || !this.ctx) return;
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const dpr = Math.min(global.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(rect.width * dpr);
      this.canvas.height = Math.round(rect.height * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    attachAnalyser(analyser) {
      this.analyser = analyser;
      this.dataArray = analyser ? new Uint8Array(analyser.frequencyBinCount) : null;
    }

    setMode(mode) {
      this.mode = mode;
    }

    start() {
      if (this.rafId !== null) return;
      const loop = () => {
        this.draw();
        this.rafId = requestAnimationFrame(loop);
      };
      this.rafId = requestAnimationFrame(loop);
    }

    stop() {
      if (this.rafId !== null) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    }

    draw() {
      if (!this.canvas || !this.ctx) return;
      const rect = this.canvas.getBoundingClientRect();
      const width = rect.width;
      const height = rect.height;
      if (width === 0 || height === 0) return;

      if (this.canvas.width !== Math.round(width * Math.min(global.devicePixelRatio || 1, 2))) {
        this.resize();
      }

      const ctx = this.ctx;
      ctx.clearRect(0, 0, width, height);

      const count = this.bars.length;
      const gap = Math.max(3, width * 0.008);
      const barWidth = Math.max(3, (width - gap * (count - 1)) / count);
      const centerY = height / 2;
      const maxBarH = height * 0.84;

      if (this.mode === 'recording') {
        this.phase += 0.14;
      } else if (this.mode === 'idle') {
        this.phase += 0.035;
      }

      if (this.mode === 'recording' && this.analyser && this.dataArray) {
        this.analyser.getByteFrequencyData(this.dataArray);
      }

      for (let i = 0; i < count; i++) {
        let target = 0.08;
        const norm = i / (count - 1);
        const envelope = Math.sin(norm * Math.PI); // taller in center

        if (this.mode === 'recording') {
          let level = 0;
          if (this.analyser && this.dataArray) {
            const binStart = Math.floor((i / count) * (this.dataArray.length * 0.6));
            const binVal = this.dataArray[binStart] / 255;
            level = binVal;
          }
          // Subtle living floor so user always sees active movement even in quiet rooms
          const gentleWave = 0.14 + 0.12 * Math.abs(Math.sin(this.phase + i * 0.42));
          target = Math.min(1, Math.max(gentleWave, level * 1.18) * (0.45 + 0.55 * envelope));
        } else if (this.mode === 'paused') {
          target = Math.max(0.08, this.bars[i] * 0.94);
        } else {
          // Calm ambient breathing idle bars
          target = 0.08 + 0.11 * envelope * (0.5 + 0.5 * Math.sin(this.phase + i * 0.32));
        }

        this.bars[i] += (target - this.bars[i]) * (this.mode === 'recording' ? 0.32 : 0.12);
        const barH = Math.max(6, this.bars[i] * maxBarH);
        const x = i * (barWidth + gap);
        const y = centerY - barH / 2;

        if (this.mode === 'recording') {
          ctx.fillStyle = i % 2 === 0 ? '#c9f39a' : '#6ee7b7';
        } else if (this.mode === 'paused') {
          ctx.fillStyle = 'rgba(250, 204, 21, 0.72)';
        } else {
          ctx.fillStyle = 'rgba(167, 243, 208, 0.42)';
        }

        const r = Math.min(barWidth / 2, barH / 2);
        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, barH, r);
        ctx.fill();
      }
    }
  }

  class AudioRecorderController {
    constructor({ canvas, onStateChange, onTick, onComplete, onError }) {
      this.waveform = new WaveformRenderer(canvas);
      this.onStateChange = onStateChange || (() => {});
      this.onTick = onTick || (() => {});
      this.onComplete = onComplete || (() => {});
      this.onError = onError || (() => {});

      this.state = 'idle'; // idle | recording | paused | stopped
      this.mediaStream = null;
      this.mediaRecorder = null;
      this.audioContext = null;
      this.chunks = [];
      this.mimeType = '';

      this.timerInterval = null;
      this.accumulatedMs = 0;
      this.segmentStartedAt = 0;
      this.lastBlob = null;
      this.lastDurationSec = 0;
    }

    initVisuals(canvas) {
      this.waveform.setCanvas(canvas);
      this.waveform.start();
    }

    getElapsedMs() {
      if (this.state === 'recording') {
        return this.accumulatedMs + (Date.now() - this.segmentStartedAt);
      }
      return this.accumulatedMs;
    }

    startTimer() {
      this.stopTimer();
      this.onTick(Math.floor(this.getElapsedMs() / 1000));
      this.timerInterval = setInterval(() => {
        this.onTick(Math.floor(this.getElapsedMs() / 1000));
      }, 250);
    }

    stopTimer() {
      if (this.timerInterval) {
        clearInterval(this.timerInterval);
        this.timerInterval = null;
      }
    }

    cleanupStream() {
      if (this.mediaStream) {
        this.mediaStream.getTracks().forEach(t => t.stop());
        this.mediaStream = null;
      }
      if (this.audioContext) {
        this.audioContext.close().catch(() => {});
        this.audioContext = null;
      }
      this.waveform.attachAnalyser(null);
    }

    async start() {
      if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
        this.onError({
          title: 'Recording not supported',
          message: 'This browser does not support microphone capture. Try a modern version of Chrome, Edge, Firefox, or Safari, or save a typed memory.'
        });
        return false;
      }
      if (typeof global.MediaRecorder === 'undefined') {
        this.onError({
          title: 'MediaRecorder unavailable',
          message: 'Audio recording is unavailable in this browser. You can still create and search typed memories.'
        });
        return false;
      }

      try {
        this.mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      } catch (err) {
        this.onError(mapMicError(err));
        return false;
      }

      try {
        const AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (AudioCtx) {
          this.audioContext = new AudioCtx();
          const source = this.audioContext.createMediaStreamSource(this.mediaStream);
          const analyser = this.audioContext.createAnalyser();
          analyser.fftSize = 256;
          analyser.smoothingTimeConstant = 0.78;
          source.connect(analyser);
          this.waveform.attachAnalyser(analyser);
        }
      } catch {
        // Visualizer falls back to gentle rhythmic bars if AudioContext is blocked
      }

      this.chunks = [];
      this.mimeType = pickSupportedMimeType();
      const options = this.mimeType ? { mimeType: this.mimeType } : undefined;

      try {
        this.mediaRecorder = options ? new MediaRecorder(this.mediaStream, options) : new MediaRecorder(this.mediaStream);
      } catch (err) {
        this.cleanupStream();
        this.onError(mapMicError(err));
        return false;
      }

      this.mediaRecorder.ondataavailable = event => {
        if (event.data && event.data.size > 0) {
          this.chunks.push(event.data);
        }
      };

      this.mediaRecorder.onstop = () => {
        const durationSec = Math.max(1, Math.round(this.accumulatedMs / 1000));
        const finalType = (this.chunks[0] && this.chunks[0].type) || this.mimeType || 'audio/webm';
        this.lastBlob = new Blob(this.chunks, { type: finalType });
        this.lastDurationSec = durationSec;
        this.cleanupStream();
        this.waveform.setMode('idle');
        this.state = 'stopped';
        this.onStateChange(this.state);
        this.onComplete({
          blob: this.lastBlob,
          duration: durationSec,
          mimeType: finalType
        });
      };

      this.mediaRecorder.onerror = () => {
        this.cleanupStream();
        this.stopTimer();
        this.state = 'idle';
        this.waveform.setMode('idle');
        this.onStateChange(this.state);
        this.onError({
          title: 'Recording interrupted',
          message: 'An unexpected audio error stopped the recording. Please try again.'
        });
      };

      this.accumulatedMs = 0;
      this.segmentStartedAt = Date.now();
      this.lastBlob = null;
      this.mediaRecorder.start(250);
      this.state = 'recording';
      this.waveform.setMode('recording');
      this.onStateChange(this.state);
      this.startTimer();
      return true;
    }

    pause() {
      if (this.state !== 'recording' || !this.mediaRecorder) return;
      if (this.mediaRecorder.state === 'recording') {
        this.mediaRecorder.pause();
        this.accumulatedMs += Date.now() - this.segmentStartedAt;
        this.stopTimer();
        this.state = 'paused';
        this.waveform.setMode('paused');
        this.onStateChange(this.state);
        this.onTick(Math.floor(this.accumulatedMs / 1000));
      }
    }

    resume() {
      if (this.state !== 'paused' || !this.mediaRecorder) return;
      if (this.mediaRecorder.state === 'paused') {
        this.mediaRecorder.resume();
        this.segmentStartedAt = Date.now();
        this.state = 'recording';
        this.waveform.setMode('recording');
        this.onStateChange(this.state);
        this.startTimer();
      }
    }

    stop() {
      if (!this.mediaRecorder || (this.state !== 'recording' && this.state !== 'paused')) return;
      if (this.state === 'recording') {
        this.accumulatedMs += Date.now() - this.segmentStartedAt;
      }
      this.stopTimer();
      this.onTick(Math.floor(this.accumulatedMs / 1000));
      try {
        this.mediaRecorder.stop();
      } catch {
        this.cleanupStream();
        this.state = 'idle';
        this.waveform.setMode('idle');
        this.onStateChange(this.state);
      }
    }

    reset() {
      this.stopTimer();
      this.cleanupStream();
      this.chunks = [];
      this.lastBlob = null;
      this.lastDurationSec = 0;
      this.accumulatedMs = 0;
      this.state = 'idle';
      this.waveform.setMode('idle');
      this.onTick(0);
      this.onStateChange(this.state);
    }
  }

  function formatDuration(totalSeconds) {
    const sec = Math.max(0, Math.floor(Number(totalSeconds) || 0));
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  }

  global.MemoraAudio = {
    AudioRecorderController,
    formatDuration
  };
})(window);
