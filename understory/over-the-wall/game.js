window.startWall = function startWall(options) {
  'use strict';
  const { soundMuted, endingPreview, arriving, seasonPreview, playAgain } = options;
  const $ = (id) => document.getElementById(id);
  const garden = $('garden'),
    heading = garden.querySelector('.heading'),
    notes = $('journal'),
    art = window.GardenArt,
    sounds = window.gardenSounds;
  const { abs, min, max, sin, cos, PI } = Math;
  const clamp = (x, l, h) => max(l, min(h, x));
  const lerp = (a, b, f) => a + (b - a) * f;
  const smooth = (t) => t * t * (3 - 2 * t);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const targets = new Map();
  const recap = $('recap');
  const ending = window.GardenRecap;
  const inspect = $('inspectFruit');

  // L holds the responsive scene measurements, M the current garden state.
  let L,
    M,
    drag,
    action,
    clock = 0,
    last = 0,
    shaking = 0,
    muted = soundMuted,
    hovered = '',
    hintIndex = 0,
    progress = 0;
  let message = '',
    blinkUntil = 0,
    visible = false,
    paused = false,
    remaining = 0;
  const decisionTime = { start: 4, visit: 3.5, fallen: 4 };
  const cueTime = 0.8;
  const { locations } = GardenLayout;
  const play = (name) => sounds.play(name);
  // The game follows the parent site's language, even partway through a turn.
  let zh = false;
  const tr = (text) => (zh && window.gardenZh[text]) || text;
  const fruitNote = window.FruitNote.setup(tr, () => visible && !document.hidden);
  function showPace() {
    const cue = $('wallPace');
    const state = paused ? 'paused' : !remaining ? 'watch' : remaining <= cueTime ? 'resume' : 'play';
    const label = { paused: 'Paused', watch: 'Watch', resume: 'Resuming…', play: 'Play or watch' }[state];
    if (cue.dataset.state !== state) cue.dataset.state = state;
    if (cue.firstElementChild.textContent !== tr(label)) cue.firstElementChild.textContent = tr(label);
    if (state === 'resume') cue.lastElementChild.style.setProperty('--progress', 1 - remaining / cueTime);
  }
  function pauseLabel() {
    const button = $('wallPause');
    button.setAttribute('aria-pressed', String(paused));
    button.querySelector('span').textContent = tr(paused ? 'Resume' : 'Pause');
  }
  function setPaused(value) {
    if (value) cancelHold();
    paused = value;
    $('things').inert = $('choice').inert = paused;
    if (paused) sounds.reset();
    pauseLabel();
    showPace();
  }
  function restartIdleTimer() {
    if (!remaining || paused) return;
    const resuming = remaining <= cueTime;
    remaining = decisionTime[M.stage];
    if (resuming) showPace();
  }
  // Use the animation clock so time in field notes or off screen never
  // spends the visitor's turn. Take the same path as a tap on the board.
  function advanceIfIdle(dt) {
    if (!remaining || drag || action || garden.matches(':active')) return;
    remaining = max(0, remaining - dt);
    if (remaining > cueTime) return;
    if (remaining) return showPace();
    if (M.stage === 'start') drop(M.fruits[2]);
    else if (M.stage === 'fallen') visit(M.meal);
    else if (M.stage === 'visit') eat();
  }
  const seasons = {
    eating: 'Summer',
    crossing: 'Summer',
    dry: 'Autumn',
    senescing: 'Autumn',
    withering: 'Winter',
    rain: 'Spring',
    decomposing: 'Spring',
    growing: 'Spring',
    uptake: 'Spring',
    won: 'Spring',
    recap: 'Spring',
  };
  function headline() {
    garden.dataset.season = seasons[M.stage] || '';
    $('title').textContent = tr(seasons[M.stage] || 'Over the Wall');
    $('goal').innerHTML = tr(
      M.stage === 'visit'
        ? 'The bird wants a bite. Do you let it?'
        : 'You’re a tomato plant. <span>Get a seed over the wall.</span>',
    );
    $('notes').querySelector('span').textContent = tr('Field notes');
    $('hint').querySelector('span').textContent = tr(progress === 3 ? 'Play again' : 'Hint');
  }
  function soundLabel() {
    const label = tr(muted ? 'Turn sound on' : 'Mute sounds');
    $('sound').setAttribute('aria-label', label);
    $('sound').title = label;
  }
  function language() {
    const host = window.frameElement;
    zh = host
      ? host.ownerDocument.documentElement.lang.startsWith('zh')
      : new URLSearchParams(location.search).get('lang') === 'zh';
    document.documentElement.lang = zh ? 'zh-CN' : 'en';
    document.title = tr('Over the Wall · The Understory');
    if (host)
      host.title = zh
        ? '翻过那堵墙 · 番茄的互动观察笔记'
        : 'Over the Wall — a playable field note about a tomato plant';
    $('redraw').querySelector('span').textContent = tr('Redraw');
    fruitNote.translate();
    if (M.stage === 'recap') describeEnding();
    $('destination').querySelector('span').textContent = tr('here');
    document.querySelector('#pencil span').textContent = tr('you');
    document.querySelector('nav').setAttribute('aria-label', tr('Game controls'));
    $('things').setAttribute('aria-label', tr('Garden. Touch an object or focus it and press Enter.'));
    $('dismiss').setAttribute('aria-label', tr('Close field notes'));
    $('again').title = tr('Start over');
    $('again').setAttribute('aria-label', tr('Start over'));
    $('feed').textContent = tr('Share the fruit');
    $('shoo').textContent = tr('Shoo it away');
    for (const el of targets.values()) el.setAttribute('aria-label', tr(el.dataset.label));
    soundLabel();
    pauseLabel();
    showPace();
    headline();
    say(message);
    render();
    if (notes.open) openNotes();
  }
  function say(line) {
    message = line;
    line = tr(line);
    if (M.stage === 'visit') $('goal').textContent = line;
    const caption = $('caption');
    if (caption.textContent === line) return;
    caption.textContent = line;
    caption.classList.remove('show');
    void caption.offsetWidth;
    caption.classList.add('show');
  }
  function chirp() {
    play('bird');
    blinkUntil = clock + 0.44;
    M.b.chirp = true;
  }
  function shake() {
    play('rustle');
    shaking = 0.63;
  }
  function puff(x, y, color, n = 12) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * PI,
        speed = (Math.random() + 0.26) * L.U * 95;
      M.fx.push({
        x,
        y,
        vx: cos(a) * speed,
        vy: -sin(a) * speed - 23,
        life: 0.33 + Math.random() * 0.23,
        color,
        size: (1 + Math.random() * 2) * L.U,
      });
    }
  }
  function step(stage) {
    M.stage = garden.dataset.stage = stage;
    remaining = decisionTime[stage] || 0;
    showPace();
    hintIndex = 0;
    // Sharing the fruit is the final decision. Keep automatic scenes free
    // of stale hit targets and put the observation in place of the goal.
    const watching = progress > 0 || stage === 'eating';
    $('goal').hidden = $('things').hidden = $('destination').hidden = watching;
    $('pencil').hidden = stage !== 'start';
    $('hint').hidden = watching && progress < 3;
    $('again').hidden = $('wallPause').hidden = progress === 3;
    if (watching !== garden.classList.contains('watching')) {
      garden.classList.toggle('watching', watching);
      if (watching) $('goal').after($('caption'));
      else $('choice').before($('caption'));
    }
    $('choice').hidden = stage !== 'visit';
    $('caption').hidden = stage === 'visit';
    if (stage === 'eating' || stage === 'shoo') say('');
    headline();
  }
  // One interruptible time line, also used for flight. All target coordinates
  // are evaluated against the current layout, including during rotation.
  function animate(duration, update, complete, requestedMotion = false) {
    action = {
      at: 0,
      duration: reduced.matches && !requestedMotion ? min(duration, 0.17) : duration,
      update,
      complete,
    };
    update(0);
  }
  function layout() {
    const W = garden.clientWidth,
      H = garden.clientHeight;
    if (!W || !H) return;
    if (drag) cancelHold();
    const prev = L;
    L = GardenLayout.measure(W, H);
    const { X, Y, T, S, height, flagH, tall, U, d } = L;
    garden.style.setProperty('--messageY', Y + (H - Y) * (tall ? 0.37 : 0.56) + 'px');
    const labelSize = clamp(S / 282, 0.77, 1.5);
    $('pencil').style.cssText =
      'left:' +
      max(9, X - S * 0.463) +
      'px;top:' +
      (Y - height * 0.837 - labelSize * 58) +
      'px;transform:scale(' +
      labelSize +
      ')';
    $('destination').style.cssText =
      'left:' +
      T +
      'px;top:' +
      (Y - flagH * 1.18) +
      'px;transform:translateX(-45%) scale(' +
      min(labelSize, flagH / 82) +
      ')';
    for (const c of [$('land'), $('life'), recap]) {
      c.width = Math.round(W * d);
      c.height = Math.round(H * d);
    }
    if (M) {
      M.fruits.forEach((f) => {
        if (prev && f.kind !== 'vine') {
          f.x *= W / prev.W;
          f.y = Y + ((f.y - prev.Y) * H) / prev.H;
        }
        locate(f);
      });
      M.b.scale = U * (tall ? 1.03 : 0.97);
      M.fx = [];
      if (M.b.visible && !M.b.flying) whereBird();
      if (M.seedAt && !M.b.flying) placeSeed();
    }
    art.print($('land'), L);
    if (M?.stage === 'recap' && M.time < ending.wipeTime) {
      measureSky();
      art.frame($('life'), M, clock);
    }
    if (M) render();
  }
  function locate(f) {
    GardenLayout.place(L, f);
    if (f.kind === 'vine') {
      f.x = f.homeX + M.sway * L.S;
      f.y = f.homeY;
    } else if (f.kind === 'ground' || f.kind === 'eaten') {
      f.x = clamp(f.x, f.r, limit() - f.r);
      f.y = L.Y - f.r * 0.88;
    }
  }
  function limit() {
    return L.B - L.wall * 0.403;
  }
  const onSoil = () => M.fruits.filter((f) => f.kind === 'ground');
  const wallPos = () => ({ x: L.B, y: L.top + L.wall * 0.05, dir: 1 });
  function beside(f) {
    const offset = f.r * 0.6 + M.b.scale * 52;
    const left = f.x + offset > limit() - 81 * M.b.scale && f.x > offset + 35 * M.b.scale;
    return { x: f.x + (left ? -1 : 1) * offset, y: L.Y - 5, dir: left ? -1 : 1 };
  }
  function whereBird() {
    const b = M.b;
    Object.assign(
      b,
      b.place === 'perch' ? wallPos() : b.place === 'field' ? { x: L.T, y: L.Y - 5, dir: 1 } : beside(M.meal),
    );
  }
  function reset() {
    if (notes.open) notes.close();
    action = null;
    drag = null;
    shaking = 0;
    blinkUntil = 0;
    progress = 0;
    hintIndex = 0;
    hovered = '';
    sounds.reset();
    recap.hidden = true;
    inspect.hidden = true;
    recap.dataset.complete = 'false';
    $('description').textContent = '';
    $('redraw').hidden = true;
    $('things').hidden = false;
    $('garden').classList.remove('finished');
    M = {
      stage: 'start',
      sway: 0,
      sunPulse: 0,
      growth: 0,
      sunset: 0,
      foliage: 0,
      senescence: 0,
      wilt: 0,
      thaw: 0,
      decay: 0,
      uptake: 0,
      seedAt: null,
      rain: 0,
      fx: [],
      meal: null,
      fruits: GardenLayout.crop(L),
      b: {
        scale: L.U * (L.H >= L.W ? 1.03 : 0.97),
        visible: true,
        place: 'perch',
        peck: 0,
        fed: false,
        flying: false,
      },
    };
    M.fruits.forEach(locate);
    whereBird();
    if (paused) setPaused(false);
    step('start');
    $('hint').querySelector('use').setAttribute('href', '#bulb');
    say('');
    render();
  }
  function ripen() {
    if (action) return;
    M.sunPulse = 1;
    play('wind');
    let green = M.fruits.filter((f) => f.green);
    if (green.length) {
      green.forEach((f) => (f.green = false));
      say('A few days of sun. Even the last tomatoes turn red.');
      shake();
    } else say('Every tomato is ripe. Your roots are still firmly planted.');
  }
  function drop(f, dx = 0, dy = 0) {
    if (action || M.b.fed) return;
    if (f.green) {
      f.kind = 'vine';
      locate(f);
      shake();
      M.sunPulse = 1;
      say('Still green. Tap the sun to let a few days pass.');
      return;
    }
    if (M.stage === 'visit') return eat();
    if (f.kind === 'ground') return visit(f);
    step('fall');
    f.kind = 'fall';
    shake();
    const { Y, S, W, H } = L,
      startX = f.x / W,
      startY = (Y - f.y) / H;
    const velocity = clamp((dx / S) * 3.2, -0.58, 2.08);
    const vy = clamp((dy / S) * 1.25, -0.2, 0.12);
    let hit = false;
    // Start from the stretched stem. Integrate a short gravity arc, with a
    // damped rebound at the masonry and a soft, splitting landing.
    const oy = f.y,
      endY = Y - f.r * 0.88;
    const a = 3.55 * S,
      v = vy * S;
    const duration = (-v + Math.sqrt(v * v + 4 * a * max(1, endY - oy))) / (2 * a);
    animate(
      max(duration, 0.24),
      (u) => {
        const t = duration * u;
        const x = startX * L.W + velocity * t * L.S;
        const edge = limit() - f.r;
        f.y = min(L.Y - f.r * 0.88, L.Y - startY * L.H + (t * vy + 3.55 * t * t) * L.S);
        f.x = clamp(x > edge ? edge - (x - edge) * 0.4 : x, f.r + 3, edge);
        f.a = u * 1.48 * (velocity + 0.2);
        if (x >= edge && !hit) {
          M.hitWall = hit = true;
          play('thump');
          puff(edge + f.r, f.y, '#b85b2b');
        }
      },
      () => {
        f.kind = 'ground';
        f.a = clamp(velocity * 0.49, -0.8, 0.8);
        locate(f);
        // Keep fallen tomatoes individually reachable.
        const free = (x) => onSoil().every((o) => o === f || abs(o.x - x) > (f.r + o.r) * 0.85);
        if (!free(f.x)) {
          for (let n = 1; n < 22; n++) {
            const x = f.x + (n % 2 ? 1 : -1) * Math.ceil(n / 2) * f.r * 0.65;
            if (x > f.r && x < limit() - f.r && free(x)) {
              f.x = x;
              break;
            }
          }
        }
        play('thump');
        puff(f.x, L.Y - 6, '#e86825', 10);
        puff(f.x, f.y, '#ffcc68', 6);
        say(hit ? 'Thud. The seeds are still on this side.' : 'The tomato splits open.');
        visit(f);
      },
    );
  }
  function fly(destination, place, lift, done, duration = 0.58) {
    const b = M.b,
      sx = b.x / L.W,
      sy = b.y / L.H;
    const facing = destination().x < b.x ? 1 : -1;
    b.flying = true;
    b.dir = facing;
    b.chirp = false;
    play('wings');
    animate(
      duration,
      (u) => {
        const end = destination();
        const landing = place === 'meal';
        // Clear the wall first, then glide diagonally to the fruit. Trace
        // the same arc in reverse when the player shoos the bird away.
        const t = landing ? u : 1 - u;
        const across = lerp(smooth(min(1, t / 0.62)), smooth(t), 0.45);
        const down = smooth(clamp((t - 0.24) / 0.76, 0, 1));
        b.x = lerp(sx * L.W, end.x, landing ? across : 1 - across);
        b.y = lerp(sy * L.H, end.y, landing ? down : 1 - down) - sin(PI * u) * lift * L.H * 0.54;
      },
      () => {
        b.place = place;
        b.flying = false;
        whereBird();
        done();
      },
    );
  }
  function visit(f) {
    if (action) return;
    M.meal = f;
    step('approach');
    fly(
      () => beside(f),
      'meal',
      0.112,
      () => {
        step('visit');
        chirp();
        say('The bird wants a bite. Do you let it?');
      },
    );
  }
  function shoo() {
    M.shooed = true;
    step('shoo');
    play('rustle');
    fly(wallPos, 'perch', 0.134, () => {
      step('fallen');
      say('You kept your fruit. The seeds haven’t moved.');
    });
  }
  function eat() {
    if (action || M.stage !== 'visit') return;
    const b = M.b,
      f = M.meal;
    step('eating');
    b.chirp = false;
    blinkUntil = 0;
    let swallowed = false;
    animate(
      0.4,
      (u) => {
        M.sunset = reduced.matches ? 1 : smooth(u);
        b.peck = u;
        if (u >= 0.48 && !swallowed) {
          swallowed = true;
          play('peck');
          f.kind = 'eaten';
          puff(f.x, f.y, '#f1713b');
        }
      },
      () => {
        b.peck = 0;
        progress = 1;
        cross();
      },
    );
  }
  function birdTap() {
    if (action) return;
    if (M.stage === 'visit') return shoo();
    if (M.meal?.kind === 'ground') return visit(M.meal);
    chirp();
    say('The bird tilts its head. It’s watching the red fruit.');
  }
  function placeSeed() {
    M.seedAt = {
      x: L.T,
      y: L.Y - L.patch * 0.22 + 5 * M.thaw,
      r: clamp(L.U * 12, 10, 24),
      angle: -0.27,
    };
  }
  function cross() {
    step('crossing');
    say('The bird carries a seed over the wall.');
    const b = M.b;
    play('wings');
    b.fed = b.flying = true;
    b.dir = -1;
    const origin = b.x / L.W;
    const release = 0.74;
    animate(
      reduced.matches ? 1 : 1.6,
      (u) => {
        // Rise and move forward on the same stroke. Keep moving past the
        // release point while the seed follows its own path down to the soil.
        const t = reduced.matches ? (u < release ? 0.8 : 1 / release) : u / release;
        const summit = L.top - L.H * 0.036;
        const dropY = L.top + L.H * 0.012;
        const startX = origin * L.W;
        const distance = L.T - 18 * b.scale - startX;
        b.x = startX + distance * t * (0.22 + 0.78 * t);
        b.y = t < 0.56
          ? lerp(L.Y - 5, summit, smooth(t / 0.56))
          : lerp(summit, dropY, smooth(min(1, (t - 0.56) / 0.44)));
        if (t >= 1) {
          if (b.fed) {
            b.fed = false;
            play('bird');
          }
          const q = reduced.matches ? 1 : (u - release) / (1 - release);
          b.x += q * q * L.W * 0.14;
          b.y -= q * q * L.H * 0.11;
          M.seedAt = {
            x: L.T,
            y: lerp(dropY - 30 * b.scale, L.Y - L.patch * 0.22, q * q),
            r: clamp(L.U * 12, 10, 24),
            angle: lerp(0.8, 2 * PI - 0.27, q),
          };
        }
      },
      () => {
        b.visible = false;
        b.flying = false;
        b.place = 'away';
        M.b.fed = false;
        progress = 2;
        step('dry');
        placeSeed();
        play('tap');
        puff(L.T, L.Y - 6, '#92522c');
        say('A seed lands in the soil.');
        animate(0.95, (u) => (M.foliage = reduced.matches ? 1 : smooth(u)), ageLeaves, true);
      },
      true,
    );
  }
  function rain() {
    step('rain');
    say('Spring rain soaks both sides of the wall.');
    play('water');
    animate(
      1.45,
      (u) => {
        M.rain = reduced.matches ? 0.5 : u;
        M.thaw = reduced.matches ? 1 : smooth(u);
        M.seedAt.y = L.Y - L.patch * 0.22 + 5 * M.thaw;
      },
      decompose,
      true,
    );
  }
  // The lower leaves age while the growing tip is still alive.
  function ageLeaves() {
    step('senescing');
    say('Photosynthesis slows as older leaves yellow.');
    let moving = false;
    animate(
      3.6,
      (u) => {
        M.senescence = reduced.matches ? Math.floor(u * 5) / 5 : u;
        if (!moving && u >= 0.47) {
          moving = true;
          say('Nitrogen moves from old leaves to young ones.');
        }
      },
      wither,
      true,
    );
  }
  function wither() {
    step('withering');
    say('A hard frost ends this tomato’s season.');
    play('rustle');
    animate(
      2.35,
      (u) => {
        M.wilt = reduced.matches ? (u < 0.5 ? 0.35 : 1) : u;
      },
      rain,
      true,
    );
  }
  function decompose() {
    step('decomposing');
    say('Microbes release nutrients from the old plant.');
    animate(
      1.85,
      (u) => {
        M.decay = reduced.matches ? (u < 0.5 ? 0.35 : 0.85) : u * 0.85;
      },
      () => {
        step('growing');
        say('A seed from the fallen fruit sprouts too.');
        play('sprout');
        animate(
          1.6,
          (u) => {
            M.decay = 0.85 + 0.15 * (reduced.matches ? 1 : u);
            M.growth = reduced.matches ? (u < 0.48 ? 0.35 : 0.75) : 0.75 * smooth(u);
            if (M.growth > 0.32) M.seedAt = null;
          },
          takeUp,
          true,
        );
      },
      true,
    );
  }
  function takeUp() {
    step('uptake');
    say('Water carries nutrients under the wall.');
    let reached = false;
    animate(
      3.6,
      (u) => {
        // Reduced motion shows a few stills along the same paths.
        M.uptake = reduced.matches ? Math.floor(u * 5) / 5 : u;
        M.growth = 0.75 + 0.25 * smooth(max(0, (M.uptake - 0.45) / 0.55));
        if (!reached && M.uptake >= 0.54) {
          reached = true;
          say('The new roots absorb them.');
        }
      },
      celebrate,
      true,
    );
  }
  function celebrate() {
    progress = 3;
    step('won');
    $('hint').querySelector('use').setAttribute('href', '#repeat');
    say('New plants grow on both sides of the wall.');
    play('bird');
    animate(1.5, () => {}, explain, true);
  }
  function previewSeason() {
    const meal = (M.meal = M.fruits[2]);
    meal.kind = 'ground';
    locate(meal);
    M.b.place = 'meal';
    whereBird();
    step('visit');
    eat();
    render();
  }
  // Direct link to the last scene for someone revisiting the explanation.
  function showEnding() {
    M.meal = M.fruits[2];
    M.meal.kind = 'eaten';
    M.b.visible = false;
    M.sunset = M.foliage = M.senescence = M.wilt = M.thaw = M.decay = M.growth = M.uptake = 1;
    progress = 3;
    $('hint').querySelector('use').setAttribute('href', '#repeat');
    step('won');
    say('New plants grow on both sides of the wall.');
    render();
    explain();
  }
  function describeEnding() {
    const description = ending.description(M.story, tr);
    recap.setAttribute('aria-label', description);
    $('description').textContent = description;
  }
  function explain(replay = false) {
    M.story = M.shooed
      ? 'This time, you shared your ripe tomato.'
      : M.hitWall
        ? 'Your tomato hit the wall. A bird spotted it.'
        : 'Your ripe tomato catches a bird’s eye.';
    step('recap');
    $('things').hidden = true;
    recap.hidden = false;
    recap.dataset.complete = 'false';
    $('redraw').hidden = true;
    describeEnding();
    function finish() {
      M.time = ending.duration;
      recap.dataset.complete = 'true';
      $('redraw').hidden = false;
      garden.classList.add('finished');
      render();
    }
    if (reduced.matches && !replay) return finish();
    let beat = 0,
      pass = 0;
    animate(
      ending.duration,
      (u) => {
        M.time = u * ending.duration;
        if (M.time < ending.wipeTime && M.time >= (pass * ending.wipeTime) / ending.passes(L)) {
          play('wipe');
          pass++;
        }
        if (M.time > ending.beats[beat]) {
          play('write');
          beat++;
        }
      },
      finish,
      replay,
    );
  }
  function redraw() {
    if (M.stage !== 'recap' || action) return;
    // Reduced motion shows a static chart on a win. Only an explicit
    // press of Redraw requests the moving drawing in that setting.
    garden.classList.remove('finished');
    $('redraw').hidden = true;
    recap.dataset.complete = 'false';
    recap.hidden = true;
    inspect.hidden = true;
    step('won');
    animate(
      0.55,
      () => {},
      () => explain(true),
      true,
    );
    render();
  }
  function hint() {
    if (progress === 3) {
      viewport.disconnect();
      resize.disconnect();
      translation.disconnect();
      document.removeEventListener('keydown', onKeyDown);
      return playAgain(muted);
    }
    if (action) return;
    const choices = {
      start: ['Which part of you can come loose?', 'Try pulling a red tomato toward the wall.'],
      fallen: ['Tap a fallen tomato to bring the bird back.'],
      visit: [
        'Tap the bird to chase it away, or the split fruit to share it.',
        'Let the bird eat by touching the split tomato.',
      ],
    };
    const hints = choices[M.stage];
    if (!hints) return;
    const line = hints[min(hintIndex++, hints.length - 1)];
    say(line);
  }
  function touchPlant() {
    if (action) return;
    if (M.stage === 'visit') return shoo();
    shake();
    puff(L.X, L.Y - L.height * 0.75, '#a9a53c', 5);
    say('Your branches bend. Your roots hold fast.');
  }
  function touchTarget() {
    if (action) return;
    say('Bare soil, just beyond your reach.');
    puff(L.T, L.Y - 3, '#885028');
  }
  function wallTap() {
    if (action) return;
    play('tap');
    puff(L.B - L.wall * 0.35, L.top + L.wall * 0.16, '#a57041', 7);
    say('Solid brick. No cracks wide enough for a seed.');
  }
  function make(id, label, run) {
    const el = document.createElement('button');
    el.type = 'button';
    el.id = id;
    el.dataset.label = label;
    el.setAttribute('aria-label', tr(label));
    el.hidden = true;
    el.addEventListener('click', (e) => {
      if (e.detail && el.dataset.drag === 'true') return;
      if (!action && !drag) run();
    });
    el.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'mouse') hovered = id;
    });
    el.addEventListener('pointerleave', () => {
      if (hovered === id) hovered = '';
    });
    $('things').appendChild(el);
    targets.set(id, el);
    return el;
  }
  function place(id, x, y, w, h, visible = true, label = '') {
    const el = targets.get(id);
    if (el.hidden === visible) el.hidden = !visible;
    if (!visible) return;
    if (label && el.getAttribute('aria-label') !== tr(label)) el.setAttribute('aria-label', tr(label));
    const key = [x, y, w, h].map((n) => Math.round(n)).join();
    if (el.dataset.pos === key) return;
    el.dataset.pos = key;
    el.style.cssText = 'left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + h + 'px';
  }
  function startHold(e, i) {
    if (action || drag || e.button !== 0 || !e.isPrimary || M.stage === 'won') return;
    const f = M.fruits[i],
      target = e.currentTarget;
    if (progress) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0, f, old: f.kind };
    target.setPointerCapture(e.pointerId);
  }
  function hold(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const { f, old } = drag;
    drag.dx = e.clientX - drag.x;
    drag.dy = e.clientY - drag.y;
    if (old !== 'vine' || f.green || M.stage === 'visit') return;
    f.kind = 'held';
    const len = Math.hypot(drag.dx, drag.dy);
    const stretch = min(1, (L.S * 0.218) / max(1, len));
    f.x = clamp(f.homeX + drag.dx * stretch, f.r, limit() - f.r);
    f.y = clamp(f.homeY + drag.dy * stretch, L.Y - L.height, L.Y - f.r);
    f.a = (drag.dx * stretch) / L.S;
    M.sway = ((f.x - f.homeX) / L.S) * 0.12;
  }
  function release(e) {
    if (!drag || drag.id !== e.pointerId) return;
    const { f, dx, dy } = drag;
    drag = null;
    if (action) {
      f.kind = 'vine';
      locate(f);
      return;
    }
    if (M.stage === 'visit') {
      if (f === M.meal) eat();
      else say('The bird is looking at the tomato by its feet.');
    } else drop(f, dx, dy);
  }
  function cancelHold() {
    if (!drag) return;
    M.sway = 0;
    drag.f.kind = drag.old;
    locate(drag.f);
    drag = null;
    render();
  }
  function setup() {
    for (const event of ['pointerdown', 'click', 'focusin', 'keydown'])
      garden.addEventListener(event, restartIdleTimer, true);
    garden.addEventListener('pointermove', (e) => {
      if (e.movementX || e.movementY) restartIdleTimer();
    });
    make('vine', 'Shake the tomato plant', touchPlant);
    make('wall', 'Inspect the garden wall', wallTap);
    make('patch', 'Inspect the soil across the wall', touchTarget);
    make('sun', 'Let a few sunny days pass', ripen);
    locations.forEach((p, i) => {
      const el = make('tomato' + i, 'Tomato', () => {
        const f = M.fruits[i];
        if (M.stage === 'visit' && f !== M.meal) say('Try the tomato the bird is looking at.');
        else drop(f);
      });
      el.dataset.drag = 'true';
      el.addEventListener('pointerdown', (e) => startHold(e, i));
      el.addEventListener('pointermove', hold);
      el.addEventListener('pointerup', release);
      el.addEventListener('pointercancel', cancelHold);
      el.addEventListener('lostpointercapture', cancelHold);
    });
    make('bird', 'Call the bird', birdTap);
    $('shoo').onclick = () => {
      if (!drag) shoo();
    };
    $('feed').onclick = () => {
      if (!drag) eat();
    };
    $('again').onclick = reset;
    $('wallPause').onclick = () => setPaused(!paused);
    $('redraw').onclick = redraw;
    $('hint').onclick = hint;
    $('notes').onclick = openNotes;
    $('sound').onclick = () => {
      muted = !sounds.enable(muted);
      $('sound').setAttribute('aria-pressed', String(!muted));
      soundLabel();
      if (!muted) play('bird');
    };
    $('dismiss').onclick = () => notes.close();
    $('return').onclick = () => notes.close();
    notes.addEventListener('click', (e) => {
      if (e.target === notes) notes.close();
    });
    document.addEventListener('keydown', onKeyDown);
  }
  function onKeyDown(e) {
    if (e.key === 'Escape') cancelHold();
  }
  function measureSky() {
    L.skyTop = heading.offsetTop + heading.offsetHeight;
    if (M.decay && L.tall) {
      // Leave room for a wrapped spring caption even during the shorter lines.
      const caption = $('caption');
      const lines = 2 * parseFloat(getComputedStyle(caption).lineHeight);
      L.skyTop += max(0, Math.round(lines) - caption.offsetHeight);
    }
  }
  function render() {
    if (M.stage === 'recap') {
      const bounds = ending.draw(recap, L, M.time, tr);
      if (bounds && recap.dataset.complete === 'true') {
        for (const [key, px] of Object.entries(bounds)) inspect.style[key] = px + 'px';
        inspect.hidden = false;
      }
      return;
    }
    const { X, Y, B, T, top, S, height, wall, patch, sunX, sunY, sunR, flagH } = L;
    const { stage, b } = M;
    if (stage === 'rain' || M.decay) measureSky();
    art.frame($('life'), M, reduced.matches ? 2 : clock);
    if ($('things').hidden) return;
    const hideLabel = stage !== 'start' || !!drag;
    if ($('pencil').hidden !== hideLabel) $('pencil').hidden = hideLabel;
    place('vine', X, Y - height * 0.51, S * 0.97, height, true);
    place('wall', B, (Y + top) / 2, wall * 0.94, Y - top, true);
    place('patch', T, Y - flagH * 0.43, patch * 2.12, flagH * 1.34, true, 'Inspect the soil across the wall');
    place('sun', sunX, sunY, sunR * 2.36, sunR * 2.36, true);
    M.fruits.forEach((f, i) => {
      const label = f.green
        ? 'Unripe tomato'
        : f.kind === 'ground'
          ? M.meal === f && stage === 'visit'
            ? 'Let the bird eat'
            : 'Inspect split tomato'
          : 'Drop ripe tomato';
      place('tomato' + i, f.x, f.y, 2.35 * f.r, 2.35 * f.r, f.kind !== 'eaten', tr(label) + ' ' + (i + 1));
    });
    place(
      'bird',
      b.x,
      b.y - 42 * b.scale,
      117 * b.scale,
      96 * b.scale,
      b.visible && !b.flying,
      stage === 'visit' ? 'Shoo the bird' : 'Call the bird',
    );
  }
  function tick(ms) {
    if (!garden.isConnected) return;
    const dt = min(0.055, (ms - last) / 1000);
    if (
      (ms - last < 1000 / 45 && !action && !drag) ||
      (M.stage === 'recap' && !action) ||
      paused ||
      notes.open ||
      document.hidden ||
      !visible
    ) {
      requestAnimationFrame(tick);
      return;
    }
    last = ms;
    clock += dt;
    advanceIfIdle(dt);
    const need = action || drag || shaking || M.sunPulse || M.fx.length || M.b.chirp;
    if (!reduced.matches || need) {
      if (action) {
        const a = action;
        a.at += dt;
        a.update(min(1, a.at / a.duration));
        if (a.at >= a.duration) {
          action = null;
          a.complete();
        }
      }
      if (M.stage === 'recap') {
        if (action) render();
        requestAnimationFrame(tick);
        return;
      }
      M.b.chirp = clock < blinkUntil;
      M.sunPulse = max(0, M.sunPulse - dt * 1.75);
      shaking = max(0, shaking - dt);
      if (!drag) M.sway = reduced.matches ? 0 : sin(shaking * 32) * shaking * 0.041;
      M.fruits.forEach((f) => {
        if (f.kind === 'vine') {
          locate(f);
          if (!reduced.matches) f.a = sin(clock * 1.75 + f.i) * 0.049 + M.sway * 2.9;
          if (hovered === 'tomato' + f.i && !drag && !reduced.matches) f.y -= 2.4;
        }
      });
      for (const p of M.fx) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += dt * 460 * L.U;
        p.life -= dt;
      }
      M.fx = M.fx.filter((p) => p.life > 0 && p.y < L.Y + 3);
      render();
    }
    requestAnimationFrame(tick);
  }
  function openNotes() {
    cancelHold();
    const end = progress === 3;
    document.querySelector('.byline').lastChild.nodeValue =
      ' ' + tr(end ? 'How life solves problems' : 'Field notes');
    const aging = M.stage === 'senescing' || M.stage === 'withering';
    const leafNote = tr(
      '<p>An aging leaf makes less sugar as photosynthesis slows. Its green chlorophyll breaks down, revealing yellow pigments. The plant recycles nitrogen from old leaf proteins into young leaves.</p>',
    );
    const soil = tr(
      '<p>Microbes break down the old plant. Some of its nitrogen becomes nitrate (gold dots). Water can carry it under the wall.</p><p>Tomato roots can also absorb glycine (green pairs), an amino acid in the soil nearby.</p>',
    );
    const entry = [
      [
        'What’s inside a tomato?',
        '<p>Cut through the soft flesh of a cherry tomato and you’ll find pale seeds, each tucked into a little pocket of gel.</p><p>From the end of a branch, how far can one get?</p>',
      ],
      [
        'Did the seed survive?',
        '<p>The bird swallowed a mouthful of fruit. Its gut can break down the soft part while some seeds pass through intact.</p><p>The question now is where the bird will be when that happens.</p>',
      ],
      aging
        ? [
            'Why turn yellow?',
            leafNote +
              tr(
                '<p>A tomato can keep growing in a warm climate. Here, a hard frost kills the plant. The seed survives the winter.</p>',
              ),
          ]
        : [
            'What happens to the old plant?',
            tr(
              '<p>A seed in a fallen tomato can sprout beside the parent plant. The bird carries another seed over the wall. Both start growing on stored food.</p>',
            ) + soil,
          ],
      [
        'From seed to seed',
        zh
          ? '<p>一粒种子靠储存的养分发芽。根往下扎，嫩芽向光生长。植物还能感知振动、气味、养分和触碰。</p><p>花谢后，幼果里的细胞先分裂，再吸水膨大。叶片制造的糖，一部分运到了果实里。这正是我在温室里研究的问题。</p><p>落果里的种子也能在母株旁发芽。小鸟吃掉果肉，把另一粒种子带到墙的另一边。</p>' +
            leafNote +
            soil +
            '<p>读到达尔文写樱桃和草莓的这段话时，我想到了番茄。</p><blockquote>“这种美不过是给鸟兽引路，好让它们吃下果实，把裹着粪肥的种子传到别处。”</blockquote>'
          : '<p>A seed spends its stored food on a root and a shoot. The root grows down. The shoot bends toward light. Plants also sense vibrations, scents, nutrients and touch.</p><p>As a flower sets fruit, cells divide and then swell with water. In the greenhouse, I study how sugar gets from a leaf to a tomato.</p><p>A seed in a fallen tomato can sprout beside the parent plant. The bird gives another seed a chance to grow beyond the wall.</p>' +
            leafNote +
            soil +
            '<p>This passage about cherries and strawberries made me think of tomatoes.</p><blockquote>“But this beauty serves merely as a guide to birds and beasts, in order that the fruit may be devoured and the manured seeds disseminated…”</blockquote>',
      ],
    ][progress];
    $('note-title').textContent = tr(entry[0]);
    $('copy').innerHTML = tr(entry[1]);
    if (end) {
      const source = document.createElement('p'),
        link = document.createElement('a');
      source.className = 'source';
      link.href =
        'https://darwin-online.org.uk/converted/published/1876_Origin_F401/1876_Origin_F401.html#:~:text=But%20this%20beauty%20serves%20merely%20as%20a%20guide%20to%20birds%20and%20beasts';
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = zh
        ? '达尔文《物种起源》第六章，第 161 页（译文）↗'
        : 'Charles Darwin, The Origin of Species, ch. VI, p. 161 ↗';
      source.append(link);
      $('copy').append(source);
    }
    $('return').textContent = tr(M.stage === 'recap' ? 'Back to the drawing' : 'Back to the garden');
    art.diagram($('drawing'), progress, aging);
    if (!notes.open) notes.showModal();
    notes.scrollTop = 0;
  }
  const translation = new MutationObserver(language);
  const viewport = new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio >= 0.35;
    if (!visible) {
      sounds.reset();
      cancelHold();
    }
  }, { threshold: [0, 0.35] });
  const resize = new ResizeObserver(() => {
    if (garden.clientWidth !== L.W || garden.clientHeight !== L.H) layout();
  });
  async function init() {
    setup();
    layout();
    reset();
    language();
    $('sound').setAttribute('aria-pressed', String(!muted));
    if (endingPreview) showEnding();
    else if (seasonPreview) previewSeason();
    else if (arriving) garden.classList.add('arriving');
    document.fonts.ready.then(() => {
      if (garden.isConnected && M.stage === 'recap') render();
    });
    if (window.frameElement)
      translation.observe(window.frameElement.ownerDocument.documentElement, {
        attributes: true,
        attributeFilter: ['lang'],
      });
    viewport.observe(garden);
    resize.observe(garden);
    requestAnimationFrame(tick);
  }
  init().catch((e) => {
    console.error(e);
    $('fault').textContent = tr($('fault').textContent);
    $('fault').hidden = false;
  });
};
