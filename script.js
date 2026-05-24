/* =====================================================
   MUSIC UNIVERSE — Premium Cinematic Engine v2
   Space intro + Aesthetic world backgrounds
   ===================================================== */

'use strict';

// ──────────────────────────────────────────────────────
// 1. GLOBAL STATE
// ──────────────────────────────────────────────────────
const State = {
  currentWorld: 'chill',
  isPlaying: false,
  isMuted: false,
  isFullscreen: false,
  isBatterySave: false,
  volume: 0.7,
  currentTrackIndex: 0,
  playlist: [],
  audioReady: false,
  beatDetected: false,
  holdTimer: null,
  holdPos: null,
  constellationPoints: [],
  rafId: null,
};

const AudioState = {
  ctx: null,
  analyser: null,
  source: null,
  gainNode: null,
  dataArray: null,
  bufferLength: 0,
  bassValue: 0,
  midValue: 0,
  trebleValue: 0,
  beatThreshold: 180,
  lastBeat: 0,
};

// ──────────────────────────────────────────────────────
// 2. DOM REFERENCES
// ──────────────────────────────────────────────────────
const $ = id => document.getElementById(id);
const DOM = {
  introScreen:    $('intro-screen'),
  starCanvas:     $('star-canvas'),
  introContent:   $('intro-content'),
  introLoader:    $('intro-loader'),
  loaderPercent:  document.querySelector('.loader-percent'),
  enterBtn:       $('enter-btn'),
  app:            $('app'),
  bgCanvas:       $('bg-canvas'),
  vizCanvas:      $('visualizer-canvas'),
  particleCanvas: $('particle-canvas'),
  rainCanvas:     $('rain-canvas'),
  constCanvas:    $('constellation-canvas'),
  orb1: $('orb1'), orb2: $('orb2'), orb3: $('orb3'),
  clock:          $('clock-display'),
  btnBattery:     $('btn-battery'),
  btnMute:        $('btn-mute'),
  iconSound:      document.querySelector('.icon-sound'),
  iconMute:       document.querySelector('.icon-mute'),
  btnFullscreen:  $('btn-fullscreen'),
  worldTitle:     $('world-title-display'),
  worldIcon:      $('world-icon'),
  worldName:      $('world-name'),
  cards:          document.querySelectorAll('.world-card'),
  cardsScroll:    $('world-cards'),
  btnScrollLeft:  $('btn-scroll-left'),
  btnScrollRight: $('btn-scroll-right'),
  effectsLayer:   $('effects-layer'),
  playerPanel:    $('player-panel'),
  trackArtRing:   $('track-art-ring'),
  trackEmoji:     $('track-emoji'),
  trackTitle:     $('track-title'),
  trackArtist:    $('track-artist'),
  seekBgWrap:     $('seek-bar-wrap'),
  seekProgress:   $('seek-bar-progress'),
  seekThumb:      $('seek-bar-thumb'),
  timeCurrent:    $('time-current'),
  timeTotal:      $('time-total'),
  btnPrev:        $('btn-prev'),
  btnPlay:        $('btn-play'),
  btnNext:        $('btn-next'),
  iconPlay:       document.querySelector('.icon-play'),
  iconPause:      document.querySelector('.icon-pause'),
  volSlider:      $('volume-slider'),
  uploadLabel:    $('upload-label'),
  uploadInput:    $('upload-input'),
  btnPlaylist:    $('btn-playlist'),
  playlistPanel:  $('playlist-panel'),
  playlistList:   $('playlist-list'),
  btnClosePlaylist: $('btn-close-playlist'),
  exitOverlay:    $('exit-overlay'),
  exitCanvas:     $('exit-canvas'),
  exitText:       $('exit-text'),
};

// ──────────────────────────────────────────────────────
// 3. CINEMATIC SPACE INTRO (Planets, Nebulae, Stars)
// ──────────────────────────────────────────────────────
const StarField = (() => {
  let ctx, W, H, raf;
  let t = 0;

  // Multi-layer stars
  const starLayers = [[], [], []];
  const STAR_COUNTS = [300, 120, 45];

  // Shooting stars
  const shooters = [];

  // Nebula blobs
  const nebulae = [];

  // Planet data (built on first resize)
  let planets = null;

  function init() {
    ctx = DOM.starCanvas.getContext('2d');
    resize();
    window.addEventListener('resize', () => { resize(); buildPlanets(); });
    loop();
  }

  function resize() {
    W = DOM.starCanvas.width  = DOM.starCanvas.offsetWidth;
    H = DOM.starCanvas.height = DOM.starCanvas.offsetHeight;
    buildStars();
    buildNebulae();
    buildPlanets();
  }

  function buildStars() {
    const COLORS = ['#ffffff','#cce8ff','#ffe8cc','#e8d8ff','#d8ffe8'];
    for (let layer = 0; layer < 3; layer++) {
      starLayers[layer] = [];
      for (let i = 0; i < STAR_COUNTS[layer]; i++) {
        starLayers[layer].push({
          x: Math.random() * W,
          y: Math.random() * H,
          r: (layer + 1) * 0.3 + Math.random() * 0.8,
          alpha: Math.random() * 0.6 + 0.2,
          twinkle: Math.random() * 0.02 + 0.005,
          dir: Math.random() > 0.5 ? 1 : -1,
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
          parallax: (layer + 1) * 0.003,
        });
      }
    }
  }

  function buildNebulae() {
    nebulae.length = 0;
    const configs = [
      { x: W * 0.15, y: H * 0.2,  r: W * 0.32, color: [120, 60, 220],  alpha: 0.07 },
      { x: W * 0.82, y: H * 0.35, r: W * 0.28, color: [40,  140, 255],  alpha: 0.06 },
      { x: W * 0.5,  y: H * 0.75, r: W * 0.38, color: [220, 60,  180],  alpha: 0.055 },
      { x: W * 0.7,  y: H * 0.1,  r: W * 0.22, color: [80,  220, 180],  alpha: 0.05 },
      { x: W * 0.25, y: H * 0.8,  r: W * 0.25, color: [200, 100, 255],  alpha: 0.06 },
    ];
    configs.forEach(c => nebulae.push({ ...c, ox: c.x, oy: c.y }));
  }

  function buildPlanets() {
    // Place planets in fixed positions relative to screen
    const s = Math.min(W, H);
    planets = [
      // Earth — left side, large
      {
        type: 'earth',
        cx: W * 0.14, cy: H * 0.62,
        r:  s * 0.13,
        tilt: 0.4,
        rotSpeed: 0.0004,
        rot: 0,
        floatAmp: 6, floatSpeed: 0.0008, floatPhase: 0,
      },
      // Saturn — top-right, large
      {
        type: 'saturn',
        cx: W * 0.82, cy: H * 0.22,
        r: s * 0.11,
        tilt: 0.42,
        rotSpeed: 0.0006,
        rot: 0,
        floatAmp: 8, floatSpeed: 0.0006, floatPhase: 1.2,
      },
      // Moon — upper left
      {
        type: 'moon',
        cx: W * 0.3, cy: H * 0.18,
        r: s * 0.045,
        rotSpeed: 0.0002,
        rot: 0,
        floatAmp: 4, floatSpeed: 0.0012, floatPhase: 2.5,
      },
      // Mars — bottom right
      {
        type: 'mars',
        cx: W * 0.88, cy: H * 0.7,
        r: s * 0.055,
        rotSpeed: 0.0005,
        rot: 0,
        floatAmp: 5, floatSpeed: 0.001, floatPhase: 0.8,
      },
    ];
  }

  // ── DRAW FUNCTIONS ──

  function drawSpaceBackground() {
    const grd = ctx.createRadialGradient(W * 0.5, H * 0.4, 0, W * 0.5, H * 0.5, Math.max(W, H));
    grd.addColorStop(0,   '#0a0515');
    grd.addColorStop(0.4, '#05091a');
    grd.addColorStop(1,   '#000007');
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, W, H);
  }

  function drawNebulae() {
    ctx.save();
    nebulae.forEach((n, i) => {
      // Slow drift
      n.x = n.ox + Math.sin(t * 0.0003 + i * 1.1) * 18;
      n.y = n.oy + Math.cos(t * 0.0004 + i * 0.9) * 12;

      const grd = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
      const [r, g, b] = n.color;
      grd.addColorStop(0,   `rgba(${r},${g},${b},${n.alpha})`);
      grd.addColorStop(0.4, `rgba(${r},${g},${b},${n.alpha * 0.5})`);
      grd.addColorStop(1,   'transparent');

      ctx.globalCompositeOperation = 'screen';
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
      ctx.fillStyle = grd;
      ctx.fill();
    });
    ctx.globalCompositeOperation = 'source-over';
    ctx.restore();
  }

  function drawStars() {
    starLayers.forEach((layer, li) => {
      layer.forEach(s => {
        s.alpha += s.twinkle * s.dir;
        if (s.alpha >= 1 || s.alpha <= 0.05) s.dir *= -1;

        // Subtle parallax with t
        const px = s.x + Math.sin(t * 0.0001 * (li + 1)) * s.parallax * 40;
        const py = s.y + Math.cos(t * 0.00008 * (li + 1)) * s.parallax * 25;

        ctx.beginPath();
        ctx.arc(px, py, s.r, 0, Math.PI * 2);
        ctx.fillStyle = s.color.replace(')', `,${s.alpha})`).replace('rgb', 'rgba').replace('#', '');

        // Simple hex to rgba
        const hex = s.color;
        const rr = parseInt(hex.slice(1, 3), 16);
        const gg = parseInt(hex.slice(3, 5), 16);
        const bb = parseInt(hex.slice(5, 7), 16);
        ctx.fillStyle = `rgba(${rr},${gg},${bb},${s.alpha})`;
        ctx.fill();

        // Glow for bright stars (layer 2)
        if (li === 2 && s.alpha > 0.7) {
          const glow = ctx.createRadialGradient(px, py, 0, px, py, s.r * 5);
          glow.addColorStop(0, `rgba(${rr},${gg},${bb},${s.alpha * 0.4})`);
          glow.addColorStop(1, 'transparent');
          ctx.beginPath();
          ctx.arc(px, py, s.r * 5, 0, Math.PI * 2);
          ctx.fillStyle = glow;
          ctx.fill();
        }
      });
    });
  }

  function spawnShooter() {
    if (shooters.length < 3 && Math.random() < 0.003) {
      const startX = Math.random() * W * 0.6 + W * 0.1;
      const startY = Math.random() * H * 0.3;
      const angle  = Math.PI / 6 + Math.random() * 0.3;
      shooters.push({
        x: startX, y: startY,
        vx: Math.cos(angle) * 12, vy: Math.sin(angle) * 12,
        len: Math.random() * 120 + 60,
        alpha: 0,
        life: 0, maxLife: 60,
        trail: [],
      });
    }
  }

  function drawShooters() {
    for (let i = shooters.length - 1; i >= 0; i--) {
      const s = shooters[i];
      s.trail.push({ x: s.x, y: s.y });
      if (s.trail.length > 18) s.trail.shift();

      s.x += s.vx; s.y += s.vy;
      s.life++;
      s.alpha = s.life < 15 ? s.life / 15 : Math.max(0, 1 - (s.life - 15) / 45);

      if (s.trail.length > 1) {
        const grd = ctx.createLinearGradient(
          s.trail[0].x, s.trail[0].y, s.x, s.y
        );
        grd.addColorStop(0, `rgba(255,255,255,0)`);
        grd.addColorStop(0.7, `rgba(200,230,255,${s.alpha * 0.5})`);
        grd.addColorStop(1, `rgba(255,255,255,${s.alpha})`);

        ctx.beginPath();
        ctx.moveTo(s.trail[0].x, s.trail[0].y);
        s.trail.forEach(p => ctx.lineTo(p.x, p.y));
        ctx.lineTo(s.x, s.y);
        ctx.strokeStyle = grd;
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Head glow
        ctx.beginPath();
        ctx.arc(s.x, s.y, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,${s.alpha})`;
        ctx.fill();
      }

      if (s.life >= s.maxLife || s.x > W || s.y > H) {
        shooters.splice(i, 1);
      }
    }
  }

  // ── PLANET RENDERERS ──

  function drawEarth(p) {
    const { cx, cy, r } = p;
    ctx.save();
    ctx.translate(cx, cy + Math.sin(t * p.floatSpeed + p.floatPhase) * p.floatAmp);

    // Deep aesthetic glow
    const atmo = ctx.createRadialGradient(0, 0, r * 0.8, 0, 0, r * 1.5);
    atmo.addColorStop(0, 'rgba(0, 180, 255, 0)');
    atmo.addColorStop(0.5, 'rgba(0, 180, 255, 0.15)');
    atmo.addColorStop(1, 'transparent');
    ctx.beginPath(); ctx.arc(0, 0, r * 1.5, 0, Math.PI * 2);
    ctx.fillStyle = atmo; ctx.fill();

    // Planet body
    const body = ctx.createRadialGradient(-r * 0.4, -r * 0.4, r * 0.1, 0, 0, r);
    body.addColorStop(0, '#5ce1e6');
    body.addColorStop(0.4, '#0097b2');
    body.addColorStop(0.8, '#005470');
    body.addColorStop(1, '#001b2e');
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = body; ctx.fill();

    // Inner rim glow
    const rim = ctx.createRadialGradient(0, 0, r * 0.8, 0, 0, r);
    rim.addColorStop(0, 'transparent');
    rim.addColorStop(1, 'rgba(92, 225, 230, 0.4)');
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = rim; ctx.fill();

    ctx.restore();
  }

  function drawSaturn(p) {
    const { cx, cy, r, tilt } = p;
    ctx.save();
    ctx.translate(cx, cy + Math.sin(t * p.floatSpeed + p.floatPhase) * p.floatAmp);

    const ringRX = r * 2.8, ringRY = r * 0.6 * Math.cos(tilt);

    // Back rings
    ctx.save();
    ctx.globalAlpha = 0.8;
    drawAestheticRings(r, ringRX, ringRY, 'back');
    ctx.restore();

    // Planet body
    const body = ctx.createRadialGradient(-r*0.3, -r*0.3, r*0.1, 0, 0, r);
    body.addColorStop(0, '#ffe58f');
    body.addColorStop(0.4, '#d4a33a');
    body.addColorStop(0.8, '#704f14');
    body.addColorStop(1, '#2b1d03');
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = body; ctx.fill();

    // Front rings
    ctx.save();
    ctx.globalAlpha = 0.9;
    drawAestheticRings(r, ringRX, ringRY, 'front');
    ctx.restore();

    ctx.restore();
  }

  function drawAestheticRings(r, rx, ry, half) {
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 20; i++) {
      const prog = i / 20;
      const rr = r * 1.2 + prog * r * 1.5;
      const alpha = Math.sin(prog * Math.PI) * 0.6; 
      ctx.beginPath();
      if (half === 'back') {
        ctx.ellipse(0, 0, rr, ry * (rr / rx), 0, Math.PI, Math.PI * 2);
      } else {
        ctx.ellipse(0, 0, rr, ry * (rr / rx), 0, 0, Math.PI);
      }
      ctx.strokeStyle = `rgba(255, 220, 150, ${alpha})`;
      ctx.stroke();
    }
  }

  function drawMoon(p) {
    const { cx, cy, r } = p;
    ctx.save();
    ctx.translate(cx, cy + Math.sin(t * p.floatSpeed + p.floatPhase) * p.floatAmp);

    // Glow
    const glow = ctx.createRadialGradient(0, 0, r * 0.8, 0, 0, r * 1.6);
    glow.addColorStop(0, 'rgba(255,255,255,0)');
    glow.addColorStop(0.4, 'rgba(255,255,255,0.1)');
    glow.addColorStop(1, 'transparent');
    ctx.beginPath(); ctx.arc(0, 0, r * 1.6, 0, Math.PI * 2);
    ctx.fillStyle = glow; ctx.fill();

    // Body
    const body = ctx.createRadialGradient(-r*0.2, -r*0.2, r*0.05, 0, 0, r);
    body.addColorStop(0, '#ffffff');
    body.addColorStop(0.5, '#b0b0b0');
    body.addColorStop(1, '#2a2a2a');
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = body; ctx.fill();

    ctx.restore();
  }

  function drawMars(p) {
    const { cx, cy, r } = p;
    ctx.save();
    ctx.translate(cx, cy + Math.sin(t * p.floatSpeed + p.floatPhase) * p.floatAmp);

    // Glow
    const glow = ctx.createRadialGradient(0, 0, r * 0.8, 0, 0, r * 1.5);
    glow.addColorStop(0, 'rgba(255, 60, 60, 0)');
    glow.addColorStop(0.5, 'rgba(255, 60, 60, 0.15)');
    glow.addColorStop(1, 'transparent');
    ctx.beginPath(); ctx.arc(0, 0, r * 1.5, 0, Math.PI * 2);
    ctx.fillStyle = glow; ctx.fill();

    // Body
    const body = ctx.createRadialGradient(-r*0.3, -r*0.3, r*0.1, 0, 0, r);
    body.addColorStop(0, '#ff7b54');
    body.addColorStop(0.4, '#c93012');
    body.addColorStop(0.8, '#590a00');
    body.addColorStop(1, '#1a0200');
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = body; ctx.fill();

    ctx.restore();
  }

  function drawCosmicDust() {
    // Milky way band
    const angle = -0.15;
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.rotate(angle);
    const bandW = W * 1.5, bandH = H * 0.38;
    const band = ctx.createLinearGradient(0, -bandH / 2, 0, bandH / 2);
    band.addColorStop(0, 'transparent');
    band.addColorStop(0.3, 'rgba(180,160,255,0.025)');
    band.addColorStop(0.5, 'rgba(200,180,255,0.04)');
    band.addColorStop(0.7, 'rgba(180,160,255,0.025)');
    band.addColorStop(1, 'transparent');
    ctx.fillStyle = band;
    ctx.fillRect(-bandW / 2, -bandH / 2, bandW, bandH);
    ctx.restore();
  }

  function loop() {
    t++;
    ctx.clearRect(0, 0, W, H);

    drawSpaceBackground();
    drawNebulae();
    drawCosmicDust();
    drawStars();

    // Update planet rotations
    if (planets) {
      planets.forEach(p => { p.rot += p.rotSpeed; });

      // Draw in order: Earth (back), Saturn (with rings overlapping), Moon, Mars
      drawEarth(planets[0]);
      drawSaturn(planets[1]);
      drawMoon(planets[2]);
      drawMars(planets[3]);
    }

    spawnShooter();
    drawShooters();

    raf = requestAnimationFrame(loop);
  }

  function stop() { cancelAnimationFrame(raf); }

  return { init, stop };
})();

// ──────────────────────────────────────────────────────
// 4. INTRO SEQUENCE
// ──────────────────────────────────────────────────────
function runIntro() {
  StarField.init();

  let pct = 0;
  const iv = setInterval(() => {
    pct += Math.random() * 18 + 6;
    if (pct >= 100) { pct = 100; clearInterval(iv); }
    DOM.loaderPercent.textContent = Math.floor(pct) + '%';
    if (pct === 100) {
      setTimeout(showIntroContent, 350);
    }
  }, 220);
}

function showIntroContent() {
  DOM.introLoader.style.opacity = '0';
  setTimeout(() => {
    DOM.introLoader.style.display = 'none';
    DOM.introContent.classList.add('visible');
  }, 400);
}

DOM.enterBtn.addEventListener('click', enterUniverse);
DOM.enterBtn.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') enterUniverse(); });

function enterUniverse() {
  spawnIntroParticles();
  setTimeout(() => {
    StarField.stop();
    DOM.introScreen.classList.add('exit');
    DOM.app.classList.remove('hidden');
    DOM.app.classList.add('fade-in');
    setTimeout(() => {
      DOM.introScreen.style.display = 'none';
      DOM.worldTitle.classList.add('visible');
      initApp();
    }, 1200);
  }, 400);
}

function spawnIntroParticles() {
  const container = $('intro-particles-container');
  const cx = window.innerWidth / 2, cy = window.innerHeight / 2;
  for (let i = 0; i < 90; i++) {
    const el = document.createElement('div');
    const angle = Math.random() * Math.PI * 2;
    const dist = Math.random() * 380 + 60;
    const tx = Math.cos(angle) * dist + 'px';
    const ty = Math.sin(angle) * dist + 'px';
    const size = Math.random() * 5 + 1.5;
    const hue = Math.random() * 80 + 180;
    Object.assign(el.style, {
      position: 'absolute',
      left: cx + 'px', top: cy + 'px',
      width: size + 'px', height: size + 'px',
      borderRadius: '50%',
      background: `hsl(${hue},90%,78%)`,
      boxShadow: `0 0 ${size * 3}px hsl(${hue},90%,65%)`,
      animation: `galaxy-out 1.2s ${Math.random() * 0.35}s ease-out forwards`,
      '--tx': `translate(${tx},${ty})`,
    });
    container.appendChild(el);
    setTimeout(() => el.remove(), 1800);
  }
}

// ──────────────────────────────────────────────────────
// 5. CLOCK
// ──────────────────────────────────────────────────────
function updateClock() {
  const now = new Date();
  const h = String(now.getHours()).padStart(2, '0');
  const m = String(now.getMinutes()).padStart(2, '0');
  DOM.clock.textContent = `${h}:${m}`;
}
setInterval(updateClock, 5000);
updateClock();

// ──────────────────────────────────────────────────────
// 6. WEB AUDIO ENGINE
// ──────────────────────────────────────────────────────
function initAudio() {
  if (AudioState.ctx) return;
  try {
    AudioState.ctx = new (window.AudioContext || window.webkitAudioContext)();
    AudioState.analyser = AudioState.ctx.createAnalyser();
    AudioState.analyser.fftSize = 512;
    AudioState.analyser.smoothingTimeConstant = 0.82;
    AudioState.bufferLength = AudioState.analyser.frequencyBinCount;
    AudioState.dataArray = new Uint8Array(AudioState.bufferLength);
    AudioState.gainNode = AudioState.ctx.createGain();
    AudioState.gainNode.gain.value = State.volume;
    AudioState.gainNode.connect(AudioState.analyser);
    AudioState.analyser.connect(AudioState.ctx.destination);
    State.audioReady = true;
  } catch (e) {
    console.warn('Web Audio not supported:', e);
  }
}

const AudioPlayer = (() => {
  let audio = null;

  function getOrCreate() {
    if (!audio) {
      audio = new Audio();
      audio.crossOrigin = 'anonymous';
      audio.volume = State.volume;
    }
    return audio;
  }

  function connectToAnalyser(audioEl) {
    if (!State.audioReady) return;
    if (AudioState.source) {
      try { AudioState.source.disconnect(); } catch(e) {}
    }
    AudioState.source = AudioState.ctx.createMediaElementSource(audioEl);
    AudioState.source.connect(AudioState.gainNode);
  }

  function loadTrack(index) {
    if (!State.playlist.length) return;
    const track = State.playlist[index];
    const el = getOrCreate();
    el.src = track.url;
    el.load();
    DOM.trackTitle.textContent = track.name;
    DOM.trackArtist.textContent = track.artist || 'Music Universe';
    DOM.trackEmoji.textContent = worldEmoji(State.currentWorld);
    DOM.timeTotal.textContent = '0:00';
    DOM.seekProgress.style.width = '0%';
    DOM.seekThumb.style.left = '0%';
    State.currentTrackIndex = index;
    updatePlaylistUI();

    el.addEventListener('loadedmetadata', () => {
      DOM.timeTotal.textContent = formatTime(el.duration);
    }, { once: true });

    el.onerror = () => {
      showHint(`❌ Music file not found: ${track.name}`);
      console.warn("Missing music file:", track.url);
    };

    el.addEventListener('timeupdate', onTimeUpdate);
    el.addEventListener('ended', () => nextTrack());

    if (State.isPlaying) resumeAudio();
  }

  function connectOnce(audioEl) {
    if (audioEl._connected) return;
    connectToAnalyser(audioEl);
    audioEl._connected = true;
  }

  function play() {
    const el = getOrCreate();
    if (!State.audioReady) initAudio();
    if (State.audioReady && AudioState.ctx.state === 'suspended') AudioState.ctx.resume();
    connectOnce(el);
    if (!State.playlist.length) return;
    if (!el.src && State.playlist.length) { el.src = State.playlist[0].url; el.load(); }
    el.volume = State.volume;
    el.muted = State.isMuted;
    el.play().catch(() => {});
    State.isPlaying = true;
    DOM.iconPlay.classList.add('hidden');
    DOM.iconPause.classList.remove('hidden');
    DOM.btnPlay.classList.add('playing');
    DOM.trackArtRing.classList.add('playing');
    DancingGIF.play();
  }

  function pause() {
    const el = getOrCreate();
    el.pause();
    State.isPlaying = false;
    DOM.iconPlay.classList.remove('hidden');
    DOM.iconPause.classList.add('hidden');
    DOM.btnPlay.classList.remove('playing');
    DOM.trackArtRing.classList.remove('playing');
    DancingGIF.pause();
  }

  function toggle() { State.isPlaying ? pause() : play(); }

  function setVolume(v) {
    State.volume = v;
    const el = getOrCreate();
    el.volume = v;
    if (AudioState.gainNode) AudioState.gainNode.gain.value = v;
  }

  function seek(ratio) {
    const el = getOrCreate();
    if (el.duration) el.currentTime = ratio * el.duration;
  }

  function resumeAudio() { play(); }

  return { play, pause, toggle, setVolume, loadTrack, seek, getAudio: getOrCreate };
})();

// ──────────────────────────────────────────────────────
// BONUS: DANCING GIF FEATURE
// ──────────────────────────────────────────────────────
const DancingGIF = (() => {
  const GIFS = ['assets/gif/shinchan1.gif', 'assets/gif/shinchan2.gif'];
  
  function preload() {
    GIFS.forEach(src => {
      const img = new Image();
      img.onerror = () => console.warn("GIF missing:", src);
      img.src = src;
    });
  }

  function play() {
    const container = document.getElementById('dancer-container');
    const mainGif = document.getElementById('dancer-gif');
    
    if (container.classList.contains('visible')) return; // Keep current until stop

    // Strictly 50/50 probability
    const selected = Math.random() < 0.5 ? GIFS[0] : GIFS[1];
    mainGif.src = selected;
    mainGif.onerror = () => showHint(`❌ GIF missing: ${selected}`);

    if (!mainGif._hasClick) {
      mainGif.addEventListener('click', () => {
        mainGif.classList.add('dancer-wave');
        setTimeout(() => mainGif.classList.remove('dancer-wave'), 500);
        if (window.ParticleEngine) {
          const rect = mainGif.getBoundingClientRect();
          ParticleEngine.spawn(rect.left + rect.width/2, rect.top + rect.height/2, 20);
        }
      });
      mainGif._hasClick = true;
    }

    // Restart sparkle animation by re-triggering class if needed, but since we add 'visible' it runs automatically
    container.classList.add('visible');
  }

  function pause() {
    const container = document.getElementById('dancer-container');
    container.classList.remove('visible');
  }

  return { preload, play, pause };
})();

function onTimeUpdate() {
  const el = AudioPlayer.getAudio();
  if (!el.duration) return;
  const pct = (el.currentTime / el.duration) * 100;
  DOM.seekProgress.style.width = pct + '%';
  DOM.seekThumb.style.left = pct + '%';
  DOM.timeCurrent.textContent = formatTime(el.currentTime);
}

function nextTrack() {
  const next = (State.currentTrackIndex + 1) % State.playlist.length;
  AudioPlayer.loadTrack(next);
  if (State.isPlaying) setTimeout(() => AudioPlayer.play(), 50);
}
function prevTrack() {
  const prev = (State.currentTrackIndex - 1 + State.playlist.length) % State.playlist.length;
  AudioPlayer.loadTrack(prev);
  if (State.isPlaying) setTimeout(() => AudioPlayer.play(), 50);
}

function formatTime(s) {
  const m = Math.floor(s / 60);
  const ss = Math.floor(s % 60);
  return `${m}:${String(ss).padStart(2, '0')}`;
}

// ──────────────────────────────────────────────────────
// 7. AUDIO ANALYSIS
// ──────────────────────────────────────────────────────
function analyseAudio() {
  if (!State.audioReady || !AudioState.analyser) return;
  AudioState.analyser.getByteFrequencyData(AudioState.dataArray);
  const buf = AudioState.dataArray;
  const len = AudioState.bufferLength;
  const bassEnd = Math.floor(len * 0.05);
  const midEnd  = Math.floor(len * 0.35);
  let bass = 0, mid = 0, treble = 0;
  for (let i = 0; i < bassEnd; i++) bass += buf[i];
  for (let i = bassEnd; i < midEnd; i++) mid += buf[i];
  for (let i = midEnd; i < len; i++) treble += buf[i];
  AudioState.bassValue   = bass / bassEnd;
  AudioState.midValue    = mid / (midEnd - bassEnd);
  AudioState.trebleValue = treble / (len - midEnd);

  const now = performance.now();
  if (AudioState.bassValue > AudioState.beatThreshold && now - AudioState.lastBeat > 300) {
    AudioState.lastBeat = now;
    onBeat();
  }
}

function onBeat() {
  State.beatDetected = true;
  setTimeout(() => { State.beatDetected = false; }, 120);
  const burst = document.createElement('div');
  burst.className = 'beat-burst';
  DOM.effectsLayer.appendChild(burst);
  setTimeout(() => burst.remove(), 700);
  DOM.worldTitle.style.transform = 'translateX(-50%) scale(1.06)';
  setTimeout(() => { DOM.worldTitle.style.transform = 'translateX(-50%) scale(1)'; }, 200);
}

// ──────────────────────────────────────────────────────
// 8. VISUALIZER
// ──────────────────────────────────────────────────────
const Visualizer = (() => {
  let ctx, W, H;
  const WORLD_COLORS = {
    chill:  ['#7dd3fc','#38bdf8','#0ea5e9'],
    night:  ['#c084fc','#a855f7','#e879f9'],
    energy: ['#fb923c','#f43f5e','#fbbf24'],
    rain:   ['#67e8f9','#38bdf8','#4ade80'],
    random: ['#f0abfc','#fb7185','#facc15'],
  };

  function init() {
    ctx = DOM.vizCanvas.getContext('2d');
    resize();
    window.addEventListener('resize', resize);
    loop();
  }

  function resize() {
    W = DOM.vizCanvas.width  = DOM.vizCanvas.offsetWidth;
    H = DOM.vizCanvas.height = DOM.vizCanvas.offsetHeight;
  }

  function getColors() {
    return WORLD_COLORS[State.currentWorld] || WORLD_COLORS.chill;
  }

  function loop() {
    requestAnimationFrame(loop);
    if (State.isBatterySave) return;
    ctx.clearRect(0, 0, W, H);
    analyseAudio();

    if (!State.audioReady || !State.isPlaying) { drawIdleViz(); return; }

    const world = State.currentWorld;
    if (world === 'energy') drawBarsViz();
    else if (world === 'night') drawWaveViz();
    else if (world === 'rain') drawDropsViz();
    else drawCircularViz();
  }

  function drawCircularViz() {
    const buf = AudioState.dataArray; if (!buf) return;
    const cx = W / 2, cy = H;
    const radius = Math.min(W, H * 2) * 0.22;
    const bars = 90, step = Math.floor(AudioState.bufferLength / bars);
    const colors = getColors();
    const bass = AudioState.bassValue / 255;
    ctx.save();
    for (let i = 0; i < bars; i++) {
      const val = buf[i * step] / 255;
      const angle = (Math.PI / bars) * i - Math.PI;
      const barLen = val * H * 0.38 + 2;
      const x1 = cx + Math.cos(angle) * radius, y1 = cy + Math.sin(angle) * radius;
      const x2 = cx + Math.cos(angle) * (radius + barLen), y2 = cy + Math.sin(angle) * (radius + barLen);
      const grd = ctx.createLinearGradient(x1, y1, x2, y2);
      grd.addColorStop(0, colors[0] + '99'); grd.addColorStop(1, colors[1] + 'dd');
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
      ctx.lineWidth = 2.5 + bass * 2; ctx.strokeStyle = grd; ctx.lineCap = 'round'; ctx.stroke();
    }
    ctx.restore();
    const orbR = radius * 0.6 + bass * 30;
    const grd = ctx.createRadialGradient(cx, cy, 0, cx, cy, orbR);
    grd.addColorStop(0, colors[0] + '55'); grd.addColorStop(1, 'transparent');
    ctx.beginPath(); ctx.arc(cx, cy, orbR, 0, Math.PI * 2);
    ctx.fillStyle = grd; ctx.fill();
  }

  function drawBarsViz() {
    const buf = AudioState.dataArray; if (!buf) return;
    const bars = 64, step = Math.floor(AudioState.bufferLength / bars);
    const bw = W / bars, colors = getColors();
    for (let i = 0; i < bars; i++) {
      const val = buf[i * step] / 255, bh = val * H * 0.9, x = i * bw;
      const grd = ctx.createLinearGradient(0, H, 0, H - bh);
      grd.addColorStop(0, colors[2] + 'cc'); grd.addColorStop(1, colors[0] + 'ff');
      ctx.fillStyle = grd; ctx.fillRect(x + 1, H - bh, bw - 2, bh);
      ctx.fillStyle = '#fff'; ctx.fillRect(x + 1, H - bh - 2, bw - 2, 2);
    }
  }

  let wavePhase = 0;
  function drawWaveViz() {
    const buf = AudioState.dataArray; if (!buf) return;
    wavePhase += 0.02;
    const colors = getColors(), mid = AudioState.midValue / 255;
    ctx.save();
    for (let layer = 0; layer < 3; layer++) {
      ctx.beginPath();
      for (let x = 0; x <= W; x += 4) {
        const i = Math.floor((x / W) * AudioState.bufferLength * 0.6);
        const val = (buf[i] || 0) / 255;
        const y = H - val * H * 0.7 - Math.sin(x * 0.012 + wavePhase + layer) * 18 * (layer + 1) - mid * 20;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath();
      ctx.fillStyle = colors[layer] + ['22','1a','14'][layer]; ctx.fill();
    }
    ctx.restore();
  }

  const drops = [];
  function drawDropsViz() {
    const buf = AudioState.dataArray; if (!buf) return;
    const bass = AudioState.bassValue / 255, colors = getColors();
    if (Math.random() < 0.25 + bass * 0.5) {
      drops.push({ x:Math.random()*W,y:0,speed:Math.random()*3+2+bass*4,length:Math.random()*14+6,alpha:Math.random()*0.5+0.3,c:colors[Math.floor(Math.random()*colors.length)] });
    }
    ctx.save();
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i]; d.y += d.speed;
      if (d.y > H + d.length) { drops.splice(i, 1); continue; }
      ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(d.x, d.y - d.length);
      ctx.strokeStyle = d.c + Math.floor(d.alpha * 255).toString(16).padStart(2,'0');
      ctx.lineWidth = 1.5; ctx.lineCap = 'round'; ctx.stroke();
    }
    ctx.restore();
  }

  let idlePhase = 0;
  function drawIdleViz() {
    idlePhase += 0.015;
    const cx = W / 2, cy = H, colors = getColors();
    const radius = Math.min(W, H * 2) * 0.2, bars = 60;
    ctx.save();
    for (let i = 0; i < bars; i++) {
      const angle = (Math.PI / bars) * i - Math.PI;
      const val = 0.08 + Math.sin(idlePhase + i * 0.18) * 0.06 + 0.04;
      const barLen = val * H * 0.38;
      const x1 = cx + Math.cos(angle) * radius, y1 = cy + Math.sin(angle) * radius;
      const x2 = cx + Math.cos(angle) * (radius + barLen), y2 = cy + Math.sin(angle) * (radius + barLen);
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
      ctx.lineWidth = 2; ctx.strokeStyle = colors[0] + '55'; ctx.lineCap = 'round'; ctx.stroke();
    }
    ctx.restore();
  }

  return { init, resize };
})();

// ──────────────────────────────────────────────────────
// 9. BACKGROUND CANVAS ENGINE (Premium World Scenes)
// ──────────────────────────────────────────────────────
const Background = (() => {
  let ctx, W, H;
  let t = 0;
  let currentWorld = 'chill';
  let transitionAlpha = 1;
  let transitionWorld = null;

  // City data (built once, reused)
  let city = null;
  // Nebula data
  let nebulae = [];
  // Lightning data
  let lightnings = [];
  // Energy grid
  let gridLines = [];
  // Rain bokeh
  let bokeh = [];
  // Window flicker timer
  let flickerMap = {};

  function init() {
    ctx = DOM.bgCanvas.getContext('2d');
    resize();
    buildAll();
    window.addEventListener('resize', () => { resize(); buildAll(); });
    loop();
  }

  function resize() {
    W = DOM.bgCanvas.width  = DOM.bgCanvas.offsetWidth;
    H = DOM.bgCanvas.height = DOM.bgCanvas.offsetHeight;
  }

  function buildAll() {
    buildCity();
    buildNebulae();
    buildEnergyGrid();
    buildBokeh();
  }

  // ── CITY BUILDER ──
  function buildCity() {
    city = { layers: [] };

    const layerConfigs = [
      { count: 28, maxH: 0.55, minH: 0.18, maxW: 55, minW: 28, alpha: 0.55, color: [8,4,20],     neonChance: 0.15 },
      { count: 22, maxH: 0.70, minH: 0.22, maxW: 70, minW: 35, alpha: 0.70, color: [6,2,16],     neonChance: 0.28 },
      { count: 16, maxH: 0.78, minH: 0.28, maxW: 90, minW: 48, alpha: 0.88, color: [4,1,12],     neonChance: 0.40 },
      { count: 10, maxH: 0.65, minH: 0.20, maxW: 120,minW: 60, alpha: 0.95, color: [2,0, 8],     neonChance: 0.55 },
    ];

    const NEON_COLORS = [
      [255, 0,   200], [0,   200, 255], [255, 80,  0  ],
      [150, 0,   255], [0,   255, 150], [255, 220, 0  ],
    ];
    const WINDOW_COLORS = [
      [255, 240, 160], [180, 210, 255], [255, 200, 120], [200, 255, 200]
    ];

    layerConfigs.forEach((cfg, li) => {
      const buildings = [];
      const oc = document.createElement('canvas');
      oc.width = W; oc.height = H;
      const octx = oc.getContext('2d');

      let x = -30;
      while (x < W + 60) {
        const bw = cfg.minW + Math.random() * (cfg.maxW - cfg.minW);
        const bh = (cfg.minH + Math.random() * (cfg.maxH - cfg.minH)) * H;
        const by = H - bh;

        // Draw building body to offscreen canvas
        octx.fillStyle = `rgba(${cfg.color[0]},${cfg.color[1]},${cfg.color[2]},${cfg.alpha})`;
        octx.fillRect(x, by, bw, bh);

        // Edge highlight
        const edge = octx.createLinearGradient(x, 0, x + 3, 0);
        edge.addColorStop(0, `rgba(180,120,255,${0.06 * cfg.alpha})`);
        edge.addColorStop(1, 'transparent');
        octx.fillStyle = edge;
        octx.fillRect(x, by, 3, bh);

        // Draw static windows to offscreen canvas
        const wCols = Math.floor(bw / 11);
        const wRows = Math.floor(bh / 14);
        for (let row = 0; row < wRows; row++) {
          for (let col = 0; col < wCols; col++) {
            if (Math.random() > 0.38) {
              const wx = x + col * 11 + 3;
              const wy = by + row * 14 + 5;
              const wc  = WINDOW_COLORS[Math.floor(Math.random() * WINDOW_COLORS.length)];
              const alpha = Math.random() * 0.4 + 0.35;
              octx.fillStyle = `rgba(${wc[0]},${wc[1]},${wc[2]},${alpha})`;
              octx.fillRect(wx, wy, 7, 10);
              // Window inner glow
              const wGrd = octx.createRadialGradient(wx + 3.5, wy + 5, 0, wx + 3.5, wy + 5, 18);
              wGrd.addColorStop(0, `rgba(${wc[0]},${wc[1]},${wc[2]},${alpha * 0.18})`);
              wGrd.addColorStop(1, 'transparent');
              octx.fillStyle = wGrd;
              octx.fillRect(wx - 12, wy - 12, 31, 34);
            }
          }
        }

        // Dynamic elements saved for render loop
        let neon = null;
        if (Math.random() < cfg.neonChance && bw > 50) {
          const nc = NEON_COLORS[Math.floor(Math.random() * NEON_COLORS.length)];
          neon = {
            x: x + bw * 0.15,
            y: by + 10 + Math.random() * (bh * 0.35),
            w: bw * 0.7,
            h: 4 + Math.random() * 6,
            color: nc,
            pulse: Math.random() * Math.PI * 2,
            pulseSpeed: Math.random() * 0.04 + 0.01,
            type: Math.random() > 0.5 ? 'h' : 'v',
          };
        }

        const rooftop = {
          antennae: Math.random() > 0.5 ? {
            x: x + bw * (0.3 + Math.random() * 0.4),
            h: 8 + Math.random() * 20,
          } : null,
        };

        buildings.push({ x, w: bw, h: bh, y: by, neon, rooftop });
        x += bw + Math.random() * 4 - 2;
      }
      city.layers.push({ canvas: oc, buildings });
    });

    // Street level
    city.street = {
      y: H * 0.92,
      cars: [],
    };
    for (let i = 0; i < 8; i++) {
      city.street.cars.push({
        x: Math.random() * W,
        speed: (Math.random() > 0.5 ? 1 : -1) * (0.8 + Math.random() * 1.8),
        lane: Math.random() > 0.5 ? 0 : 1,
        color: [
          [255, 220, 80], [255, 80, 80], [200, 200, 255], [255, 160, 0]
        ][Math.floor(Math.random() * 4)],
        trail: [],
      });
    }
  }

  function buildNebulae() {
    nebulae = [
      { x:W*0.12, y:H*0.25, r:W*0.35, color:[90,50,180],  alpha:0.08, dx:0.12, dy:0.06 },
      { x:W*0.78, y:H*0.40, r:W*0.30, color:[40,130,255],  alpha:0.07, dx:-0.1, dy:0.08 },
      { x:W*0.50, y:H*0.15, r:W*0.28, color:[180,40,160],  alpha:0.065,dx:0.08, dy:0.12 },
      { x:W*0.30, y:H*0.70, r:W*0.32, color:[60,180,200],  alpha:0.06, dx:0.14, dy:-0.07 },
      { x:W*0.85, y:H*0.75, r:W*0.26, color:[220,100,50],  alpha:0.055,dx:-0.09,dy:0.1  },
    ];
  }

  function buildEnergyGrid() {
    gridLines = [];
    for (let x = 0; x < W; x += 60) gridLines.push({ type:'v', pos:x });
    for (let y = 0; y < H; y += 60) gridLines.push({ type:'h', pos:y });
  }

  function buildBokeh() {
    bokeh = [];
    for (let i = 0; i < 60; i++) {
      const hue = [200, 60, 120, 30, 280][Math.floor(Math.random() * 5)];
      bokeh.push({
        x: Math.random() * W,
        y: Math.random() * H,
        r: 8 + Math.random() * 35,
        alpha: Math.random() * 0.18 + 0.04,
        hue,
        sat: 60 + Math.random() * 30,
        vx: (Math.random() - 0.5) * 0.2,
        vy: Math.random() * 0.15 + 0.05,
      });
    }
  }

  function setWorld(world) {
    if (world === currentWorld) return;
    transitionWorld = world;
    transitionAlpha = 0;
    city && (city._cskyBuilt = false);
  }

  // ── MAIN LOOP ──
  function loop() {
    requestAnimationFrame(loop);
    if (State.isBatterySave) { ctx.clearRect(0, 0, W, H); return; }
    t++;

    // Transition
    if (transitionWorld) {
      transitionAlpha += 0.025;
      if (transitionAlpha >= 1) {
        currentWorld = transitionWorld;
        transitionWorld = null;
        transitionAlpha = 1;
        State.currentWorld = currentWorld;
      }
    }

    ctx.clearRect(0, 0, W, H);
    const world = transitionWorld || currentWorld;
    const bass = (AudioState.bassValue || 0) / 255;

    switch (world) {
      case 'chill':  drawChillBg(bass); break;
      case 'night':  drawNightBg(bass); break;
      case 'energy': drawEnergyBg(bass); break;
      case 'rain':   drawRainBg(bass); break;
      case 'random': drawRandomBg(bass); break;
      default:       drawChillBg(bass);
    }
  }

  // ══════════════════════════════════════════════════
  // CHILL: Deep-space nebula (beautiful space aesthetic)
  // ══════════════════════════════════════════════════
  let chillStars = null;
  let shootingStars = [];

  function drawChillBg(bass) {
    // Deep space gradient
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0,   '#04011a');
    bg.addColorStop(0.5, '#080228');
    bg.addColorStop(1,   '#020110');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Nebula clouds (colorful)
    ctx.save();
    nebulae.forEach((n, i) => {
      n.x += n.dx * Math.sin(t * 0.0005 + i) * 0.2;
      n.y += n.dy * Math.cos(t * 0.0004 + i) * 0.15;
      // Clamp drift
      if (n.x < -W * 0.2) n.x = W * 0.1;
      if (n.x > W * 1.2) n.x = W * 0.9;

      const grd = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r * (1 + bass * 0.15));
      const [r, g, bv] = n.color;
      grd.addColorStop(0,   `rgba(${r},${g},${bv},${n.alpha + bass * 0.04})`);
      grd.addColorStop(0.45,`rgba(${r},${g},${bv},${n.alpha * 0.45})`);
      grd.addColorStop(1,   'transparent');

      ctx.globalCompositeOperation = 'screen';
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r * (1 + bass * 0.15), 0, Math.PI * 2);
      ctx.fillStyle = grd;
      ctx.fill();
    });
    ctx.globalCompositeOperation = 'source-over';
    ctx.restore();

    // Milky way band
    ctx.save();
    ctx.translate(W * 0.5, H * 0.5);
    ctx.rotate(-0.18);
    const band = ctx.createLinearGradient(0, -H * 0.22, 0, H * 0.22);
    band.addColorStop(0,   'transparent');
    band.addColorStop(0.3, `rgba(160,140,255,${0.035 + bass * 0.02})`);
    band.addColorStop(0.5, `rgba(200,180,255,${0.055 + bass * 0.03})`);
    band.addColorStop(0.7, `rgba(160,140,255,${0.035 + bass * 0.02})`);
    band.addColorStop(1,   'transparent');
    ctx.fillStyle = band;
    ctx.fillRect(-W * 0.9, -H * 0.22, W * 1.8, H * 0.44);
    ctx.restore();

    // Stars (multi-layer)
    if (!chillStars) {
      chillStars = [];
      const COLORS = ['#ffffff','#cce8ff','#ffe8cc','#e8d8ff','#d0e8ff','#ffeecc'];
      for (let i = 0; i < 380; i++) {
        const layer = i < 220 ? 0 : i < 330 ? 1 : 2;
        chillStars.push({
          x: Math.random() * W, y: Math.random() * H,
          r: (layer + 1) * 0.3 + Math.random() * 0.9,
          alpha: Math.random() * 0.5 + 0.15,
          tw: Math.random() * 0.02 + 0.004,
          dir: Math.random() > 0.5 ? 1 : -1,
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
          layer,
        });
      }
    }
    chillStars.forEach(s => {
      s.alpha += s.tw * s.dir;
      if (s.alpha >= 0.95 || s.alpha <= 0.05) s.dir *= -1;
      const rr = parseInt(s.color.slice(1,3),16),
            gg = parseInt(s.color.slice(3,5),16),
            bb = parseInt(s.color.slice(5,7),16);
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r * (1 + bass * 0.3 * (s.layer === 2 ? 1 : 0)), 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${rr},${gg},${bb},${s.alpha})`;
      ctx.fill();
      if (s.layer === 2 && s.alpha > 0.65) {
        const g2 = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r * 7);
        g2.addColorStop(0, `rgba(${rr},${gg},${bb},${s.alpha * 0.35})`);
        g2.addColorStop(1, 'transparent');
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r * 7, 0, Math.PI * 2);
        ctx.fillStyle = g2; ctx.fill();
      }
    });

    // Shooting stars
    if (Math.random() < 0.004 && shootingStars.length < 2) {
      shootingStars.push({
        x: Math.random() * W * 0.7, y: Math.random() * H * 0.4,
        vx: 10 + Math.random() * 6, vy: 4 + Math.random() * 4,
        life: 0, maxLife: 55, trail: [],
      });
    }
    for (let i = shootingStars.length - 1; i >= 0; i--) {
      const s = shootingStars[i];
      s.trail.push({ x: s.x, y: s.y });
      if (s.trail.length > 20) s.trail.shift();
      s.x += s.vx; s.y += s.vy; s.life++;
      const a = s.life < 12 ? s.life / 12 : Math.max(0, 1 - (s.life - 12) / 43);
      if (s.trail.length > 1) {
        const grd = ctx.createLinearGradient(s.trail[0].x, s.trail[0].y, s.x, s.y);
        grd.addColorStop(0, 'rgba(200,220,255,0)');
        grd.addColorStop(0.6, `rgba(220,240,255,${a*0.4})`);
        grd.addColorStop(1, `rgba(255,255,255,${a})`);
        ctx.beginPath();
        s.trail.forEach((p, pi) => pi === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
        ctx.lineTo(s.x, s.y);
        ctx.strokeStyle = grd; ctx.lineWidth = 1.8; ctx.stroke();
        ctx.beginPath(); ctx.arc(s.x, s.y, 2.2, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,${a})`; ctx.fill();
      }
      if (s.life >= s.maxLife || s.x > W) shootingStars.splice(i, 1);
    }

    // Aurora ribbons at the bottom (above player)
    drawAurora(bass, ['#7dd3fc','#a78bfa','#34d399']);
  }

  let auroraT = 0;
  function drawAurora(bass, colors) {
    auroraT += 0.008;
    ctx.save();
    ctx.globalAlpha = 0.12 + bass * 0.06;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(0, H);
      for (let x = 0; x <= W; x += 8) {
        const y = H * 0.55
          + Math.sin(x * 0.005 + auroraT + i * 0.8) * 60
          + Math.cos(x * 0.008 + auroraT * 0.6 + i) * 35
          + bass * 30;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath();
      const c = colors[i % colors.length];
      ctx.fillStyle = c + ['28','20','18','14'][i];
      ctx.fill();
    }
    ctx.restore();
  }

  // ══════════════════════════════════════════════════
  // NIGHT: Premium cyberpunk cityscape
  // ══════════════════════════════════════════════════
  let nightT = 0;
  let fogParticles = [];
  let nightLightningTimer = 0;
  let nightLightning = null;

  function drawNightBg(bass) {
    nightT++;

    // Sky gradient — deep purple/indigo
    const sky = ctx.createLinearGradient(0, 0, 0, H * 0.65);
    sky.addColorStop(0,   '#02000f');
    sky.addColorStop(0.3, '#06001e');
    sky.addColorStop(0.7, '#0a0028');
    sky.addColorStop(1,   '#12003a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // Distant stars (sparse, thin)
    if (!city._nightStars) {
      city._nightStars = [];
      for (let i = 0; i < 160; i++) {
        city._nightStars.push({
          x: Math.random() * W, y: Math.random() * H * 0.45,
          r: Math.random() * 0.8 + 0.2,
          alpha: Math.random() * 0.45 + 0.1,
          tw: Math.random() * 0.01 + 0.003,
          dir: Math.random() > 0.5 ? 1 : -1,
        });
      }
    }
    city._nightStars.forEach(s => {
      s.alpha += s.tw * s.dir;
      if (s.alpha >= 0.7 || s.alpha <= 0.05) s.dir *= -1;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(200,180,255,${s.alpha})`; ctx.fill();
    });

    // Smog/glow horizon
    const horizon = ctx.createLinearGradient(0, H * 0.45, 0, H * 0.68);
    horizon.addColorStop(0, 'transparent');
    horizon.addColorStop(0.4, `rgba(130,0,200,${0.06 + bass * 0.04})`);
    horizon.addColorStop(0.7, `rgba(180,0,255,${0.04 + bass * 0.03})`);
    horizon.addColorStop(1,   `rgba(255,0,200,${0.03 + bass * 0.02})`);
    ctx.fillStyle = horizon; ctx.fillRect(0, H * 0.45, W, H * 0.25);

    // Wide neon glow blobs at mid-horizon
    [[W*0.2, H*0.62, '#c084fc'], [W*0.55, H*0.60, '#818cf8'], [W*0.82, H*0.63, '#e879f9']].forEach(([gx, gy, gc]) => {
      const grd = ctx.createRadialGradient(gx, gy, 0, gx, gy, W * 0.22);
      grd.addColorStop(0, gc + `${Math.floor((0.1 + bass*0.05)*255).toString(16).padStart(2,'0')}`);
      grd.addColorStop(1, 'transparent');
      ctx.beginPath(); ctx.arc(gx, gy, W * 0.22, 0, Math.PI * 2);
      ctx.fillStyle = grd; ctx.fill();
    });

    if (!city || !city.layers) return;

    // Draw all city layers back-to-front
    city.layers.forEach((layer, li) => {
      drawCityLayer(layer, li, bass);
    });

    // Street / ground reflection
    drawStreetAndReflection(bass);

    // Moving cars
    drawCars(bass);

    // Volumetric fog streaks
    drawFog(bass);

    // Lightning flash
    nightLightningTimer++;
    if (nightLightningTimer > 400 + Math.random() * 600 && !nightLightning) {
      nightLightningTimer = 0;
      nightLightning = { alpha: 1, dur: 0 };
    }
    if (nightLightning) {
      ctx.fillStyle = `rgba(220,200,255,${nightLightning.alpha * 0.08})`;
      ctx.fillRect(0, 0, W, H);
      nightLightning.alpha -= 0.06;
      if (nightLightning.alpha <= 0) nightLightning = null;
    }
  }

  function drawCityLayer(layerObj, li, bass) {
    const parallax = li * 0.4;
    const beatShift = State.beatDetected ? bass * (li + 1) * 0.5 : 0;
    const dx = beatShift;

    ctx.save();
    // Offset slightly by time and beat
    ctx.translate(dx, 0);

    // Draw pre-rendered layer
    ctx.drawImage(layerObj.canvas, 0, 0);

    // Dynamic neons and antennae
    layerObj.buildings.forEach(b => {
      // Neon sign
      if (b.neon) {
        const n = b.neon;
        n.pulse += n.pulseSpeed;
        const [nr, ng, nb2] = n.color;
        const pa = 0.6 + Math.sin(n.pulse) * 0.35;

        if (n.type === 'h') {
          // Horizontal bar sign
          const grd = ctx.createLinearGradient(n.x, n.y, n.x + n.w, n.y);
          grd.addColorStop(0, 'transparent');
          grd.addColorStop(0.2, `rgba(${nr},${ng},${nb2},${pa})`);
          grd.addColorStop(0.8, `rgba(${nr},${ng},${nb2},${pa})`);
          grd.addColorStop(1, 'transparent');
          ctx.fillStyle = grd;
          ctx.fillRect(n.x, n.y, n.w, n.h);
          // Glow
          const glow = ctx.createLinearGradient(n.x, n.y - 20, n.x, n.y + 20);
          glow.addColorStop(0, 'transparent');
          glow.addColorStop(0.5, `rgba(${nr},${ng},${nb2},${pa * 0.25})`);
          glow.addColorStop(1, 'transparent');
          ctx.fillStyle = glow;
          ctx.fillRect(n.x, n.y - 18, n.w, 40);
        } else {
          // Vertical strip
          ctx.fillStyle = `rgba(${nr},${ng},${nb2},${pa * 0.8})`;
          ctx.fillRect(n.x, n.y, n.h * 0.6, n.w * 0.35);
          const glow2 = ctx.createRadialGradient(n.x + n.h * 0.3, n.y + n.w * 0.18, 0, n.x + n.h * 0.3, n.y + n.w * 0.18, 30);
          glow2.addColorStop(0, `rgba(${nr},${ng},${nb2},${pa * 0.3})`);
          glow2.addColorStop(1, 'transparent');
          ctx.fillStyle = glow2;
          ctx.beginPath(); ctx.arc(n.x + n.h * 0.3, n.y + n.w * 0.18, 30, 0, Math.PI * 2); ctx.fill();
        }
      }

      // Rooftop antennae
      if (b.rooftop.antennae) {
        const ant = b.rooftop.antennae;
        ctx.strokeStyle = `rgba(120,100,160,0.55)`;
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(ant.x, b.y); ctx.lineTo(ant.x, b.y - ant.h); ctx.stroke();
        // Blinking light
        const blink = Math.sin(t * 0.04) > 0.5;
        if (blink) {
          ctx.beginPath(); ctx.arc(ant.x, b.y - ant.h, 2.5, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255,60,60,0.9)`; ctx.fill();
          const glw = ctx.createRadialGradient(ant.x, b.y - ant.h, 0, ant.x, b.y - ant.h, 8);
          glw.addColorStop(0, 'rgba(255,60,60,0.4)'); glw.addColorStop(1, 'transparent');
          ctx.fillStyle = glw; ctx.beginPath(); ctx.arc(ant.x, b.y - ant.h, 8, 0, Math.PI * 2); ctx.fill();
        }
      }
    });

    ctx.restore();
  }

  function drawStreetAndReflection(bass) {
    const sy = H * 0.88;

    // Street ground
    const street = ctx.createLinearGradient(0, sy, 0, H);
    street.addColorStop(0,   '#06002a');
    street.addColorStop(0.4, '#04001f');
    street.addColorStop(1,   '#020012');
    ctx.fillStyle = street;
    ctx.fillRect(0, sy, W, H - sy);

    // Wet road puddle reflection — mirror of building neons
    ctx.save();
    ctx.globalAlpha = 0.22 + bass * 0.08;
    ctx.translate(0, sy * 2);
    ctx.scale(1, -0.18);

    // Reflection smear
    city.layers.forEach(layer => {
      layer.buildings.forEach(b => {
        if (!b.neon) return;
        const n = b.neon;
        const [nr, ng, nb2] = n.color;
        const smear = ctx.createLinearGradient(n.x, n.y, n.x + n.w, n.y);
        smear.addColorStop(0, 'transparent');
        smear.addColorStop(0.3, `rgba(${nr},${ng},${nb2},0.6)`);
        smear.addColorStop(0.7, `rgba(${nr},${ng},${nb2},0.6)`);
        smear.addColorStop(1, 'transparent');
        ctx.fillStyle = smear;
        ctx.fillRect(n.x - 10, n.y, n.w + 20, n.h + 4);
      });
    });
    ctx.restore();

    // Neon glow puddles on street
    [[W*0.2, sy+12, '#c084fc'], [W*0.55, sy+8, '#818cf8'], [W*0.78, sy+14, '#e879f9']].forEach(([px, py, pc]) => {
      const grd = ctx.createRadialGradient(px, py, 0, px, py, 60 + bass * 40);
      grd.addColorStop(0, pc + Math.floor((0.18 + bass*0.12)*255).toString(16).padStart(2,'0'));
      grd.addColorStop(1, 'transparent');
      ctx.fillStyle = grd;
      ctx.beginPath(); ctx.ellipse(px, py, 70 + bass*30, 12 + bass*5, 0, 0, Math.PI * 2);
      ctx.fill();
    });

    // Lane lines
    ctx.strokeStyle = `rgba(255,255,255,0.06)`;
    ctx.setLineDash([30, 22]);
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, sy + 20); ctx.lineTo(W, sy + 20); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, H - 15); ctx.lineTo(W, H - 15); ctx.stroke();
    ctx.setLineDash([]);
  }

  function drawCars(bass) {
    if (!city.street) return;
    city.street.cars.forEach(car => {
      car.x += car.speed * (1 + bass * 0.5);
      if (car.x > W + 60) car.x = -60;
      if (car.x < -60) car.x = W + 60;

      car.trail.push({ x: car.x, y: 0 });
      if (car.trail.length > 22) car.trail.shift();

      const y = H * 0.9 + car.lane * 16;
      const [cr, cg, cb] = car.color;

      // Light trail
      if (car.trail.length > 2) {
        const tx0 = car.trail[0].x, tx1 = car.x;
        const grd = ctx.createLinearGradient(tx0, 0, tx1, 0);
        grd.addColorStop(0, `rgba(${cr},${cg},${cb},0)`);
        grd.addColorStop(1, `rgba(${cr},${cg},${cb},0.65)`);
        ctx.beginPath(); ctx.moveTo(tx0, y); ctx.lineTo(tx1, y);
        ctx.strokeStyle = grd; ctx.lineWidth = 2.5 + bass * 1; ctx.stroke();

        // Reflection
        ctx.beginPath(); ctx.moveTo(tx0, y + 4); ctx.lineTo(tx1, y + 4);
        ctx.strokeStyle = `rgba(${cr},${cg},${cb},${0.12 + bass*0.06})`; ctx.lineWidth = 3; ctx.stroke();
      }

      // Headlights
      const dir = car.speed > 0 ? 1 : -1;
      const hx = car.x + dir * 12;
      ctx.beginPath(); ctx.arc(hx, y, 3, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${cr},${cg},${cb},0.95)`; ctx.fill();
      const hgrd = ctx.createRadialGradient(hx, y, 0, hx, y, 30);
      hgrd.addColorStop(0, `rgba(${cr},${cg},${cb},0.35)`);
      hgrd.addColorStop(1, 'transparent');
      ctx.fillStyle = hgrd;
      ctx.beginPath(); ctx.ellipse(hx + dir*15, y, 25, 8, 0, 0, Math.PI*2); ctx.fill();
    });
  }

  function drawFog(bass) {
    if (fogParticles.length < 12 && Math.random() < 0.06) {
      fogParticles.push({
        x: Math.random() * W, y: H * 0.6 + Math.random() * H * 0.35,
        w: 80 + Math.random() * 160, h: 18 + Math.random() * 28,
        alpha: 0,
        maxAlpha: Math.random() * 0.055 + 0.02,
        vx: (Math.random() - 0.5) * 0.3,
        life: 0, maxLife: 250 + Math.random() * 150,
      });
    }
    for (let i = fogParticles.length - 1; i >= 0; i--) {
      const f = fogParticles[i];
      f.x += f.vx; f.life++;
      f.alpha = f.life < 40 ? f.life / 40 * f.maxAlpha
              : f.life > f.maxLife - 40 ? (1 - (f.life - (f.maxLife - 40)) / 40) * f.maxAlpha
              : f.maxAlpha;
      const fg = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.w * 0.5);
      fg.addColorStop(0, `rgba(140,80,255,${f.alpha})`);
      fg.addColorStop(0.6, `rgba(100,50,200,${f.alpha * 0.5})`);
      fg.addColorStop(1, 'transparent');
      ctx.beginPath(); ctx.ellipse(f.x, f.y, f.w * 0.5, f.h * 0.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = fg; ctx.fill();
      if (f.life >= f.maxLife) fogParticles.splice(i, 1);
    }
  }

  // ══════════════════════════════════════════════════
  // ENERGY: Plasma / Electric storm
  // ══════════════════════════════════════════════════
  let energyT = 0;
  let energyLightnings = [];

  function drawEnergyBg(bass) {
    energyT++;

    // Deep dark base
    const bg = ctx.createRadialGradient(W*0.5, H*0.4, 0, W*0.5, H*0.5, Math.max(W,H)*0.8);
    bg.addColorStop(0,   `hsl(20,60%,${4 + bass*4}%)`);
    bg.addColorStop(0.4, '#0f0300');
    bg.addColorStop(1,   '#050100');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

    // Energy grid
    const gridAlpha = 0.04 + bass * 0.06;
    ctx.save();
    ctx.strokeStyle = `rgba(255,140,50,${gridAlpha})`;
    ctx.lineWidth = 0.5;
    for (let x = 0; x < W; x += 55) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (let y = 0; y < H; y += 55) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }
    ctx.restore();

    // Plasma orbs (reactive to bass)
    const orbData = [
      { cx: W*0.3,  cy: H*0.35, color: [255, 100, 30] },
      { cx: W*0.7,  cy: H*0.4,  color: [255, 60, 150] },
      { cx: W*0.5,  cy: H*0.65, color: [255, 200, 0]  },
    ];
    orbData.forEach((o, i) => {
      const pulse = 0.5 + Math.sin(energyT * 0.04 + i * 2.1) * 0.5;
      const r = (60 + bass * 80 + pulse * 30) * (window.innerWidth > 600 ? 1 : 0.7);
      const [or, og, ob] = o.color;
      const grd = ctx.createRadialGradient(o.cx, o.cy, 0, o.cx, o.cy, r);
      grd.addColorStop(0,   `rgba(${or},${og},${ob},${0.55 + bass*0.3})`);
      grd.addColorStop(0.3, `rgba(${or},${og},${ob},${0.2 + bass*0.1})`);
      grd.addColorStop(0.7, `rgba(${or},${og},${ob},0.06)`);
      grd.addColorStop(1,   'transparent');
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.beginPath(); ctx.arc(o.cx, o.cy, r, 0, Math.PI * 2);
      ctx.fillStyle = grd; ctx.fill();
      ctx.restore();
    });

    // Lightning bolts
    if ((State.beatDetected || bass > 0.55) && energyLightnings.length < 5) {
      energyLightnings.push(makeLightning(
        Math.random() * W, 0,
        W*0.2 + Math.random() * W*0.6, H * 0.5 + Math.random() * H * 0.35,
        [255, 160, 50]
      ));
      if (bass > 0.7) {
        energyLightnings.push(makeLightning(
          Math.random() * W, 0,
          W*0.2 + Math.random() * W*0.6, H * 0.4 + Math.random() * H * 0.4,
          [255, 80, 200]
        ));
      }
    }
    for (let i = energyLightnings.length - 1; i >= 0; i--) {
      const l = energyLightnings[i];
      drawLightning(l);
      l.alpha -= 0.08;
      if (l.alpha <= 0) energyLightnings.splice(i, 1);
    }

    // Scanlines
    ctx.save();
    ctx.globalAlpha = 0.025;
    for (let y = 0; y < H; y += 3) {
      ctx.fillStyle = 'rgba(0,0,0,1)';
      ctx.fillRect(0, y, W, 1);
    }
    ctx.restore();

    // Beat flash
    if (State.beatDetected) {
      const fl = ctx.createRadialGradient(W*0.5, H*0.4, 0, W*0.5, H*0.4, Math.max(W,H)*0.5);
      fl.addColorStop(0, `rgba(255,140,50,${bass*0.12})`);
      fl.addColorStop(1, 'transparent');
      ctx.fillStyle = fl; ctx.fillRect(0, 0, W, H);
    }

    // Energy aurora at bottom
    drawAurora(bass, ['#fb923c','#f43f5e','#fbbf24']);
  }

  function makeLightning(x1, y1, x2, y2, color) {
    const segments = [];
    let cx = x1, cy = y1;
    const steps = 8 + Math.floor(Math.random() * 6);
    for (let i = 0; i <= steps; i++) {
      const prog = i / steps;
      const tx = x1 + (x2 - x1) * prog + (Math.random() - 0.5) * 80;
      const ty = y1 + (y2 - y1) * prog + (Math.random() - 0.5) * 30;
      segments.push({ x: cx, y: cy, tx, ty });
      cx = tx; cy = ty;
    }
    return { segments, color, alpha: 0.9 + Math.random() * 0.1 };
  }

  function drawLightning(l) {
    const [lr, lg, lb] = l.color;
    ctx.save();
    // Outer glow
    ctx.lineWidth = 6;
    ctx.strokeStyle = `rgba(${lr},${lg},${lb},${l.alpha * 0.2})`;
    ctx.beginPath();
    l.segments.forEach((s, i) => { i === 0 ? ctx.moveTo(s.x, s.y) : ctx.lineTo(s.tx, s.ty); });
    ctx.stroke();
    // Core
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = `rgba(255,255,255,${l.alpha * 0.95})`;
    ctx.beginPath();
    l.segments.forEach((s, i) => { i === 0 ? ctx.moveTo(s.x, s.y) : ctx.lineTo(s.tx, s.ty); });
    ctx.stroke();
    ctx.restore();
  }

  // ══════════════════════════════════════════════════
  // RAIN: Aesthetic rainy night (foggy glass, bokeh)
  // ══════════════════════════════════════════════════
  let rainT = 0;
  let rainDrops = [];
  let rainSplashes = [];
  let glassDrops = [];
  let rainLightning = null;
  let rainLightningTimer = 0;

  function drawRainBg(bass) {
    rainT++;

    // Dark teal bg
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#000d12');
    bg.addColorStop(0.6,'#001820');
    bg.addColorStop(1,  '#000d16');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

    // Bokeh city lights in the fog background
    bokeh.forEach(b => {
      b.x += b.vx; b.y += b.vy;
      if (b.y > H + b.r * 2) { b.y = -b.r; b.x = Math.random() * W; }
      const grd = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
      grd.addColorStop(0,   `hsla(${b.hue},${b.sat}%,65%,${b.alpha + bass*0.04})`);
      grd.addColorStop(0.5, `hsla(${b.hue},${b.sat}%,55%,${b.alpha*0.35})`);
      grd.addColorStop(1,   'transparent');
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fillStyle = grd; ctx.fill();
    });

    // Fog / mist overlay
    const fog = ctx.createLinearGradient(0, H*0.3, 0, H*0.85);
    fog.addColorStop(0, 'transparent');
    fog.addColorStop(0.5, `rgba(0,25,35,${0.35 + bass * 0.1})`);
    fog.addColorStop(1, `rgba(0,15,22,${0.55 + bass * 0.08})`);
    ctx.fillStyle = fog; ctx.fillRect(0, 0, W, H);

    // Rain streaks (diagonal, wind-blown)
    const windAngle = 0.18;
    if (Math.random() < 0.7 + bass * 0.25 && rainDrops.length < 280) {
      rainDrops.push({
        x: Math.random() * (W + 100) - 50,
        y: -20,
        speed: 8 + Math.random() * 8 + bass * 6,
        len: 12 + Math.random() * 20,
        alpha: 0.15 + Math.random() * 0.3,
        w: 0.8 + Math.random() * 0.8,
      });
    }
    ctx.save();
    for (let i = rainDrops.length - 1; i >= 0; i--) {
      const d = rainDrops[i];
      const dx = Math.sin(windAngle) * d.len;
      const dy = Math.cos(windAngle) * d.len;
      d.x += Math.sin(windAngle) * d.speed;
      d.y += Math.cos(windAngle) * d.speed;

      if (d.y > H + 20) {
        rainDrops.splice(i, 1);
        rainSplashes.push({ x: d.x, r: 0, maxR: 6 + bass * 10, alpha: 0.5 });
        continue;
      }

      const grd = ctx.createLinearGradient(d.x, d.y, d.x - dx, d.y - dy);
      grd.addColorStop(0, `rgba(130,220,240,${d.alpha})`);
      grd.addColorStop(1, 'transparent');
      ctx.beginPath();
      ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - dx, d.y - dy);
      ctx.strokeStyle = grd; ctx.lineWidth = d.w; ctx.stroke();
    }
    ctx.restore();

    // Splashes
    ctx.save();
    for (let i = rainSplashes.length - 1; i >= 0; i--) {
      const s = rainSplashes[i];
      s.r += 1.4; s.alpha -= 0.08;
      if (s.alpha <= 0) { rainSplashes.splice(i, 1); continue; }
      ctx.beginPath(); ctx.arc(s.x, H - 2, s.r, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(103,232,249,${s.alpha})`; ctx.lineWidth = 1; ctx.stroke();
    }
    ctx.restore();

    // Glass water drops (slowly running down)
    if (Math.random() < 0.015 && glassDrops.length < 30) {
      glassDrops.push({
        x: Math.random() * W, y: Math.random() * H * 0.3,
        r: 3 + Math.random() * 6,
        vy: 0.4 + Math.random() * 0.8,
        alpha: 0.35 + Math.random() * 0.3,
        trail: [],
        wobble: Math.random() * Math.PI * 2,
      });
    }
    ctx.save();
    for (let i = glassDrops.length - 1; i >= 0; i--) {
      const d = glassDrops[i];
      d.wobble += 0.03;
      d.x += Math.sin(d.wobble) * 0.3;
      d.y += d.vy;
      d.trail.push({ x: d.x, y: d.y });
      if (d.trail.length > 30) d.trail.shift();
      if (d.y > H) { glassDrops.splice(i, 1); continue; }

      // Trail (water streak)
      if (d.trail.length > 2) {
        const grd = ctx.createLinearGradient(d.trail[0].x, d.trail[0].y, d.x, d.y);
        grd.addColorStop(0, 'transparent');
        grd.addColorStop(1, `rgba(130,220,240,${d.alpha * 0.35})`);
        ctx.beginPath();
        d.trail.forEach((p, pi) => pi === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
        ctx.strokeStyle = grd; ctx.lineWidth = d.r * 0.45; ctx.stroke();
      }

      // Drop bead
      const grd = ctx.createRadialGradient(d.x - d.r*0.25, d.y - d.r*0.3, d.r*0.05, d.x, d.y, d.r);
      grd.addColorStop(0, `rgba(200,240,255,${d.alpha * 0.8})`);
      grd.addColorStop(0.5, `rgba(100,200,220,${d.alpha * 0.5})`);
      grd.addColorStop(1, `rgba(80,160,190,${d.alpha * 0.25})`);
      ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fillStyle = grd; ctx.fill();
    }
    ctx.restore();

    // Lightning
    rainLightningTimer++;
    if (rainLightningTimer > 300 + Math.random() * 500 && !rainLightning) {
      rainLightningTimer = 0;
      rainLightning = {
        bolt: makeLightning(Math.random() * W, 0, W*0.2 + Math.random()*W*0.6, H*0.6 + Math.random()*H*0.3, [200,240,255]),
        flash: 1,
      };
    }
    if (rainLightning) {
      ctx.fillStyle = `rgba(180,230,255,${rainLightning.flash * 0.055})`;
      ctx.fillRect(0, 0, W, H);
      drawLightning({ ...rainLightning.bolt, alpha: rainLightning.flash });
      rainLightning.flash -= 0.07;
      if (rainLightning.flash <= 0) rainLightning = null;
    }

    // Final glass blur overlay
    const glass = ctx.createLinearGradient(0, 0, 0, H);
    glass.addColorStop(0, 'rgba(0,15,22,0.12)');
    glass.addColorStop(1, 'rgba(0,10,18,0.08)');
    ctx.fillStyle = glass; ctx.fillRect(0, 0, W, H);

    drawAurora(bass, ['#67e8f9','#38bdf8','#4ade80']);
  }

  // ══════════════════════════════════════════════════
  // RANDOM: Cycling combo
  // ══════════════════════════════════════════════════
  function drawRandomBg(bass) {
    const cycle = Math.floor(t / 600) % 4;
    const scenes = ['chill','night','energy','rain'];
    switch(scenes[cycle]) {
      case 'chill':  drawChillBg(bass);  break;
      case 'night':  drawNightBg(bass);  break;
      case 'energy': drawEnergyBg(bass); break;
      case 'rain':   drawRainBg(bass);   break;
    }
  }

  return { init, setWorld, resize };
})();

// ──────────────────────────────────────────────────────
// 10. RAIN CANVAS (overlay physics layer)
// ──────────────────────────────────────────────────────
const Rain = (() => {
  function init() {}
  function start() { DOM.rainCanvas.classList.remove('hidden'); }
  function stop()  { DOM.rainCanvas.classList.add('hidden'); }
  return { init, start, stop };
})();

// ──────────────────────────────────────────────────────
// 11. INTERACTION PARTICLE ENGINE
// ──────────────────────────────────────────────────────
const ParticleEngine = (() => {
  let ctx, W, H;
  let particles = [];
  const ACCENT_COLORS = {
    chill:  [[125,211,252],[56,189,248]],
    night:  [[192,132,252],[168,85,247]],
    energy: [[251,146,60],[244,63,94]],
    rain:   [[103,232,249],[56,189,248]],
    random: [[240,171,252],[251,113,133]],
  };

  function init() {
    ctx = DOM.particleCanvas.getContext('2d');
    resize();
    window.addEventListener('resize', resize);
    loop();
  }

  function resize() {
    W = DOM.particleCanvas.width  = DOM.particleCanvas.offsetWidth;
    H = DOM.particleCanvas.height = DOM.particleCanvas.offsetHeight;
  }

  function spawn(x, y, count = 12) {
    const colors = ACCENT_COLORS[State.currentWorld] || ACCENT_COLORS.chill;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 3 + 0.5;
      const [r,g,b] = colors[Math.floor(Math.random() * colors.length)];
      particles.push({ x, y, vx: Math.cos(angle)*speed, vy: Math.sin(angle)*speed - 1.5,
        r: Math.random()*3+1.5, alpha:0.9, decay:Math.random()*0.025+0.01, color:[r,g,b], glow:Math.random()>0.4 });
    }
  }

  function loop() {
    requestAnimationFrame(loop);
    ctx.clearRect(0, 0, W, H);
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx; p.y += p.vy; p.vy += 0.08; p.alpha -= p.decay;
      if (p.alpha <= 0) { particles.splice(i, 1); continue; }
      const [r,g,b] = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${r},${g},${b},${p.alpha})`; ctx.fill();
      if (p.glow) {
        const grd = ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,p.r*4);
        grd.addColorStop(0, `rgba(${r},${g},${b},${p.alpha*0.4})`);
        grd.addColorStop(1, 'transparent');
        ctx.beginPath(); ctx.arc(p.x,p.y,p.r*4,0,Math.PI*2);
        ctx.fillStyle = grd; ctx.fill();
      }
    }
  }

  return { init, spawn };
})();

// ──────────────────────────────────────────────────────
// 12. CONSTELLATION ENGINE
// ──────────────────────────────────────────────────────
const Constellation = (() => {
  let ctx, W, H;
  let points = [];

  function init() {
    ctx = DOM.constCanvas.getContext('2d');
    resize();
    window.addEventListener('resize', resize);
  }

  function resize() {
    W = DOM.constCanvas.width  = DOM.constCanvas.offsetWidth;
    H = DOM.constCanvas.height = DOM.constCanvas.offsetHeight;
  }

  function addPoint(x, y) {
    points.push({ x, y, alpha: 1 });
    draw();
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    if (points.length < 2) {
      if (points.length === 1) {
        ctx.beginPath(); ctx.arc(points[0].x, points[0].y, 3, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.fill();
      }
      return;
    }
    for (let i = 1; i < points.length; i++) {
      const a = points[i-1], b = points[i];
      const dist = Math.hypot(b.x-a.x, b.y-a.y);
      if (dist > 200) continue;
      ctx.beginPath(); ctx.moveTo(a.x,a.y); ctx.lineTo(b.x,b.y);
      ctx.strokeStyle = `rgba(200,180,255,${0.5*(1-dist/200)})`; ctx.lineWidth = 1; ctx.stroke();
    }
    points.forEach(p => {
      ctx.beginPath(); ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,255,255,${p.alpha})`; ctx.fill();
    });
  }

  function clear() { points = []; ctx.clearRect(0, 0, W, H); }

  return { init, addPoint, clear };
})();

// ──────────────────────────────────────────────────────
// 13. WORLD SYSTEM
// ──────────────────────────────────────────────────────
const WORLD_META = {
  chill:  { icon:'🎧', name:'CHILL',  emoji:'🎵' },
  night:  { icon:'🌙', name:'NIGHT',  emoji:'🌃' },
  energy: { icon:'⚡', name:'ENERGY', emoji:'⚡' },
  rain:   { icon:'☔', name:'RAIN',   emoji:'🌧️' },
  random: { icon:'✨', name:'RANDOM', emoji:'✨' },
};

function worldEmoji(w) { return WORLD_META[w]?.emoji || '🎵'; }

function setWorld(world) {
  const prev = State.currentWorld;
  if (world === 'random') {
    const worlds = ['chill','night','energy','rain'];
    world = worlds[Math.floor(Math.random() * worlds.length)];
  }
  if (world === prev) return;

  State.currentWorld = world;
  const meta = WORLD_META[world];

  document.body.classList.remove(`world-${prev}`);
  document.body.classList.add(`world-${world}`);

  DOM.worldIcon.textContent = meta.icon;
  DOM.worldName.textContent = meta.name;
  DOM.trackEmoji.textContent = meta.emoji;

  DOM.cards.forEach(c => {
    c.classList.toggle('active', c.dataset.world === world || (c.dataset.world === 'random' && world === 'random'));
  });

  Background.setWorld(world);

  if (world === 'rain') Rain.start();
  else Rain.stop();

  morphTransition();

  const cssAcc = getComputedStyle(document.documentElement).getPropertyValue(`--accent-${world}`).trim();
  if (cssAcc) document.documentElement.style.setProperty('--accent', cssAcc);

  Constellation.clear();
}

function morphTransition() {
  const overlay = document.createElement('div');
  Object.assign(overlay.style, {
    position:'fixed', inset:'0', zIndex:'50',
    background:'radial-gradient(circle, rgba(255,255,255,0.05), transparent)',
    animation:'burst 0.8s ease-out forwards', pointerEvents:'none',
  });
  document.body.appendChild(overlay);
  setTimeout(() => overlay.remove(), 900);
}

// ──────────────────────────────────────────────────────
// 14. RIPPLE & EFFECTS
// ──────────────────────────────────────────────────────
function createRipple(x, y) {
  const el = document.createElement('div');
  el.className = 'ripple';
  Object.assign(el.style, { left: x + 'px', top: y + 'px' });
  DOM.effectsLayer.appendChild(el);
  setTimeout(() => el.remove(), 900);
}

function createGalaxy(x, y) {
  for (let i = 0; i < 55; i++) {
    const el = document.createElement('div');
    el.className = 'galaxy-particle';
    const angle = Math.random() * Math.PI * 2;
    const dist  = Math.random() * 170 + 40;
    const size  = Math.random() * 6 + 1.5;
    const hue   = Math.random() * 300;
    Object.assign(el.style, {
      left: x+'px', top: y+'px',
      width: size+'px', height: size+'px',
      background: `hsl(${hue},90%,76%)`,
      boxShadow: `0 0 ${size*2.5}px hsl(${hue},90%,65%)`,
      '--tx': `translate(${Math.cos(angle)*dist}px,${Math.sin(angle)*dist}px) rotate(${Math.random()*360}deg)`,
      animationDelay: Math.random() * 0.2 + 's',
    });
    DOM.effectsLayer.appendChild(el);
    setTimeout(() => el.remove(), 1500);
  }
  const flash = document.createElement('div');
  Object.assign(flash.style, {
    position:'absolute', left:(x-70)+'px', top:(y-70)+'px',
    width:'140px', height:'140px', borderRadius:'50%',
    background:'radial-gradient(circle,rgba(255,255,255,0.22),transparent)',
    animation:'burst 0.5s ease-out forwards', pointerEvents:'none',
  });
  DOM.effectsLayer.appendChild(flash);
  setTimeout(() => flash.remove(), 600);
}

// ──────────────────────────────────────────────────────
// 15. TOUCH / MOUSE INTERACTION
// ──────────────────────────────────────────────────────
let lastTap = 0, tapCount = 0, holdTimer = null, holdPos = null;
let swipeStartX = 0, swipeStartY = 0, isSwipe = false, isHolding = false;
let pulseInterval = null;

function getEventPos(e) {
  const t = e.touches ? e.touches[0] : e;
  return { x: t.clientX, y: t.clientY };
}

function onPointerDown(e) {
  if (e.target.closest('#player-panel, #playlist-panel, #world-cards, #top-bar')) return;
  const { x, y } = getEventPos(e);
  swipeStartX = x; swipeStartY = y;
  isSwipe = false; isHolding = false;

  const now = Date.now();
  if (now - lastTap < 320) {
    tapCount++;
    if (tapCount >= 1) { createGalaxy(x, y); tapCount = 0; }
  } else { tapCount = 0; }
  lastTap = now;

  holdTimer = setTimeout(() => {
    if (!isSwipe) { isHolding = true; holdPos = { x, y }; startHoldPulse(x, y); }
  }, 600);
}

function onPointerMove(e) {
  const { x, y } = getEventPos(e);
  const dx = x - swipeStartX, dy = y - swipeStartY;
  if (Math.abs(dx) > 12 || Math.abs(dy) > 12) { isSwipe = true; clearTimeout(holdTimer); }
  if (isHolding && holdPos) Constellation.addPoint(x, y);
}

function onPointerUp(e) {
  clearTimeout(holdTimer);
  if (isHolding) { isHolding = false; holdPos = null; return; }
  if (isSwipe) { isSwipe = false; return; }
  const { x, y } = getEventPos(e);
  createRipple(x, y);
  ParticleEngine.spawn(x, y, 10 + Math.round((AudioState.bassValue || 0) / 255 * 20));
  initAudio();
}

function startHoldPulse(x, y) {
  clearInterval(pulseInterval);
  pulseInterval = setInterval(() => {
    if (!isHolding) { clearInterval(pulseInterval); return; }
    createRipple(x, y); ParticleEngine.spawn(x, y, 4);
  }, 250);
}

DOM.cards.forEach(card => {
  card.addEventListener('mousemove', e => {
    const rect = card.getBoundingClientRect();
    const dx = (e.clientX - rect.left - rect.width/2) / (rect.width/2);
    const dy = (e.clientY - rect.top - rect.height/2) / (rect.height/2);
    card.style.transform = `rotateY(${dx*10}deg) rotateX(${-dy*10}deg) translateY(-12px) scale(1.06)`;
  });
  card.addEventListener('mouseleave', () => { card.style.transform = ''; });
});

let seekDragging = false;
function getSeekRatio(e) {
  const rect = DOM.seekBgWrap.getBoundingClientRect();
  return Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
}
DOM.seekBgWrap.addEventListener('mousedown', e => { seekDragging = true; AudioPlayer.seek(getSeekRatio(e)); });
DOM.seekBgWrap.addEventListener('touchstart', e => { seekDragging = true; AudioPlayer.seek(getSeekRatio(e.touches[0])); }, { passive:true });
document.addEventListener('mousemove', e => { if (seekDragging) AudioPlayer.seek(getSeekRatio(e)); });
document.addEventListener('touchmove', e => { if (seekDragging) AudioPlayer.seek(getSeekRatio(e.touches[0])); }, { passive:true });
document.addEventListener('mouseup', () => seekDragging = false);
document.addEventListener('touchend', () => seekDragging = false);

// ──────────────────────────────────────────────────────
// 16. PLAYLIST MANAGEMENT
// ──────────────────────────────────────────────────────
function addToPlaylist(files) {
  files.forEach(f => {
    const url = URL.createObjectURL(f);
    const name = f.name.replace(/\.[^.]+$/, '');
    State.playlist.push({ url, name, artist: 'Uploaded Track' });
  });
  renderPlaylist();
  if (State.playlist.length === files.length) AudioPlayer.loadTrack(0);
}

function renderPlaylist() {
  DOM.playlistList.innerHTML = '';
  State.playlist.forEach((t, i) => {
    const li = document.createElement('li');
    li.setAttribute('role','option');
    li.setAttribute('aria-selected', i === State.currentTrackIndex ? 'true' : 'false');
    li.className = i === State.currentTrackIndex ? 'active' : '';
    li.innerHTML = `<span class="track-num">${String(i+1).padStart(2,'0')}</span><span class="track-n">${t.name}</span>`;
    li.addEventListener('click', () => { AudioPlayer.loadTrack(i); setTimeout(() => AudioPlayer.play(), 50); });
    DOM.playlistList.appendChild(li);
  });
}

function updatePlaylistUI() {
  document.querySelectorAll('#playlist-list li').forEach((li, i) => {
    li.classList.toggle('active', i === State.currentTrackIndex);
  });
}

// ──────────────────────────────────────────────────────
// 17. BUTTON HANDLERS
// ──────────────────────────────────────────────────────
DOM.btnPlay.addEventListener('click', () => {
  initAudio();
  if (!State.playlist.length) { showHint('Upload music or add tracks to playlist!'); return; }
  AudioPlayer.toggle();
});
DOM.btnPrev.addEventListener('click', prevTrack);
DOM.btnNext.addEventListener('click', nextTrack);
DOM.volSlider.addEventListener('input', e => { AudioPlayer.setVolume(parseFloat(e.target.value)); });

DOM.btnMute.addEventListener('click', () => {
  State.isMuted = !State.isMuted;
  AudioPlayer.getAudio().muted = State.isMuted;
  DOM.btnMute.querySelector('.icon-sound').classList.toggle('hidden', State.isMuted);
  DOM.btnMute.querySelector('.icon-mute').classList.toggle('hidden', !State.isMuted);
  DOM.btnMute.classList.toggle('active', State.isMuted);
});

DOM.btnFullscreen.addEventListener('click', () => {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen?.();
    State.isFullscreen = true;
    DOM.btnFullscreen.querySelector('.icon-expand').classList.add('hidden');
    DOM.btnFullscreen.querySelector('.icon-compress').classList.remove('hidden');
  } else {
    document.exitFullscreen?.();
    State.isFullscreen = false;
    DOM.btnFullscreen.querySelector('.icon-expand').classList.remove('hidden');
    DOM.btnFullscreen.querySelector('.icon-compress').classList.add('hidden');
  }
});

DOM.btnBattery.addEventListener('click', () => {
  State.isBatterySave = !State.isBatterySave;
  DOM.btnBattery.classList.toggle('active', State.isBatterySave);
  showHint(State.isBatterySave ? '🔋 Battery Save ON' : '🔋 Battery Save OFF');
});

DOM.uploadInput.addEventListener('change', e => {
  if (e.target.files.length) addToPlaylist(Array.from(e.target.files));
});

DOM.btnPlaylist.addEventListener('click', () => { DOM.playlistPanel.classList.toggle('hidden'); });
DOM.btnClosePlaylist.addEventListener('click', () => { DOM.playlistPanel.classList.add('hidden'); });

DOM.cards.forEach(card => {
  card.addEventListener('click', () => setWorld(card.dataset.world));
  card.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') setWorld(card.dataset.world); });
});

// ──────────────────────────────────────────────────────
// 18. HINT TOAST
// ──────────────────────────────────────────────────────
let hintTimer = null;
function showHint(msg) {
  let hint = document.getElementById('hint-toast');
  if (!hint) {
    hint = document.createElement('div');
    hint.id = 'hint-toast';
    Object.assign(hint.style, {
      position:'fixed', bottom:'calc(var(--player-h) + 16px)', left:'50%',
      transform:'translateX(-50%)', background:'rgba(0,0,0,0.78)',
      color:'#fff', padding:'8px 20px', borderRadius:'100px',
      fontSize:'0.8rem', fontFamily:'var(--font-main)', letterSpacing:'0.08em',
      backdropFilter:'blur(12px)', border:'1px solid rgba(255,255,255,0.1)',
      zIndex:'80', transition:'opacity 0.4s', pointerEvents:'none',
    });
    document.body.appendChild(hint);
  }
  hint.textContent = msg;
  hint.style.opacity = '1';
  clearTimeout(hintTimer);
  hintTimer = setTimeout(() => { hint.style.opacity = '0'; }, 2800);
}

// ──────────────────────────────────────────────────────
// 19. EXIT OVERLAY
// ──────────────────────────────────────────────────────
function showExitOverlay() {
  DOM.exitOverlay.classList.remove('hidden');
  const ctx = DOM.exitCanvas.getContext('2d');
  const W = DOM.exitCanvas.width = window.innerWidth;
  const H = DOM.exitCanvas.height = window.innerHeight;
  const stars = [];
  for (let i = 0; i < 200; i++) {
    stars.push({ x:Math.random()*W, y:Math.random()*H, r:Math.random()*1.5+0.5,
      tx:W/2, ty:H/2, speed:Math.random()*0.04+0.01, alpha:Math.random() });
  }
  let progress = 0;
  function loop() {
    ctx.clearRect(0,0,W,H); ctx.fillStyle='#000'; ctx.fillRect(0,0,W,H);
    progress += 0.012;
    stars.forEach(s => {
      s.x += (s.tx-s.x)*s.speed*progress;
      s.y += (s.ty-s.y)*s.speed*progress;
      s.alpha = Math.min(1, s.alpha+0.01);
      ctx.beginPath(); ctx.arc(s.x,s.y,s.r,0,Math.PI*2);
      ctx.fillStyle=`rgba(255,255,255,${s.alpha})`; ctx.fill();
    });
    if (progress < 3) requestAnimationFrame(loop);
  }
  loop();
}

// ──────────────────────────────────────────────────────
// 20. DEFAULT PLAYLIST
// ──────────────────────────────────────────────────────
function setupDefaultPlaylist() {
  fetch('assets/music/music-list.json')
    .then(res => {
      if (!res.ok) throw new Error('No JSON playlist found');
      return res.json();
    })
    .then(files => {
      if (!Array.isArray(files)) throw new Error('JSON format invalid');

      const tracks = files
        .filter(f => f && f.toLowerCase().endsWith('.mp3'))
        .map(fileName => {
          const name = fileName.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');
          return {
            url: 'assets/music/' + fileName,
            name: name,
            artist: 'Music Universe'
          };
        });

      if (tracks.length > 0) {
        State.playlist = tracks;
        renderPlaylist();
        AudioPlayer.loadTrack(0);
      } else {
        throw new Error('No mp3 files found in JSON');
      }
    })
    .catch(err => {
      console.warn('Could not load auto-playlist', err);
      showHint('❌ No music found in assets/music');
    });
}

// ──────────────────────────────────────────────────────
// 21. INIT APP
// ──────────────────────────────────────────────────────
function initApp() {
  Background.init();
  Visualizer.init();
  ParticleEngine.init();
  Rain.init();
  Constellation.init();
  DancingGIF.preload();

  document.body.classList.add('world-chill');
  DOM.cards[0]?.classList.add('active');

  // Scroll Arrows
  DOM.btnScrollLeft.addEventListener('click', () => {
    DOM.cardsScroll.scrollBy({ left: -window.innerWidth * 0.8, behavior: 'smooth' });
  });
  DOM.btnScrollRight.addEventListener('click', () => {
    DOM.cardsScroll.scrollBy({ left: window.innerWidth * 0.8, behavior: 'smooth' });
  });

  document.addEventListener('mousedown',  onPointerDown, { passive:true });
  document.addEventListener('touchstart', onPointerDown, { passive:true });
  document.addEventListener('mousemove',  onPointerMove, { passive:true });
  document.addEventListener('touchmove',  onPointerMove, { passive:true });
  document.addEventListener('mouseup',    onPointerUp);
  document.addEventListener('touchend',   onPointerUp);

  setupDefaultPlaylist();

  document.addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') return;
    switch (e.code) {
      case 'Space': e.preventDefault(); DOM.btnPlay.click(); break;
      case 'ArrowRight': nextTrack(); break;
      case 'ArrowLeft':  prevTrack(); break;
      case 'KeyM': DOM.btnMute.click(); break;
      case 'KeyF': DOM.btnFullscreen.click(); break;
    }
  });

  window.addEventListener('orientationchange', () => {
    setTimeout(() => { Background.resize?.(); Visualizer.resize?.(); }, 300);
  });
}

// ──────────────────────────────────────────────────────
// 22. BOOT
// ──────────────────────────────────────────────────────
window.addEventListener('DOMContentLoaded', () => { runIntro(); });

document.addEventListener('visibilitychange', () => {
  if (document.hidden && State.isPlaying) State.isBatterySave = true;
  else State.isBatterySave = false;
});
