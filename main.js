(function () {
  'use strict';

  var panels = {};
  var ticking = false;
  var entered = false;

  document.querySelectorAll('.panel').forEach(function (p) {
    panels[p.dataset.scene] = p;
  });

  var ranges = {
    'intro':  { start: 0.00, end: 0.14 },
    'one':    { start: 0.12, end: 0.33 },
    'two':    { start: 0.31, end: 0.52 },
    'three':  { start: 0.50, end: 0.71 },
    'four':   { start: 0.69, end: 0.90 },
    'outro':  { start: 0.88, end: 1.00 }
  };

  function update() {
    if (!entered) { ticking = false; return; }
    var vh = window.innerHeight;
    var totalTravel = document.documentElement.scrollHeight - vh;
    var gp = totalTravel > 0 ? Math.max(0, Math.min(1, window.scrollY / totalTravel)) : 0;

    var sceneNames = Object.keys(ranges);
    for (var s = 0; s < sceneNames.length; s++) {
      var name = sceneNames[s];
      var panel = panels[name];
      if (!panel) continue;

      var r = ranges[name];
      var p = Math.max(0, Math.min(1, (gp - r.start) / (r.end - r.start)));
      panel.style.setProperty('--p', p);

      var fi = Math.min(1, p * 15);
      var fo = Math.min(1, (1 - p) * 6);
      var opacity;
      if (name === 'intro') opacity = fo;
      else if (name === 'outro') opacity = fi;
      else opacity = fi * fo;
      var frame = panel.querySelector('.scene-frame');
      if (frame) frame.style.opacity = opacity;

      panel.classList.toggle('active', p > 0.02 && p < 0.98);

      var words = panel.querySelectorAll('.word');
      var count = words.length;
      if (count > 0) {
        var wordStart = 0.50;
        var wordSpan = 0.22;
        var step = count > 1 ? wordSpan / (count - 1) : 0;
        for (var i = 0; i < count; i++) {
          words[i].classList.toggle('visible', p >= wordStart + i * step);
        }
      }
    }
    ticking = false;
  }

  function onScroll() {
    if (!ticking) {
      requestAnimationFrame(update);
      ticking = true;
    }
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', update);

  var canvas = document.getElementById('trail');
  var ctx = canvas.getContext('2d');
  var dots = [];

  function sizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  sizeCanvas();
  window.addEventListener('resize', sizeCanvas);

  document.addEventListener('mousemove', function (e) {
    if (!entered) return;
    dots.push({
      x: e.clientX, y: e.clientY,
      vx: (Math.random() - 0.5) * 0.6,
      vy: (Math.random() - 0.5) * 0.6,
      r: Math.random() * 2.5 + 1.5,
      life: 1
    });
    if (dots.length > 60) dots.shift();
  });

  function drawTrail() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (var i = dots.length - 1; i >= 0; i--) {
      var d = dots[i];
      d.life -= 0.018;
      d.x += d.vx;
      d.y += d.vy;
      if (d.life <= 0) { dots.splice(i, 1); continue; }
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r * d.life, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(224,217,208,' + (d.life * 0.5) + ')';
      ctx.fill();
    }
    requestAnimationFrame(drawTrail);
  }
  drawTrail();

  var audioCtx = null;
  var masterGain = null;
  var musicPlaying = false;

  var scale = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];

  function midiToFreq(n) { return 440 * Math.pow(2, (n - 69) / 12); }

  function playNote(freq, startTime, dur, vel) {
    var osc = audioCtx.createOscillator();
    var gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;

    var attack = 0.08;
    var release = dur * 0.7;
    gain.gain.setValueAtTime(0, startTime);
    gain.gain.linearRampToValueAtTime(vel, startTime + attack);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + dur);

    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(startTime);
    osc.stop(startTime + dur + 0.1);
  }

  function schedulePhrase() {
    if (!musicPlaying) return;
    var now = audioCtx.currentTime;
    var noteCount = 3 + Math.floor(Math.random() * 4);
    var t = now + 0.1;

    for (var i = 0; i < noteCount; i++) {
      var idx = Math.floor(Math.random() * scale.length);
      var base = 48 + scale[idx];
      var freq = midiToFreq(base);
      var dur = 1.5 + Math.random() * 3;
      var vel = 0.03 + Math.random() * 0.04;
      playNote(freq, t, dur, vel);

      if (Math.random() > 0.5) {
        playNote(freq * 2, t + 0.02, dur * 0.8, vel * 0.3);
      }

      t += 0.8 + Math.random() * 1.5;
    }

    var nextPhrase = (t - now) + 1 + Math.random() * 3;
    setTimeout(schedulePhrase, nextPhrase * 1000);
  }

  function startMusic() {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    masterGain = audioCtx.createGain();
    masterGain.gain.value = 0.4;
    masterGain.connect(audioCtx.destination);
    musicPlaying = true;
    schedulePhrase();
  }

  var volSlider = document.getElementById('vol');
  var volControl = document.getElementById('volume-control');

  volSlider.addEventListener('input', function () {
    if (masterGain) {
      masterGain.gain.value = this.value / 100;
    }
  });

  function loadImages() {
    var imgs = document.querySelectorAll('img[data-src]');
    var promises = [];
    imgs.forEach(function (img) {
      promises.push(new Promise(function (resolve) {
        img.onload = resolve;
        img.onerror = resolve;
        img.src = img.getAttribute('data-src');
        img.removeAttribute('data-src');
      }));
    });
    return Promise.all(promises);
  }

  var entryEl = document.getElementById('entry');
  var statusEl = document.getElementById('entry-status');
  var walkBtn = document.getElementById('walk-in');

  walkBtn.addEventListener('click', function () {
    walkBtn.disabled = true;
    statusEl.textContent = 'loading...';

    loadImages().then(function () {
      startMusic();
      entryEl.classList.add('hidden');
      document.body.classList.remove('locked');
      volControl.classList.add('show');
      entered = true;
      update();

      setTimeout(function () { entryEl.style.display = 'none'; }, 1300);
    });
  });
})();


div.addEventListener('mouseout', function() {
    div.style.cursor = 'default';
});
