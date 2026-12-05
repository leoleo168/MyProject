(() => {
  'use strict';

  const hud = document.querySelector('#hud .row:last-child');
  const menu = document.getElementById('menuInstall');
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio || (!hud && !menu)) return;

  let ctx, output, timer;
  let enabled = false, pending = false;
  let beat = 0, nextTime = 0;
  const voices = new Set();
  const buttons = [];

  const style = document.createElement('style');
  style.textContent = `
    #hudMusic { pointer-events: auto; min-height: 36px; white-space: nowrap; }
    #menuMusic { min-height: 44px; }
    .dg-music[aria-pressed="true"] {
      background: #164e63;
      border-color: #67e8f9;
      color: #ecfeff;
    }
  `;
  document.head.append(style);

  // 16 小節循環：木琴感旋律與輕柔伴奏。
  // 0 代表休止；音高使用 MIDI 音符編號。
  const melody = [
    72, 76, 79, 76, 74, 77, 81, 0,
    76, 79, 84, 79, 77, 76, 74, 0,
    72, 76, 79, 84, 81, 79, 77, 0,
    76, 74, 72, 69, 74, 71, 72, 0,
    79, 81, 84, 81, 77, 81, 84, 0,
    79, 76, 72, 76, 74, 77, 79, 0,
    76, 79, 84, 86, 84, 81, 79, 0,
    77, 76, 74, 71, 72, 76, 72, 0
  ];
  const chords = [
    [48, 55], [50, 57], [52, 55], [55, 59],
    [48, 55], [53, 57], [57, 60], [55, 59],
    [48, 55], [53, 60], [48, 55], [55, 62],
    [52, 59], [53, 60], [55, 59], [48, 55]
  ];
  const stepSeconds = 60 / 104 / 2;

  function refresh() {
    const zh = document.documentElement.lang.toLowerCase().startsWith('zh');
    const label = zh
      ? `音樂：${enabled ? '開' : '關'}`
      : `Music: ${enabled ? 'On' : 'Off'}`;

    for (const button of buttons) {
      button.textContent = `🎵 ${label}`;
      button.setAttribute('aria-pressed', String(enabled));
      button.disabled = pending;
    }
  }

  function playNote(note, time, level, duration, type) {
    if (!note) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = 440 * 2 ** ((note - 69) / 12);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(level, time + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    osc.connect(gain);
    gain.connect(output);
    voices.add(osc);
    osc.onended = () => {
      voices.delete(osc);
      osc.disconnect();
      gain.disconnect();
    };
    osc.start(time);
    osc.stop(time + duration + 0.02);
  }

  function schedule() {
    if (!enabled || document.hidden || ctx.state !== 'running') return;
    // 分頁剛恢復時不補播已經錯過的音符。
    if (nextTime < ctx.currentTime) nextTime = ctx.currentTime + 0.04;
    while (nextTime < ctx.currentTime + 0.15) {
      const [bass, harmony] = chords[Math.floor(beat / 4)];
      playNote(melody[beat], nextTime, 0.18, 0.26, 'triangle');
      if (beat % 4 === 0) playNote(bass, nextTime, 0.15, 0.46, 'sine');
      if (beat % 4 === 2) playNote(harmony, nextTime, 0.09, 0.32, 'sine');
      beat = (beat + 1) % melody.length;
      nextTime += stepSeconds;
    }
  }

  function stopPlayback() {
    clearInterval(timer);
    timer = undefined;
    if (output) output.gain.setValueAtTime(0, ctx.currentTime);
    for (const voice of voices) {
      try { voice.stop(); } catch {}
    }
    voices.clear();
  }

  function startPlayback() {
    stopPlayback();
    if (!enabled || document.hidden || ctx.state !== 'running') return;
    output.gain.setValueAtTime(0.22, ctx.currentTime);
    nextTime = ctx.currentTime + 0.06;
    schedule();
    timer = setInterval(schedule, 35);
  }

  async function toggle() {
    if (pending) return;
    if (enabled) {
      enabled = false;
      stopPlayback();
      refresh();
      return;
    }

    pending = true;
    refresh();
    try {
      if (!ctx) {
        ctx = new Audio();
        output = ctx.createGain();
        output.gain.value = 0;
        output.connect(ctx.destination);
      }
      await ctx.resume();
      if (ctx.state === 'running') {
        enabled = true;
        beat = 0;
        startPlayback();
      }
    } catch (error) {
      console.warn('背景音樂無法啟動', error);
    } finally {
      pending = false;
      refresh();
    }
  }

  function makeButton(id) {
    const button = document.createElement('button');
    button.id = id;
    button.type = 'button';
    button.className = 'dg-music';
    button.addEventListener('click', toggle);
    buttons.push(button);
    return button;
  }

  if (hud) hud.append(makeButton('hudMusic'));
  if (menu) menu.after(makeButton('menuMusic'));
  new MutationObserver(refresh).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['lang']
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopPlayback();
    else if (enabled) startPlayback();
  });

  refresh();
})();
