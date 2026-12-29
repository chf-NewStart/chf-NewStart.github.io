(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const lab = $('experiment'),
    soil = $('soil'),
    turnLeft = $('turnLeft'),
    turnRight = $('turnRight'),
    sun = $('sun'),
    board = $('board'),
    notes = $('detail');
  const { PI, sin, cos, atan2, min, max, hypot, abs } = Math;
  const wrap = (a) => atan2(sin(a), cos(a));
  const rad = PI / 180;
  const soilStep = 15 * rad;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const host = window.frameElement?.ownerDocument;
  const device = host?.defaultView || window;
  const audio = window.gardenSounds;
  const query = new URLSearchParams(location.search);
  const parentQuery = new URLSearchParams(host?.location.search);
  const option = (name) => query.get(name) || parentQuery.get(name);
  const initial = option('experiment');
  // Previously shared homepage links for wall and season start at the seed.
  // Keep the standalone chapter links and explicit previews for testing.
  const preview = query.get('experiment') || parentQuery.get('preview');
  const previewEnding = option('ending') === '1';
  const touch = navigator.maxTouchPoints > 0 || matchMedia('(pointer:coarse)').matches;
  const fruitStages = {
    division: ['Cell division', 'A new wall forms. One cell becomes two.'],
    expansion: ['Cell expansion', 'The same cells take in water and swell.'],
    ripening: ['Ripening', 'Slide through time. As the green fades, red pigment builds up.'],
  };
  const divide = $('divide'),
    water = $('water'),
    ripen = $('ripen');
  // Each drawing is an example from a particular experiment. Keep the
  // species and the observation together when the host changes language.
  const senses = {
    hear: {
      title: 'Can it hear?',
      action: 'Let the caterpillar chew',
      text: 'In thale cress, vibrations from chewing can prime chemical defences.',
      url: 'https://pubmed.ncbi.nlm.nih.gov/24985883/',
    },
    smell: {
      title: 'Can it smell?',
      action: 'Release scent from a damaged leaf',
      text: 'Tomato leaves can turn a bitten neighbour’s scent into a defence.',
      url: 'https://pubmed.ncbi.nlm.nih.gov/24778218/',
    },
    taste: {
      title: 'Can it taste?',
      action: 'Add nitrate to the soil',
      text: 'Roots sense dissolved nitrate. Side roots can grow longer in rich patches.',
      url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC26916/',
    },
    feel: {
      title: 'Can it feel?',
      action: 'Put a stone in the way',
      text: 'The root cap senses pressure. The tip follows the stone’s edge.',
      url: 'https://pubmed.ncbi.nlm.nih.gov/12581302/',
    },
  };
  const dict = {
    Watch: '看一看',
    'Play or watch': '试一试，或看下去',
    'Your turn': '轮到你了',
    Exploring: '自由探索',
    'Resuming…': '即将继续…',
    Paused: '已暂停',
    'tap a white dot': '点一下白点',
    'Where will it grow?': '根会长到哪里？',
    'Turn the soil. Tap your guess.': '转动土壤，点一下你猜的位置。',
    'Tap where the root tip will end.': '猜猜根尖会长到哪儿，点一下。',
    'Turn left 15 degrees': '向左转动十五度',
    'Turn right 15 degrees': '向右转动十五度',
    'Mark your guess. Use arrow keys to aim and Enter to confirm.':
      '标出你猜的位置。用方向键移动，按回车键确认。',
    'Your guess is marked in white.': '白色的叉是你猜的位置。',
    'Try again': '再试一次',
    'Spot on!': '猜中了！',
    'So close!': '差一点！',
    'The root already points in the direction of gravity, so it grows straight down.':
      '根尖已经朝着重力的方向，所以根会一直向下长。',
    Gravitropism: '向重力性',
    'Game controls': '游戏控制',
    'Turn sound on': '开启声音',
    'Mute sounds': '静音',
    'Start over': '重新开始',
    'Use tilt': '用手机倾斜',
    'Tilt on': '感应已开',
    'The Life of a Tomato': '一株番茄的一生',
    Summer: '夏天',
    'Spring rain. The root comes first.': '春雨过后，最先长出的是根。',
    'This tomato is ready to pick.': '这颗番茄可以摘了。',
    'New leaves unfold.': '新叶展开了。',
    'Can you spot the flowers?': '找到花了吗？',
    'Where a flower was, a tomato grows.': '花开过的地方，结出了番茄。',
    'Cell division': '细胞分裂',
    'A new wall forms. One cell becomes two.': '一道新的细胞壁形成了，一个细胞分成两个。',
    'Cell expansion': '细胞膨大',
    'The same cells take in water and swell.': '刚才那些细胞吸了水，慢慢胀大。',
    Ripening: '果实成熟',
    'Slide through time. As the green fades, red pigment builds up.':
      '滑动时间轴。绿色渐渐褪去，红色色素逐渐积累。',
    'tap a cell': '点点细胞',
    'drag me': '拖动水滴',
    'more cells': '细胞更多了',
    'bigger cells': '细胞更大了',
    'Divide a cell': '让细胞分裂',
    'Add a drop of water': '加一滴水',
    'Ripening time': '成熟进度',
    Green: '绿色',
    Yellow: '黄色',
    Red: '红色',
    Pause: '暂停',
    Resume: '继续',
    'Look closer': '放大看看',
    'Follow the shoot': '看看嫩芽',
    'Move the sun': '移动太阳',
    'Read the study': '查看原文',
    'What else can it sense?': '它还能感知什么？',
    'Drag the sun or tap a sketch.': '拖动太阳，或点一点图案。',
    'Can it hear?': '它听得见吗？',
    'Can it smell?': '它闻得到吗？',
    'Can it taste?': '它尝得出吗？',
    'Can it feel?': '它有触觉吗？',
    'Can it see?': '它看得见吗？',
    'drag sun': '拖动太阳',
    'Light comes from above. The shoot grows straight up.': '光从正上方照下来，嫩芽直直地向上生长。',
    'hear?': '听？',
    'smell?': '闻？',
    'taste?': '尝？',
    'feel?': '摸？',
    'Let the caterpillar chew': '让毛毛虫咬叶子',
    'Release scent from a damaged leaf': '让受伤的叶片散发气味',
    'Add nitrate to the soil': '在土里加入硝酸盐',
    'Put a stone in the way': '放块石头挡住根',
    'In thale cress, vibrations from chewing can prime chemical defences.':
      '毛毛虫啃叶时的振动能让拟南芥提前为化学防御做准备。',
    'Tomato leaves can turn a bitten neighbour’s scent into a defence.':
      '番茄叶能把邻株被啃后释放的气味分子转化成防虫物质。',
    'Roots sense dissolved nitrate. Side roots can grow longer in rich patches.':
      '根能感知溶在水里的硝酸盐。硝酸盐多的地方，侧根能长得更长。',
    'The root cap senses pressure. The tip follows the stone’s edge.':
      '根冠感受到压力，根尖就沿着石头的边缘生长。',
    'Drag the sun left or right. Watch the shoot follow the light.': '左右拖动太阳，看看嫩芽怎样向光生长。',
    Phototropism: '向光性',
    'shaded side': '背光面',
    'The shoot senses blue light. Cells on the shaded side stretch more, bending it toward the sun.':
      '嫩芽能感知蓝光。背光一侧的细胞伸长得更多，嫩芽就向着太阳弯了过去。',
    'Phototropins detect blue light. Auxin (red dots) builds up on the shaded side of the shoot. Here it helps cells stretch. In a root, extra auxin slows them down.':
      '向光素能感知蓝光。更多生长素（红点）聚集在嫩芽的背光面，促进那一侧的细胞伸长。还记得刚才转过的根吗？在根里，更多的生长素反而会减缓细胞伸长。',
    'root tip': '根尖',
    gravity: '重力',
    'new growth': '新长出的根',
    longer: '伸长更多',
    shorter: '伸长较少',
    Close: '关闭',
    'Hold your phone upright.': '请竖起手机。',
    'Turn your phone sideways.': '把手机转向一侧。',
    'Hold it there…': '保持这个角度……',
    'Watch the tip…': '看看根尖……',
    'A few hours pass…': '几小时过去了……',
    'Tilt is off. Tap your guess.': '未开启感应。点一下你猜的位置。',
    'The tip senses gravity. The upper side grows faster, bending the root down.':
      '根尖感受到重力。根的上侧伸长得更快，于是根向下弯。',
    'Tiny starch grains settle in the root cap. More auxin reaches the lower side, where it slows cell elongation. The upper side keeps stretching.':
      '根冠里的小淀粉粒沉向下方。更多生长素移到根的下侧，让那里的细胞伸长得慢一些。上侧的细胞则继续伸长。',
    'OpenStax · Plant sensory systems': 'OpenStax · 植物的感知系统',
  };
  let zh = false,
    muted = true,
    listening = false,
    unavailable = false,
    timer,
    permission = 0;
  const tr = (text) => (zh && dict[text]) || text;
  let stage,
    L,
    visible = false,
    paused = false,
    status = '',
    motionBase = null,
    settle,
    lastAngle = 0;
  let anim,
    frame = 0,
    last = 0;
  const state = {};
  let sunDrag;
  const pace = $('pace');
  const ink = pace.querySelector('.ink');
  const quietSeconds = 0.95,
    inkSeconds = 0.55;
  const canSteer = () => ['light', 'reaching', 'lit'].includes(stage) && !lab.classList.contains('erasing');
  let remaining = 0;
  const fingers = new Set();
  function showPace() {
    const canPlay =
      stage === 'ready' ||
      canSteer() ||
      stage === 'division' ||
      stage === 'ripening' ||
      (stage === 'expansion' && state.fruit.target < 1);
    let key = 'watch',
      label = 'Watch';
    if (paused) {
      key = 'paused';
      label = 'Paused';
    } else if (listening) {
      key = 'turn';
      label = 'Your turn';
    } else if (remaining > 0 && remaining <= inkSeconds) {
      key = 'resume';
      label = 'Resuming…';
      ink.style.setProperty('--progress', 1 - remaining / inkSeconds);
    } else if (canPlay) {
      key = remaining > 0 ? 'explore' : 'play';
      label = remaining > 0 ? 'Exploring' : 'Play or watch';
    }
    if (pace.dataset.state !== key) pace.dataset.state = key;
    if (pace.firstElementChild.textContent !== tr(label)) pace.firstElementChild.textContent = tr(label);
  }
  function interacted() {
    remaining = quietSeconds + inkSeconds;
    showPace();
  }
  const inShoot = () =>
    ['rising', 'light', 'reaching', 'lit', 'vine', 'returning'].includes(stage) || !!fruitStages[stage];
  const limit = (x) => min(1, max(0, x));
  const smooth = (x) => x * x * (3 - 2 * x);
  function say(line) {
    status = line;
    $('prompt').textContent = tr(line);
  }
  const overhead = (sun) => abs(sun) < 0.1;
  function lightLine() {
    return overhead(state.sun)
      ? 'Light comes from above. The shoot grows straight up.'
      : 'The shoot senses blue light. Cells on the shaded side stretch more, bending it toward the sun.';
  }
  function moveSun(position) {
    const changed = overhead(position) !== overhead(state.sun);
    state.sun = position;
    if (changed && stage === 'lit') $('explanation').textContent = tr(lightLine());
  }
  function controls() {
    showPace();
    const shoot = inShoot(),
      fruit = fruitStages[stage],
      lit = stage === 'lit',
      exploring = stage === 'light',
      sense = senses[state.sense],
      end = stage === 'explained' || lit,
      ready = stage === 'ready';
    lab.dataset.part = shoot ? 'shoot' : 'root';
    const question = fruit
      ? fruit[0]
      : stage === 'seed'
        ? 'The Life of a Tomato'
        : stage === 'vine' || stage === 'returning'
          ? 'Summer'
          : shoot
            ? lit || stage === 'reaching'
              ? 'Can it see?'
              : sense?.title || 'What else can it sense?'
            : 'Where will it grow?';
    document.title = tr(question);
    if (window.frameElement) window.frameElement.title = document.title;
    $('title').textContent = end ? tr(lit ? 'Phototropism' : 'Gravitropism') : document.title;
    $('name').textContent = tr(lit ? 'Phototropism' : 'Gravitropism');
    $('detailText').textContent = tr(
      lit
        ? 'Phototropins detect blue light. Auxin (red dots) builds up on the shaded side of the shoot. Here it helps cells stretch. In a root, extra auxin slows them down.'
        : 'Tiny starch grains settle in the root cap. More auxin reaches the lower side, where it slows cell elongation. The upper side keeps stretching.',
    );
    let line = 'The tip senses gravity. The upper side grows faster, bending the root down.';
    if (stage === 'explained' && abs(state.bend) < rad)
      line = 'The root already points in the direction of gravity, so it grows straight down.';
    else if (fruit) line = stage === 'ripening' ? ripeningLine(state.fruit.ripe) : fruit[1];
    else if (stage === 'vine' || stage === 'returning') line = harvestLine();
    else if (lit) line = lightLine();
    else if (stage === 'reaching') line = 'Drag the sun left or right. Watch the shoot follow the light.';
    else if (shoot) line = sense?.text || 'Drag the sun or tap a sketch.';
    const feedback = stage === 'explained' ? state.feedback : '';
    $('explanation').textContent = feedback ? tr(feedback) + (zh ? '' : ' ') + tr(line) : tr(line);
    $('explanation').hidden = !end && !shoot;
    $('prompt').hidden = end || shoot;
    $('study').hidden = !fruit && (!exploring || !sense);
    if (fruit) $('study').href = 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6895250/';
    else if (sense) $('study').href = sense.url;
    divide.hidden = stage !== 'division';
    water.hidden = stage !== 'expansion';
    ripen.hidden = stage !== 'ripening';
    divide.disabled = ripen.disabled = paused;
    water.disabled = paused || state.fruit.target === 1;
    if (stage === 'ripening') showColour(state.fruit.ripe);
    $('senses').hidden = !exploring;
    sun.hidden = !canSteer();
    for (const id of Object.keys(senses)) $(id).setAttribute('aria-pressed', String(state.sense === id));
    $('closer').hidden = !end;
    $('motion').hidden = !ready || !touch || unavailable;
    $('motion').setAttribute('aria-pressed', String(listening));
    $('motion').querySelector('span').textContent = tr(listening ? 'Tilt on' : 'Use tilt');
    turnLeft.hidden = turnRight.hidden = !ready || listening;
    $('retry').hidden = stage !== 'explained';
    soil.hidden = shoot || stage === 'seed';
    soil.disabled = paused || listening || (!ready && !end);
    sun.disabled = paused;
    $('motion').disabled = turnLeft.disabled = turnRight.disabled = $('retry').disabled = paused;
    $('autoplay').setAttribute('aria-pressed', String(paused));
    $('autoplay').querySelector('span').textContent = tr(paused ? 'Resume' : 'Pause');
    soil.setAttribute(
      'aria-label',
      tr(end ? 'Follow the shoot' : 'Mark your guess. Use arrow keys to aim and Enter to confirm.'),
    );
    soil.setAttribute('aria-describedby', end ? 'explanation' : 'prompt');
  }
  function phase(name) {
    stage = state.phase = lab.dataset.phase = name;
    controls();
  }
  function language() {
    zh = host
      ? host.documentElement.lang.startsWith('zh')
      : new URLSearchParams(location.search).get('lang') === 'zh';
    document.documentElement.lang = zh ? 'zh-CN' : 'en';
    for (const [id, str] of [
      ['closer', 'Look closer'],
      ['retry', 'Try again'],
      ['study', 'Read the study'],
    ]) {
      $(id).querySelector('span').textContent = tr(str);
    }
    $('source').textContent = tr('OpenStax · Plant sensory systems');
    turnLeft.setAttribute('aria-label', tr('Turn left 15 degrees'));
    turnRight.setAttribute('aria-label', tr('Turn right 15 degrees'));
    sun.setAttribute('aria-label', tr('Move the sun'));
    divide.setAttribute('aria-label', tr('Divide a cell'));
    water.setAttribute('aria-label', tr('Add a drop of water'));
    ripen.setAttribute('aria-label', tr('Ripening time'));
    for (const [id, data] of Object.entries(senses)) $(id).setAttribute('aria-label', tr(data.action));
    document.querySelector('nav').setAttribute('aria-label', tr('Game controls'));
    $('dismiss').setAttribute('aria-label', tr('Close'));
    $('reset').setAttribute('aria-label', tr('Start over'));
    soundLabel();
    controls();
    say(status);
    layout();
    if (notes.open) RootDrawing.cells($('cells'), 1, tr, stage === 'lit');
  }
  function soundLabel() {
    $('sound').setAttribute('aria-label', tr(muted ? 'Turn sound on' : 'Mute sounds'));
    $('sound').setAttribute('aria-pressed', String(!muted));
  }
  function sampleBox() {
    // Slide the sample into the margin as the explanation is written.
    // Rotation of the viewport cancels this small layout transition.
    const start = state.from;
    if (start && (L.W !== start.W || L.H !== start.H)) state.from = null;
    const t = stage === 'rising' ? (state.lift - 0.08) / 0.52 : state.reveal / 0.57;
    if (state.from && t < 1) {
      const amount = smooth(limit(t));
      const box = { ...L };
      for (const prop of ['x', 'y', 'r']) box[prop] = start[prop] + (L[prop] - start[prop]) * amount;
      return box;
    }
    return L;
  }
  function draw() {
    if (!L) return;
    const tip = RootDrawing.frame(board, sampleBox(), state, tr);
    if (!sun.hidden) {
      sun.style.setProperty('--sun-x', L.span * state.sun + 'px');
      sun.style.setProperty('--sun-y', 27 * (L.r / 125) * state.sun ** 2 * (1 - state.reach) + 'px');
    }
    // Compare against the final point of the actual stroke, in soil radii.
    if (tip && stage === 'growing' && state.growth === 1 && state.guess) {
      const miss = hypot(tip.x - state.guess.x, tip.y - state.guess.y);
      state.feedback = miss <= 0.14 ? 'Spot on!' : miss <= 0.32 ? 'So close!' : '';
    }
  }
  function target(node, x, y, width, height) {
    node.style.cssText = 'left:' + x + 'px;top:' + y + 'px;width:' + width + 'px;height:' + height + 'px';
  }
  function layout() {
    const W = lab.clientWidth,
      H = lab.clientHeight;
    if (!W || !H) return;
    const d = min(2.5, max(1.5, devicePixelRatio || 1), Math.sqrt(4700000 / (W * H)));
    if (board.width !== Math.round(W * d) || board.height !== Math.round(H * d)) {
      board.width = Math.round(W * d);
      board.height = Math.round(H * d);
    }
    const shoot = inShoot(),
      end = stage === 'explained' || shoot;
    const compact = H <= 430 && W > H && end;
    const wide = W > H * 1.34 && !compact;
    const top =
      document.querySelector('.heading').getBoundingClientRect().bottom +
      (end ? min(H * 0.054, 29) : max(10, H * 0.026));
    let bottom = document.querySelector('footer').getBoundingClientRect().top - 8;
    const lineHeight = parseFloat(getComputedStyle($('explanation')).lineHeight);
    const fruitBottom = compact ? bottom : bottom - lineHeight * 2 - 5;
    if (end) {
      // Leave enough room for each observation so the drawings stay put
      // as the player switches between them.
      const lines = fruitStages[stage] ? 2 : W < 360 ? 4 : W < 660 ? 3 : 2;
      const reserve = shoot ? lineHeight * lines : 0;
      const height = max(reserve, $('explanation').getBoundingClientRect().height);
      $('explanation').style.top = (compact ? (bottom + top) * 0.5 : bottom - height * 0.5) + 'px';
      if (!compact) bottom -= height + (shoot ? 5 : wide ? max(10, H * 0.02) : max(27, H * 0.06));
    }
    const mid = (top + bottom) * 0.5;
    if (shoot) {
      const x = W * (compact ? 0.3 : 0.5);
      const k = min((bottom - top) / 392, x / 163, 1.8);
      const y = mid + 86 * k;
      const size = max(0.79, min(k * 1.16, 1.55));
      const span = min(x - 43 * size, 211 * size);
      const sky = -244 * k;
      const nodes = {
        hear: [-span, -154 * k],
        smell: [span, -154 * k],
        taste: [-span, 20 * k],
        feel: [span, 20 * k],
      };
      L = { W, H, d, x, y, r: k * 125, wide, compact, size, span, sky, nodes };
      if (stage === 'vine' || stage === 'returning' || fruitStages[stage]) {
        L.garden = GardenLayout.measure(W, H);
        L.crop = GardenLayout.crop(L.garden);
        const box = FruitDrawing.measure(x, top, fruitBottom, W, compact);
        L.fruit = box;
        const diameter = FruitDrawing.radius(box, state.fruit) * 2;
        target(divide, x, box.y, diameter, diameter);
        target(water, box.ux - 56 * box.unit, box.uy, 58, 56);
        target(ripen, box.ux, box.uy, box.width, 48);
      }
      target(sun, x, y + sky + 13 * size, 2 * (span + 33 * size), 110 * max(0.62, k));
      for (const [id, [dx, dy]] of Object.entries(nodes))
        target($(id), x + dx, y + dy + 11 * size, 85 * size, 80 * size);
    } else {
      const x = compact ? W * 0.232 : W * 0.5;
      const r = max(41, min((bottom - top) * 0.446, (compact ? 0.185 : wide ? 0.239 : 0.378) * W, 315));
      L = { W, H, d, x, y: mid, r, wide, compact };
      target(soil, x, mid, r * 2, r * 2);
      // Keep both thumb targets outside the area that accepts a guess.
      const size = min(78, max(52, r * 0.44));
      const dx = min(x - size / 2 - 7, r + size * 0.64);
      const dy = max(r * 0.51, Math.sqrt((r + size * 0.72) ** 2 - dx ** 2));
      target(turnLeft, x - dx, mid - dy, size, size);
      target(turnRight, x + dx, mid - dy, size, size);
    }
    draw();
  }
  // One visible, unpaused clock. A gesture gets an immediate response.
  // Only the next automatic action waits for the visitor to finish.
  function run(seconds, update, done, motion = true) {
    anim = { duration: motion && reduced.matches ? 0.04 : seconds, elapsed: 0, update, done };
    startFrame();
    return anim;
  }
  function hold(seconds, done) {
    run(seconds, null, done, false).automatic = true;
  }
  function afterExploring(done) {
    hold(0, done);
  }
  function stopped() {
    return (
      paused ||
      !visible ||
      document.hidden ||
      notes.open ||
      fingers.size ||
      sunDrag != null ||
      state.fruit?.drag ||
      state.scrubbing
    );
  }
  function startFrame() {
    if (anim && !frame && !stopped()) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }
  function tick(now) {
    frame = 0;
    if (!anim || stopped()) return;
    const a = anim;
    const dt = max(0, min(0.07, (now - last) / 1000));
    last = now;
    if (remaining > 0) {
      remaining = max(0, remaining - dt);
      if (remaining <= inkSeconds) showPace();
    }
    const waiting = a.automatic && remaining > 0;
    if (!waiting) a.elapsed += dt;
    const t = a.duration ? limit(a.elapsed / a.duration) : 1;
    if (a.update) {
      if (a.update(t, dt, waiting) !== false) draw();
      if (anim !== a) return;
    }
    if (!waiting && t === 1) {
      anim = null;
      a.done?.();
    } else frame = requestAnimationFrame(tick);
  }
  function cancel() {
    remaining = 0;
    fingers.clear();
    cancelAnimationFrame(frame);
    frame = 0;
    anim = null;
    sunDrag = null;
    stopMotion();
  }
  function ready(line = 'Turn the soil. Tap your guess.') {
    state.turns = 0;
    state.cursor = null;
    phase('ready');
    say(line);
    layout();
    // Show a few small turns for spectators. Any input takes over this clock.
    hold(2.4, () => turnSoil(1, 4));
  }
  function seedFrame(t) {
    // Rain, underline and spectators all pause with the seed.
    state.germination = reduced.matches ? Math.floor(t * 3) / 3 : (t - 0.16) / 0.84;
    lab.style.setProperty('--seed-line', reduced.matches ? 1 : smooth(limit(t / 0.2)));
    lab.style.setProperty('--seed-ink', reduced.matches ? 1 : 1 - smooth(limit((t - 0.88) / 0.12)));
  }
  function reset(start = 'seed') {
    cancel();
    lab.classList.remove('erasing');
    audio.reset();
    if (notes.open) notes.close();
    paused = false;
    Object.assign(state, {
      from: null,
      germination: 1,
      age: 0,
      zoom: 0,
      scrubbing: false,
      fruit: FruitDrawing.create(),
      rotation: 0,
      guess: null,
      feedback: '',
      gravity: 0,
      growth: 0,
      bend: 0,
      reveal: 0,
      lift: 0,
      erase: 0,
      fade: 0,
      sun: 0,
      reach: 0,
      sense: '',
      response: 0,
    });
    if (start === 'gravity') return ready();
    if (start === 'fruit') {
      state.zoom = 1;
      return division();
    }
    if (start === 'senses') {
      Object.assign(state, { bend: -PI / 2, growth: 1, lift: 1 });
      return explore();
    }
    // Let the first shower reach the seed before the root starts growing.
    seedFrame(0);
    phase('seed');
    say('Spring rain. The root comes first.');
    layout();
    run(2.65, seedFrame, ready, false);
  }
  // Freeze a stable reading for the time-lapse, then level the drawing
  // for reading without changing the angle between the seed and the root.
  function begin(target, gravity = 0, phone = false) {
    if (stage !== 'ready') return;
    stopMotion();
    const turnAngle = wrap(target - gravity);
    const returnAngle = gravity;
    state.bend = -turnAngle;
    const start = state.rotation,
      delta = wrap(target - start);
    phase('pause');
    say(phone ? 'Hold it there…' : state.guess ? 'Your guess is marked in white.' : 'Watch the tip…');
    audio.play('rustle');
    draw();
    run(
      state.guess || phone ? 0.38 : 0.5,
      (t) => {
        state.rotation = start + delta * smooth(limit(t * 2.8));
      },
      () => {
        phase('growing');
        say('A few hours pass…');
        audio.play('sprout');
        run(
          state.guess || phone ? 1.35 : 1.85,
          (t) => {
            state.growth = smooth(limit(t * 1.12));
          },
          () => {
            run(
              returnAngle ? 0.55 : 0.04,
              (t) => {
                state.gravity = returnAngle * (1 - smooth(t));
                state.rotation = turnAngle + state.gravity;
              },
              () => {
                state.from = reduced.matches ? null : L;
                phase('explained');
                layout();
                audio.play('write');
                run(
                  state.guess || phone ? 0.5 : 0.65,
                  (t) => {
                    state.reveal = t;
                  },
                  () => {
                    if (!state.guess && !phone) return hold(3, followShoot);
                    // Start the reading interval when the explanation is visible.
                    interacted();
                    afterExploring(followShoot);
                  },
                );
              },
            );
          },
        );
      },
    );
  }
  function turnSoil(dir, demo = 0) {
    if (stage !== 'ready' || paused || listening) return;
    stopMotion();
    // Accumulate requested turns, including taps that arrive mid-stroke.
    const start = state.rotation;
    state.turns += dir;
    const target = state.turns * soilStep;
    if (!demo) {
      interacted();
      audio.play('tap');
    }
    say('Tap where the root tip will end.');
    run(
      0.24,
      (t) => (state.rotation = start + (target - start) * smooth(t)),
      () => {
        if (demo > 1) hold(0.18, () => turnSoil(dir, demo - 1));
        else if (demo) hold(1.25, () => begin(target));
        else afterExploring(() => begin(target));
      },
    );
  }
  // Take the annotations off the board without clearing the drawing.
  function eraseNotes(then) {
    if (reduced.matches) return then();
    lab.style.removeProperty('--last-ink');
    lab.classList.add('erasing');
    run(
      0.18,
      (t) => {
        state.erase = smooth(t);
        lab.style.setProperty('--last-ink', 1 - state.erase);
      },
      () => {
        lab.classList.remove('erasing');
        state.erase = 0;
        then();
      },
    );
  }
  function followShoot() {
    if (stage !== 'explained' || lab.classList.contains('erasing')) return;
    remaining = 0;
    showPace();
    const focusSun = soil.matches(':focus-visible');
    eraseNotes(() => {
      const { rotation } = state;
      state.from = sampleBox();
      lab.style.setProperty('--written', '0%');
      lab.style.setProperty('--caption', 0);
      phase('rising');
      layout();
      audio.play('rustle');
      run(
        1.55,
        (t) => {
          if (state.lift < 0.63 && t >= 0.63 && !reduced.matches) audio.play('write');
          state.rotation = rotation * (1 - smooth(limit(t / 0.53)));
          state.lift = t;
          lab.style.setProperty('--written', smooth(limit((t - 0.39) / 0.37)) * 100 + '%');
          lab.style.setProperty('--caption', smooth(limit((t - 0.76) / 0.24)));
        },
        () => {
          explore();
          if (focusSun) sun.focus({ preventScroll: true });
        },
      );
    });
  }
  function explore() {
    state.from = null;
    state.unseen = new Set(Object.keys(senses));
    phase('light');
    layout();
    hold(1.1, nextSense);
  }
  function nextSense() {
    // Tapping a sketch takes it out of the automatic sequence.
    const [id] = state.unseen;
    if (id) observe(id, true);
    else reach(-1, true);
  }
  function observe(id, automatic = false) {
    if (stage !== 'light' || sunDrag != null) return;
    if (!automatic) interacted();
    state.unseen.delete(id);
    state.sense = id;
    state.response = paused ? 1 : 0;
    controls();
    layout();
    if (paused) return afterExploring(nextSense);
    audio.play({ hear: 'peck', smell: 'rustle', feel: 'thump', taste: 'water' }[id]);
    const sketch = run(
      1.55,
      (t) => (state.response = t),
      () => {
        // Reduced motion shortens the drawing but leaves the same reading time.
        if (automatic) hold(3 - sketch.duration, nextSense);
        else afterExploring(nextSense);
      },
    );
  }
  for (const id of Object.keys(senses)) $(id).onclick = () => observe(id);
  function reach(dir, automatic = false) {
    if (!canSteer() || paused || sunDrag) return;
    const from = state.sun,
      fade = state.fade,
      growth = state.reach;
    remaining = 0;
    if (stage === 'light') {
      phase('reaching');
      layout();
      audio.play('rustle');
    } else showPace();
    function settled() {
      layout();
      const next = () => eraseNotes(growVine);
      if (automatic) return hold(3.3, next);
      interacted();
      afterExploring(next);
    }
    // A second gesture steers the existing shoot. Preserve every bit of
    // growth already drawn, even if the first turn was still in progress.
    run(
      automatic ? 0.52 : max(0.04, 0.32 * (1 - fade), 0.16 * abs(dir - from)),
      (t) => {
        moveSun(from + (dir - from) * smooth(t));
        state.fade = fade + (1 - fade) * smooth(t);
      },
      () => {
        if (stage === 'lit') return settled();
        state.sense = '';
        if (!growth) audio.play('sprout');
        run(
          1.7 * (1 - growth),
          (t) => (state.reach = growth + (1 - growth) * smooth(t)),
          () => {
            phase('lit');
            audio.play('write');
            settled();
          },
        );
      },
    );
  }
  function harvestLine() {
    if (state.age < 0.42) return 'New leaves unfold.';
    if (state.age < 0.59) return 'Can you spot the flowers?';
    return 'Where a flower was, a tomato grows.';
  }
  function growVine() {
    lab.style.removeProperty('--season-ink');
    phase('vine');
    layout();
    audio.play('sprout');
    run(
      5.1,
      (t) => {
        const prev = harvestLine();
        // With reduced motion, hold a few still drawings for the same reading time.
        state.age = reduced.matches ? (t < 0.58 ? 0.37 : t < 0.85 ? 0.55 : 0.627) : min(0.627, t * 0.71);
        if (harvestLine() !== prev) {
          $('explanation').textContent = tr(harvestLine());
          audio.play('rustle');
        }
      },
      () =>
        run(
          0.8,
          (t) => {
            state.zoom = smooth(t);
            lab.style.setProperty('--season-ink', 1 - state.zoom);
          },
          division,
        ),
      false,
    );
  }
  // Taps and drops can get ahead of the time-lapse. The clock only fills
  // in what the visitor left untouched, and waits while a gesture is held.
  function division() {
    phase('division');
    layout();
    const f = state.fruit;
    const order = [7, 2, 5, 9, 4, 1, 6, 3, 8, 0];
    // Keep handling taps through the last beat, even if every original
    // cell has already split. A player can still divide any daughter.
    const first = 1.1,
      interval = 0.42;
    const duration = first + (order.length - 1) * interval + 0.85;
    run(
      duration,
      (t, dt, waiting) => {
        const changing = FruitDrawing.advance(f, dt);
        if (waiting) return changing;
        const next = order.find((i) => !f.cells[i].children);
        if (next === undefined) {
          if (f.selected) expansion();
          return changing;
        }
        const due = first + order.indexOf(next) * interval;
        if (!f.selected && t * duration < due) return changing;
        // The glass lifts and the next untouched cell starts immediately
        // when the ink line finishes. Never undo a visitor's divisions.
        if (f.selected) anim.elapsed = due;
        f.selected = f.lens = null;
        f.missed = false;
        FruitDrawing.split(f, f.cells[next], reduced.matches);
      },
      expansion,
      false,
    ).automatic = true;
  }
  divide.onclick = (e) => {
    if (stage !== 'division' || paused) return;
    const box = L.fruit;
    interacted();
    const divided = FruitDrawing.divideAt(
      box,
      state.fruit,
      e.detail ? e.clientX - box.x : null,
      e.detail ? e.clientY - box.y : null,
      reduced.matches,
    );
    if (divided) audio.play('tap');
    draw();
  };
  function drink(x, y) {
    const f = state.fruit;
    f.target = limit(f.target + 1 / 3);
    water.disabled = f.target === 1;
    // A released drop belongs to the fruit, even if the phone rotates.
    const box = L.fruit;
    f.impact = x == null ? null : { x: (x - box.x) / box.r, y: (y - box.y) / box.r };
    f.splash = reduced.matches ? 1 : 0.01;
    if (reduced.matches) f.size = f.target;
    audio.play('water');
  }
  function expansion() {
    const f = state.fruit;
    f.selected = f.lens = null;
    f.target = 0;
    phase('expansion');
    layout();
    run(
      5.3,
      (t, dt, waiting) => {
        if (waiting && f.splash === 1 && f.size === f.target) return false;
        if (!waiting && f.target < 1 && (f.manual || t >= 0.21 + 0.84 * f.target)) {
          if (f.manual) anim.elapsed = (0.21 + 0.84 * f.target) * anim.duration;
          f.manual = false;
          drink();
          showPace();
        }
        if (f.splash < 1) f.splash = limit(f.splash + dt / 0.56);
        if (f.splash > 0.36) f.size = min(f.target, f.size + dt * 0.48);
        if (!waiting && f.size === 1) {
          if (f.manual) ripening();
          else hold(0.5, ripening);
        }
      },
      ripening,
      false,
    ).automatic = true;
  }
  function addWater(x, y) {
    state.fruit.manual = true;
    drink(x, y);
    interacted();
  }
  water.onpointerdown = (e) => {
    if (paused || state.fruit.size === 1 || e.button !== 0 || !e.isPrimary) return;
    state.fruit.drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
    water.setPointerCapture(e.pointerId);
    draw();
  };
  water.onpointermove = (e) => {
    const drop = state.fruit.drag;
    if (drop?.id !== e.pointerId) return;
    drop.x = e.clientX;
    drop.y = e.clientY;
    draw();
  };
  water.onpointerup = (e) => {
    const f = state.fruit;
    if (f.drag?.id !== e.pointerId) return;
    const box = L.fruit;
    const onFruit = hypot(e.clientX - box.x, e.clientY - box.y) <= FruitDrawing.radius(box, f) + 12;
    const tapped = hypot(e.clientX - box.ux + 56 * box.unit, e.clientY - box.uy) <= 30;
    if (onFruit) addWater(e.clientX, e.clientY);
    else if (tapped) addWater();
    releaseFruit();
  };
  water.onclick = (e) => {
    if (e.detail === 0 && !paused && state.fruit.size < 1) {
      addWater();
      draw();
    }
  };
  function releaseFruit() {
    if (!state.scrubbing && !state.fruit.drag) return;
    state.fruit.drag = null;
    state.scrubbing = false;
    draw();
    startFrame();
  }
  water.onlostpointercapture = water.onpointercancel = releaseFruit;
  function ripeningLine(t) {
    return t === 1 ? 'This tomato is ready to pick.' : fruitStages.ripening[1];
  }
  function showColour(t) {
    if (ripeningLine(t) !== ripeningLine(state.fruit.ripe))
      $('explanation').textContent = tr(ripeningLine(t));
    state.fruit.ripe = t;
    const value = Math.round(100 * t);
    if (ripen.valueAsNumber !== value) ripen.value = value;
    const name = tr(t < 0.32 ? 'Green' : t < 0.67 ? 'Yellow' : 'Red');
    if (ripen.getAttribute('aria-valuetext') !== name) ripen.setAttribute('aria-valuetext', name);
    lab.style.setProperty('--fruit-color', FruitDrawing.colour(t));
  }
  function ripening() {
    state.fruit.size = 1;
    phase('ripening');
    layout();
    hold(0.55, ripenFromHere);
  }
  function ripenFromHere() {
    const start = state.fruit.ripe;
    run(
      4 * (1 - start) + 0.1,
      (t) => {
        const amount = reduced.matches ? Math.floor(t * 4) / 4 : t;
        showColour(start + (1 - start) * amount);
      },
      () => hold(0.65, returnToVine),
      false,
    );
  }
  // Leave capture to the native thumb. Taking it on the input itself
  // breaks range dragging in WebKit. Release even outside the track.
  ripen.onpointerdown = (e) => {
    if (paused || e.button !== 0 || !e.isPrimary) return;
    state.scrubbing = true;
    afterExploring(resumeRipening);
  };
  ripen.oninput = () => {
    showColour(ripen.valueAsNumber / 100);
    draw();
    interacted();
    afterExploring(resumeRipening);
  };
  function resumeRipening() {
    if (state.fruit.ripe === 1) returnToVine();
    else ripenFromHere();
  }
  // Observe the pointer without capturing it. Native range dragging and
  // scrolling still work on iOS, including a release outside the control.
  lab.addEventListener(
    'pointerdown',
    (e) => {
      const control = e.target.closest('#soil, .soil-turn, #sun, #senses button, #water, #divide, #ripen');
      if (!control || control.disabled || e.button !== 0 || paused || stage === 'explained') return;
      fingers.add(e.pointerId);
      interacted();
    },
    true,
  );
  function releasePointer(e) {
    if (state.scrubbing && e.isPrimary) releaseFruit();
    if (e.pointerId === sunDrag?.id) return releaseSun(e);
    if (fingers.delete(e.pointerId)) startFrame();
  }
  function releaseAll() {
    fingers.clear();
    releaseFruit();
    releaseSun();
    startFrame();
  }
  function returnToVine() {
    state.age = 0.78;
    phase('returning');
    layout();
    audio.play('rustle');
    run(
      0.8,
      (t) => (state.zoom = 1 - smooth(t)),
      () => {
        run(
          1.45,
          (t) => (state.age = reduced.matches ? (t < 0.65 ? 0.78 : 1) : 0.78 + 0.22 * t),
          finish,
          false,
        );
      },
    );
  }
  function sunPosition(x) {
    return max(-1, min(1, (x - L.x) / L.span));
  }
  sun.addEventListener('pointerdown', (e) => {
    if (!canSteer() || e.button !== 0 || !e.isPrimary || paused || sunDrag) return;
    sun.setPointerCapture(e.pointerId);
    sunDrag = { id: e.pointerId, x: e.clientX, moved: false };
  });
  // Keep a drag inside the sky in mobile web views. Leave the rest of
  // the page scrollable, including gestures that start outside the sun.
  sun.addEventListener('touchmove', (e) => {
    if (sunDrag && e.cancelable && e.touches.length === 1) e.preventDefault();
  }, { passive: false });
  sun.addEventListener('pointermove', (e) => {
    if (e.pointerId !== sunDrag?.id) return;
    if (!sunDrag.moved && abs(e.clientX - sunDrag.x) < 5) return;
    sunDrag.moved = true;
    moveSun(sunPosition(e.clientX));
    draw();
  });
  function releaseSun(e) {
    const drag = sunDrag;
    if (!drag || (e && e.pointerId !== drag.id)) return;
    sunDrag = null;
    // A browser can take capture without ever sending pointerup. Commit
    // the last drawn position even if the release reports a different x.
    fingers.delete(drag.id);
    if (drag.moved) return reach(state.sun);
    if (e?.type !== 'pointerup') return startFrame();
    // Only a deliberate tap on the disc swaps sides.
    const position = sunPosition(drag.x);
    const disc = abs(position - state.sun) * L.span < 24;
    reach(disc ? (state.sun > 0 ? -1 : 1) : position);
  }
  sun.addEventListener('lostpointercapture', releaseSun);
  sun.addEventListener('click', (e) => {
    if (e.detail === 0) reach(state.sun > 0 ? -1 : 1);
  });
  sun.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      reach(e.key === 'ArrowLeft' ? -1 : 1);
    }
  });
  // Sensor coordinates are relative to the body of the phone. Remove
  // any automatic display rotation separately, including on locked phones.
  const screenAngle = () => Number(device.screen?.orientation?.angle ?? device.orientation ?? 0) * rad;
  function stopMotion() {
    permission++;
    clearTimeout(timer);
    clearTimeout(settle);
    settle = null;
    state.sensing = false;
    device.removeEventListener('deviceorientation', sense);
    listening = false;
    motionBase = null;
  }
  function manualOnly() {
    stopMotion();
    unavailable = true;
    state.rotation = state.gravity = 0;
    ready('Tilt is off. Tap your guess.');
  }
  function sense(e) {
    if (stage !== 'ready' || !listening || !Number.isFinite(e.beta) || !Number.isFinite(e.gamma)) return;
    const x = sin(e.gamma * rad) * cos(e.beta * rad),
      y = sin(e.beta * rad);
    if (hypot(x, y) < 0.4) {
      clearTimeout(settle);
      settle = null;
      if (status !== 'Hold your phone upright.') say('Hold your phone upright.');
      return;
    }
    const physical = atan2(x, y);
    if (!motionBase) {
      motionBase = { angle: physical, screen: screenAngle() };
      clearTimeout(timer);
      timer = setTimeout(manualOnly, 30000);
    }
    const change = wrap(physical - motionBase.angle);
    const display = wrap(screenAngle() - motionBase.screen);
    state.rotation = -display;
    state.gravity = wrap(-change - display);
    state.sensing = abs(change) > 9 * rad;
    const enough = abs(change) > 43 * rad;
    const instruction = enough ? 'Hold it there…' : 'Turn your phone sideways.';
    if (status !== instruction) say(instruction);
    // A stationary phone may stop sending events. Commit the last angle
    // on a timer once it has settled, even if no later reading arrives.
    if (!enough || abs(wrap(change - lastAngle)) > 6 * rad) {
      clearTimeout(settle);
      settle = null;
    }
    if (enough && !settle) {
      lastAngle = change;
      settle = setTimeout(() => {
        if (!listening || !motionBase) return;
        const delta = wrap(screenAngle() - motionBase.screen);
        state.rotation = -delta;
        state.gravity = wrap(-lastAngle - delta);
        interacted();
        begin(state.rotation, state.gravity, true);
      }, 380);
    }
    draw();
  }
  async function useMotion() {
    if (stage !== 'ready') return;
    if (listening) {
      stopMotion();
      state.rotation = state.gravity = 0;
      return ready();
    }
    remaining = 0;
    anim = null;
    const api = device.DeviceOrientationEvent;
    if (!api) return manualOnly();
    const id = ++permission;
    try {
      if (typeof api.requestPermission === 'function') {
        const granted = await api.requestPermission();
        if (id !== permission) return;
        if (granted !== 'granted') return manualOnly();
      }
      if (stage !== 'ready' || id !== permission) return;
      listening = true;
      controls();
      say('Hold your phone upright.');
      timer = setTimeout(manualOnly, 5500);
      device.addEventListener('deviceorientation', sense);
    } catch {
      if (id === permission) manualOnly();
    }
  }
  // The browser owns panning. Only a short tap or a keyboard confirmation
  // can plant the cross, never a swipe while scrolling the homepage.
  let pressedAt;
  soil.addEventListener('pointerdown', (e) => {
    pressedAt = { x: e.clientX, y: e.clientY };
  });
  soil.addEventListener('click', (e) => {
    if (paused) return;
    if (e.detail && pressedAt && hypot(e.clientX - pressedAt.x, e.clientY - pressedAt.y) > 10) return;
    if (stage === 'explained') return followShoot();
    if (stage !== 'ready' || listening) return;
    const guess = e.detail
      ? { x: (e.clientX - L.x) / L.r, y: (e.clientY - L.y) / L.r }
      : state.cursor || { x: 0, y: 0 };
    if (hypot(guess.x, guess.y) > 1) return;
    state.guess = guess;
    interacted();
    state.cursor = null;
    audio.play('write');
    begin(state.turns * soilStep);
  });
  const directions = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  soil.addEventListener('keydown', (e) => {
    if (!directions[e.key] || stage !== 'ready' || paused || listening) return;
    e.preventDefault();
    const [dx, dy] = directions[e.key];
    const { x, y } = state.cursor || { x: 0, y: 0 };
    const next = { x: x + dx / 10, y: y + dy / 10 };
    if (hypot(next.x, next.y) <= 1) state.cursor = next;
    state.rotation = state.turns * soilStep;
    draw();
    interacted();
    afterExploring(() => begin(state.rotation));
  });
  turnLeft.onclick = () => turnSoil(-1);
  turnRight.onclick = () => turnSoil(1);
  $('retry').onclick = () => reset('gravity');
  $('reset').onclick = () => reset();
  $('autoplay').onclick = () => {
    // Finish a held gesture before pause disables the controls.
    if (!paused) releaseAll();
    paused = !paused;
    if (paused) {
      audio.reset();
      if (stage === 'ready' && !anim) {
        stopMotion();
        state.rotation = state.gravity = 0;
        ready();
      }
    } else {
      // An explicit Resume skips idle time, never the drawing in progress.
      remaining = 0;
      if (anim?.automatic && !anim.update) anim.elapsed = anim.duration;
    }
    controls();
    layout();
    startFrame();
  };
  $('motion').onclick = useMotion;
  $('sound').onclick = () => {
    muted = !audio.enable(muted);
    soundLabel();
    if (!muted) audio.play('tap');
  };
  let closeFrame = 0;
  $('closer').onclick = () => {
    if (lab.classList.contains('erasing')) return;
    notes.showModal();
    const start = performance.now();
    function render(now) {
      const f = reduced.matches ? 1 : limit((now - start) / 1700);
      RootDrawing.cells($('cells'), f, tr, stage === 'lit');
      if (f < 1 && notes.open) closeFrame = requestAnimationFrame(render);
    }
    render(start);
  };
  notes.addEventListener('close', () => {
    cancelAnimationFrame(closeFrame);
    startFrame();
  });
  notes.addEventListener('click', (e) => {
    if (e.target === notes) notes.close();
  });
  $('dismiss').onclick = () => notes.close();
  function checkVisibility() {
    if (visible && !document.hidden) {
      startFrame();
      return;
    }
    audio.reset();
    releaseAll();
    if (stage === 'ready' && !anim) {
      stopMotion();
      state.rotation = state.gravity = 0;
      ready();
    }
  }
  // Only run while the visitor can see the drawing. Scrolling through
  // the homepage above the garden must not eat the seedling's lifetime.
  const viewport = new IntersectionObserver(
    ([entry]) => {
      visible = entry.intersectionRatio >= 0.35;
      checkVisibility();
    },
    { threshold: [0, 0.35] },
  );
  const resize = new ResizeObserver(layout);
  const translation = new MutationObserver(language);
  function finish() {
    cancel();
    viewport.disconnect();
    resize.disconnect();
    translation.disconnect();
    document.removeEventListener('visibilitychange', checkVisibility);
    window.removeEventListener('pagehide', checkVisibility);
    window.removeEventListener('pointerup', releasePointer);
    window.removeEventListener('pointercancel', releasePointer);
    window.removeEventListener('blur', releaseAll);
    mountWall(true);
  }
  // Only one chapter owns the controls at a time. Keep the seed board
  // available for replay without reloading the iframe or its audio context.
  function mountWall(arriving) {
    const session = $('wall-session');
    const wall = [...session.content.cloneNode(true).children];
    notes.remove();
    lab.replaceWith(...wall);
    window.startWall({
      soundMuted: muted,
      arriving,
      endingPreview: !arriving && previewEnding,
      seasonPreview: !arriving && preview === 'season',
      playAgain(soundMuted) {
        muted = soundMuted;
        wall.forEach((node) => node.remove());
        session.before(lab, notes);
        startGrowth('seed');
        lab.focus({ preventScroll: true });
      },
    });
  }
  function startGrowth(start) {
    visible = false;
    document.addEventListener('visibilitychange', checkVisibility);
    window.addEventListener('pagehide', checkVisibility);
    window.addEventListener('pointerup', releasePointer);
    window.addEventListener('pointercancel', releasePointer);
    window.addEventListener('blur', releaseAll);
    viewport.observe(lab);
    if (host) translation.observe(host.documentElement, { attributes: true, attributeFilter: ['lang'] });
    resize.observe(lab);
    reset(start);
    language();
  }
  if (previewEnding || preview === 'wall' || preview === 'season') mountWall(false);
  else startGrowth(initial);
  document.fonts.ready.then(() => {
    if (lab.isConnected) layout();
  });
})();
