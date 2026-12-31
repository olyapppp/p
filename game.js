// True low-res chunky pixel-art game loop + interactive scratch-off cards + calm music
(function () {
  const MONTHS = window.MONTHS_DATA;
  const ACHIEVEMENTS = window.ACHIEVEMENTS;
  const PA = window.PixelArt;
  const audio = window.retroAudio;
  const NAMES = window.COUPLE_NAMES;

  // Fresh storage key so updated 16 memories & scratch cards start clean
  const STORAGE_KEY = 'recap2026_pixel_v5';
  const saved = (() => {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'); }
    catch { return {}; }
  })();

  const state = {
    phase: 'gift', // 'gift' | 'title' | 'introWalk' | 'map' | 'finaleClap'
    currentMonth: 0,
    targetMonth: 0,
    charX: 0,
    charY: 0,
    camX: 0,
    camY: 0,
    walkPhase: 0,
    isWalking: false,
    introGap: 112, // logical LOW-RES pixels (visually ~336-440px apart on screen!)
    introMeetTimer: 0,
    speechText: '',
    speechTimer: 0,
    stepTimer: 0,
    time: 0,
    activeOutfit: MONTHS[0].outfit,
    activeMood: MONTHS[0].mood,
    visitedMonths: new Set(saved.visitedMonths || []),
    viewedPhotos: new Set(saved.viewedPhotos || []),
    unlockedAch: new Set(saved.unlockedAch || []),
    activeModalMonth: null,
    activePolaroidMonth: null,
    activePolaroidIdx: 0,
    modalOpen: false,
    achQueue: [],
    achShowing: false,
    particles: [],
    dust: [],
    fireworks: [],
    fireworkTimer: 0,
    chestOpenAnim: MONTHS.map(() => 0),
    chestOpeningIdx: null,
    chestOpenTimer: 0,
    finaleClapTimer: 0,
    calWalk: { x: 0, y: 0, tx: 0, ty: 0, walking: false, walkPhase: 0, callback: null, delay: 0 },
    scratching: false,
    scratchRevealed: false,
    lastScratchPt: null,
  };

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        visitedMonths: [...state.visitedMonths],
        viewedPhotos: [...state.viewedPhotos],
        unlockedAch: [...state.unlockedAch],
      }));
    } catch {}
  }

  // World geometry in LOW-RES pixel units (1 unit = PIXEL_SCALE real CSS pixels!)
  const STATION_SPACING = 156;
  const WORLD_START_X = 120;
  function getStationPos(index) {
    return {
      x: WORLD_START_X + index * STATION_SPACING,
      y: Math.round(Math.sin(index * 0.72) * 20),
    };
  }
  const firstStation = getStationPos(0);
  state.charX = firstStation.x;
  state.charY = firstStation.y + 18;
  state.camX = state.charX;
  state.camY = firstStation.y;

  function rand(seed) {
    const v = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
    return v - Math.floor(v);
  }

  // Build dense, cozy pixel-art world props around every month station
  const worldProps = [];
  for (let i = -1; i <= 12; i++) {
    const base = getStationPos(Math.max(0, Math.min(11, i)));
    const sx = WORLD_START_X + i * STATION_SPACING;
    const season = i < 0 ? 'winter' : (i > 11 ? 'newyear' : MONTHS[i].season);

    if (i === 0) {
      worldProps.push({ type: 'house', x: sx - 76, y: base.y - 38, season: 'winter' });
      worldProps.push({ type: 'sign', x: sx - 64, y: base.y + 8, text: '2026' });
      worldProps.push({ type: 'snowman', x: sx + 56, y: base.y + 42 });
    }
    if (i === 1) worldProps.push({ type: 'house', x: sx + 66, y: base.y - 38, season: 'winter' });
    if (i === 3) worldProps.push({ type: 'house', x: sx - 64, y: base.y - 38, season: 'spring' });
    if (i === 5) worldProps.push({ type: 'house', x: sx + 64, y: base.y - 38, season: 'summer' });
    if (i === 6) worldProps.push({ type: 'house', x: sx - 66, y: base.y - 38, season: 'storm' });
    if (i === 9) worldProps.push({ type: 'house', x: sx + 64, y: base.y - 38, season: 'autumn' });
    if (i === 11) {
      worldProps.push({ type: 'house', x: sx - 68, y: base.y - 38, season: 'newyear' });
      worldProps.push({ type: 'xmas', x: sx + 56, y: base.y - 16 });
      worldProps.push({ type: 'sign', x: sx + 86, y: base.y + 8, text: '2027' });
    }

    if (i >= 0 && i <= 11) {
      worldProps.push({
        type: 'lamp',
        x: sx + 78,
        y: base.y - 14,
        glow: ['winter', 'thaw', 'autumn', 'late_autumn', 'newyear', 'storm'].includes(season),
      });
    }

    for (let t = 0; t < 8; t++) {
      const r1 = rand(i * 41 + t * 11 + 1);
      const r2 = rand(i * 41 + t * 11 + 2);
      const r3 = rand(i * 41 + t * 11 + 3);
      const tx = sx - 76 + r1 * 152;
      const topSide = t % 2 === 0;
      const ty = base.y + (topSide ? (-46 - r2 * 48) : (46 + r2 * 48));
      // Keep clear of station house/tree footprints
      if (Math.abs(tx - sx) < 30 && Math.abs(ty - base.y) < 30) continue;
      if (i === 0 && tx < sx - 40 && ty < base.y) continue;
      if (i === 11 && ty < base.y) continue;

      let kind = 'pine_snow';
      if (season === 'winter' || season === 'newyear') kind = 'pine_snow';
      else if (season === 'thaw') kind = r3 > 0.5 ? 'pine_snow' : 'birch';
      else if (season === 'spring') kind = r3 > 0.45 ? 'blossom' : 'oak_spring';
      else if (season === 'summer') kind = r3 > 0.6 ? 'pine_green' : 'oak_summer';
      else if (season === 'storm') kind = r3 > 0.4 ? 'oak_storm' : 'pine_dark';
      else if (season === 'autumn') kind = r3 > 0.45 ? 'maple' : 'birch_autumn';
      else if (season === 'late_autumn') kind = r3 > 0.5 ? 'maple_dark' : 'birch_autumn';
      worldProps.push({ type: kind, x: tx, y: ty });
    }
  }
  worldProps.sort((a, b) => a.y - b.y);

  // Offscreen LOW-RES pixel buffer canvas!
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const lowCanvas = document.createElement('canvas');
  const lctx = lowCanvas.getContext('2d');

  let vw = window.innerWidth;
  let vh = window.innerHeight;
  let pixelScale = 3.5; // chunky Mega-Pixel zoom!
  let lw = 360;
  let lh = 220;

  function resize() {
    vw = window.innerWidth;
    vh = window.innerHeight;
    // Choose chunky zoomed pixel scale depending on viewport size
    pixelScale = vw < 640 ? 3 : (vw < 1100 ? 3.5 : 4);
    lw = Math.ceil(vw / pixelScale);
    lh = Math.ceil(vh / pixelScale);
    lowCanvas.width = lw;
    lowCanvas.height = lh;
    lctx.imageSmoothingEnabled = false;

    canvas.width = vw;
    canvas.height = vh;
    ctx.imageSmoothingEnabled = false;
  }
  window.addEventListener('resize', resize);
  resize();

  // DOM References
  const giftScreen = document.getElementById('giftScreen');
  const giftBox = document.getElementById('giftBox');
  const giftStars = document.getElementById('giftStars');
  const titleScreen = document.getElementById('titleScreen');
  const playBtn = document.getElementById('playBtn');
  const monthDrawer = document.getElementById('monthDrawer');
  const drawerToggle = document.getElementById('drawerToggle');
  const drawerArrow = document.getElementById('drawerArrow');
  const monthList = document.getElementById('monthList');
  const hudTopRight = document.getElementById('hudTopRight');
  const achievementsBtn = document.getElementById('achievementsBtn');
  const achCounter = document.getElementById('achCounter');
  const muteBtn = document.getElementById('muteBtn');
  const hudBottom = document.getElementById('hudBottom');
  const prevMonthBtn = document.getElementById('prevMonthBtn');
  const nextMonthBtn = document.getElementById('nextMonthBtn');
  const mainActionBtn = document.getElementById('mainActionBtn');
  const controlsHint = document.getElementById('controlsHint');
  const chapterBanner = document.getElementById('chapterBanner');
  const chapterPill = document.getElementById('chapterPill');
  const chapterTitle = document.getElementById('chapterTitle');
  const chapterSub = document.getElementById('chapterSub');

  const calendarModal = document.getElementById('calendarModal');
  const calendarHeader = document.getElementById('calendarHeader');
  const calMonthName = document.getElementById('calMonthName');
  const calSubtitle = document.getElementById('calSubtitle');
  const calNoticeBanner = document.getElementById('calNoticeBanner');
  const calNoticeLine1 = document.getElementById('calNoticeLine1');
  const calNoticeLine2 = document.getElementById('calNoticeLine2');
  const calEmptyCard = document.getElementById('calEmptyCard');
  const calEmptySmiley = document.getElementById('calEmptySmiley');
  const calEmptyLine1 = document.getElementById('calEmptyLine1');
  const calStampCanvas = document.getElementById('calStampCanvas');
  const calWeekdays = document.getElementById('calWeekdays');
  const calGridWrap = document.getElementById('calGridWrap');
  const calGrid = document.getElementById('calGrid');
  const calWalkerCanvas = document.getElementById('calWalkerCanvas');
  const calProgress = document.getElementById('calProgress');
  const calFinaleBtn = document.getElementById('calFinaleBtn');
  const closeCalendarBtn = document.getElementById('closeCalendarBtn');
  const backToMapBtn = document.getElementById('backToMapBtn');

  const polaroidModal = document.getElementById('polaroidModal');
  const polaroidImg = document.getElementById('polaroidImg');
  const polaroidVideo = document.getElementById('polaroidVideo');
  const scratchContainer = document.getElementById('scratchContainer');
  const scratchCanvas = document.getElementById('scratchCanvas');
  const scratchHint = document.getElementById('scratchHint');
  const scratchPct = document.getElementById('scratchPct');
  const scratchSkipBtn = document.getElementById('scratchSkipBtn');
  const polaroidTitle = document.getElementById('polaroidTitle');
  const polaroidDate = document.getElementById('polaroidDate');
  const polaroidCaption = document.getElementById('polaroidCaption');
  const polaroidSpriteCanvas = document.getElementById('polaroidSpriteCanvas');
  const polPrevBtn = document.getElementById('polPrevBtn');
  const polNextBtn = document.getElementById('polNextBtn');
  const polBackBtn = document.getElementById('polBackBtn');
  const closePolaroidBtn = document.getElementById('closePolaroidBtn');

  const achModal = document.getElementById('achModal');
  const achGrid = document.getElementById('achGrid');
  const achModalSummary = document.getElementById('achModalSummary');
  const closeAchModal = document.getElementById('closeAchModal');
  const achCloseBtn = document.getElementById('achCloseBtn');
  const achToast = document.getElementById('achToast');
  const achToastIcon = document.getElementById('achToastIcon');
  const achToastTitle = document.getElementById('achToastTitle');
  const achToastSub = document.getElementById('achToastSub');

  const finaleModal = document.getElementById('finaleModal');
  const finPhotosCount = document.getElementById('finPhotosCount');
  const finMonthsCount = document.getElementById('finMonthsCount');
  const finAchCount = document.getElementById('finAchCount');
  const replayBtn = document.getElementById('replayBtn');
  const keepExploringBtn = document.getElementById('keepExploringBtn');

  // Gift screen snow
  for (let i = 0; i < 40; i++) {
    const s = document.createElement('div');
    s.className = 'gift-star';
    const size = 4 + Math.floor(Math.random() * 4);
    s.style.width = `${size}px`;
    s.style.height = `${size}px`;
    s.style.left = `${Math.random() * 100}%`;
    s.style.animationDuration = `${5 + Math.random() * 7}s`;
    s.style.animationDelay = `${-Math.random() * 10}s`;
    giftStars.appendChild(s);
  }

  window.WEEKDAYS_RU.forEach((wd) => {
    const el = document.createElement('div');
    el.className = 'cal-weekday';
    el.textContent = wd;
    calWeekdays.appendChild(el);
  });

  // Season background palettes (richer & moodier like the reference screenshot!)
  const SEASON_COLORS = {
    winter: [204, 220, 240],
    thaw: [162, 189, 168],
    spring: [106, 168, 92],
    summer: [84, 150, 74],
    storm: [56, 72, 68], // moody dark green-slate matching reference!
    autumn: [184, 128, 66],
    late_autumn: [148, 104, 68],
    newyear: [194, 212, 238],
  };

  function lerpColor(a, b, t) {
    return `rgb(${Math.round(a[0] + (b[0] - a[0]) * t)},${Math.round(a[1] + (b[1] - a[1]) * t)},${Math.round(a[2] + (b[2] - a[2]) * t)})`;
  }

  function getSeasonAtX(wx) {
    const idx = Math.max(0, Math.min(11, Math.round((wx - WORLD_START_X) / STATION_SPACING)));
    return MONTHS[idx].season;
  }

  function getGroundColorAtX(wx) {
    const idxF = (wx - WORLD_START_X) / STATION_SPACING;
    const i0 = Math.max(0, Math.min(11, Math.floor(idxF)));
    const i1 = Math.max(0, Math.min(11, i0 + 1));
    const t = Math.max(0, Math.min(1, idxF - Math.floor(idxF)));
    return lerpColor(SEASON_COLORS[MONTHS[i0].season], SEASON_COLORS[MONTHS[i1].season], t);
  }

  // ==================== ACHIEVEMENTS ====================
  function updateAchCounter() {
    achCounter.textContent = `${state.unlockedAch.size}/${ACHIEVEMENTS.length}`;
  }

  function unlockAchievement(id) {
    if (!id || state.unlockedAch.has(id)) return;
    const ach = ACHIEVEMENTS.find((a) => a.id === id);
    if (!ach) return;
    state.unlockedAch.add(id);
    saveState();
    updateAchCounter();
    state.achQueue.push(ach);
    processAchQueue();
  }

  function processAchQueue() {
    if (state.achShowing || state.achQueue.length === 0) return;
    const ach = state.achQueue.shift();
    state.achShowing = true;
    achToastIcon.textContent = ach.icon;
    achToastTitle.textContent = ach.title;
    achToastSub.textContent = ach.subtitle;
    achToast.classList.remove('hidden');
    audio.playAchievement();
    achToast.style.animation = 'none';
    achToast.offsetHeight;
    achToast.style.animation = '';
    setTimeout(() => {
      achToast.classList.add('hidden');
      state.achShowing = false;
      setTimeout(processAchQueue, 280);
    }, 3400);
  }

  // ==================== HUD & NAVIGATION ====================
  function buildMonthDrawer() {
    monthList.innerHTML = '';
    MONTHS.forEach((m) => {
      const btn = document.createElement('button');
      btn.className = 'month-item';
      if (m.index === state.currentMonth) btn.classList.add('active');
      if (m.season === 'storm') btn.classList.add('storm');
      const allSeen = m.memories.length > 0 && m.memories.every((x) => state.viewedPhotos.has(x.id));
      const badge = allSeen ? '✓' : (state.visitedMonths.has(m.index) && m.memories.length === 0 ? '✓' : (m.memories.length > 0 ? '●' : '·'));
      btn.innerHTML = `<span>${m.short}</span><span>${badge}</span>`;
      btn.addEventListener('click', () => {
        if (state.phase !== 'map') return;
        audio.playButton();
        goToMonth(m.index, false);
      });
      monthList.appendChild(btn);
    });
  }

  let bannerTimer = null;
  function showChapterBanner(month) {
    chapterPill.textContent = `ГЛАВА ${month.num}`;
    chapterTitle.textContent = month.name;
    chapterSub.textContent = month.subtitle;
    chapterBanner.classList.remove('hidden');
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => {
      if (!state.modalOpen) chapterBanner.classList.add('hidden');
    }, 3000);
  }

  function updateBottomButton() {
    const m = MONTHS[state.currentMonth];
    prevMonthBtn.disabled = state.currentMonth === 0;
    nextMonthBtn.disabled = state.currentMonth === 11;
    prevMonthBtn.style.opacity = state.currentMonth === 0 ? '0.4' : '1';
    nextMonthBtn.style.opacity = state.currentMonth === 11 ? '0.4' : '1';

    if (state.isWalking) {
      mainActionBtn.textContent = `ИДЁМ: ${MONTHS[state.targetMonth].name}`;
      return;
    }
    const visited = state.visitedMonths.has(m.index);
    if (!visited) {
      mainActionBtn.textContent = `▶ ОТКРЫТЬ: ${m.name}`;
    } else if (m.index < 11) {
      mainActionBtn.textContent = `▶ ДАЛЬШЕ: ${MONTHS[m.index + 1].name}`;
    } else {
      mainActionBtn.textContent = `ФИНАЛ 2027`;
    }
  }

  function showSpeech(text, dur = 3.2) {
    state.speechText = text;
    state.speechTimer = dur;
  }

  function goToMonth(index, openAfter = false) {
    state.targetMonth = Math.max(0, Math.min(11, index));
    state.isWalking = true;
    state.openAfterWalk = openAfter;
    updateBottomButton();
    buildMonthDrawer();
  }

  function onArriveMonth(index) {
    state.currentMonth = index;
    state.isWalking = false;
    const m = MONTHS[index];
    state.activeOutfit = m.outfit;
    state.activeMood = m.mood;
    if (index === 4 && state.viewedPhotos.has('may_21')) {
      state.activeOutfit = 'may_21';
      state.activeMood = 'holding_happy';
    }
    showChapterBanner(m);
    showSpeech(m.speech, 3.4);
    buildMonthDrawer();
    updateBottomButton();
    if (m.season === 'storm') audio.playGrumpy();
    if (index === 11) spawnFireworkBurst();
    if (state.openAfterWalk) {
      state.openAfterWalk = false;
      triggerChestOpen(index);
    }
  }

  // ==================== CALENDAR MODAL ====================
  function openCalendar(index) {
    const m = MONTHS[index];
    state.activeModalMonth = index;
    state.modalOpen = true;
    state.visitedMonths.add(index);
    state.activeOutfit = m.outfit;
    state.activeMood = m.mood;
    saveState();
    audio.playChestOpen();
    buildMonthDrawer();
    updateBottomButton();

    if (m.season === 'storm') audio.playGrumpy();

    calendarHeader.className = 'calendar-header';
    if (m.season === 'storm') calendarHeader.classList.add('storm-head');
    else if (m.emptyState && m.emptyState.theme === 'sad') calendarHeader.classList.add('sad-head');

    calMonthName.textContent = m.name;
    calSubtitle.textContent = m.subtitle;

    if (m.noticeBanner) {
      calNoticeBanner.classList.remove('hidden');
      calNoticeLine1.textContent = m.noticeBanner.line1;
      calNoticeLine2.textContent = m.noticeBanner.line2;
    } else {
      calNoticeBanner.classList.add('hidden');
    }

    if (m.emptyState) {
      calEmptyCard.classList.remove('hidden');
      calEmptyCard.classList.toggle('angry', m.emptyState.theme === 'angry');
      const sctx = calEmptySmiley.getContext('2d');
      sctx.clearRect(0, 0, calEmptySmiley.width, calEmptySmiley.height);
      sctx.imageSmoothingEnabled = false;
      if (m.emptyState.icon === 'angry') PA.drawPixelAngrySmiley(sctx, 33, 33, 5);
      else PA.drawPixelSadSmiley(sctx, 33, 33, 5);
      calEmptyLine1.textContent = m.emptyState.title;
    } else {
      calEmptyCard.classList.add('hidden');
    }

    calGrid.innerHTML = '';
    for (let e = 0; e < m.firstWeekday; e++) {
      const emptyCell = document.createElement('div');
      emptyCell.className = 'cal-cell empty';
      calGrid.appendChild(emptyCell);
    }

    const memByDay = {};
    m.memories.forEach((mem, idx) => { memByDay[mem.day] = { mem, idx }; });

    // Tiny crisp pixel SVG icons so EVERY single day in the calendar is decorated!
    const svgHeartPink = '<svg viewBox="0 0 7 6"><path fill="#ff5c8a" d="M1,0h2v1h1V0h2v1h1v2H6v1H5v1H4v1H3V5H2V4H1V3H0V1h1z"/><rect fill="#fff" x="1" y="1" width="1" height="1"/></svg>';
    const svgHeartBlue = '<svg viewBox="0 0 7 6"><path fill="#8aa8d9" d="M1,0h2v1h1V0h2v1h1v2H6v1H5v1H4v1H3V5H2V4H1V3H0V1h1z"/><rect fill="#eef5ff" x="1" y="1" width="1" height="1"/></svg>';
    const svgAngryMini = '<svg viewBox="0 0 7 7"><rect fill="#d94545" x="1" y="0" width="5" height="7"/><rect fill="#d94545" x="0" y="1" width="7" height="5"/><rect fill="#1a0c0c" x="1" y="2" width="2" height="1"/><rect fill="#1a0c0c" x="4" y="2" width="2" height="1"/><rect fill="#1a0c0c" x="2" y="5" width="3" height="1"/></svg>';

    let seenCount = 0;
    const dayCells = {};
    for (let day = 1; day <= m.daysCount; day++) {
      const cell = document.createElement('div');
      cell.className = 'cal-cell';
      dayCells[day] = cell;
      const entry = memByDay[day];
      if (entry) {
        const { mem, idx } = entry;
        const isSeen = state.viewedPhotos.has(mem.id);
        if (isSeen) seenCount++;
        cell.classList.add('has-photo');
        const innerPreview = isSeen
          ? (mem.type === 'video'
            ? `<div class="cal-thumb-wrap"><span class="cal-thumb-video">▶ ВИДЕО</span></div>`
            : `<div class="cal-thumb-wrap"><img src="${mem.src}" alt="${mem.title}" loading="lazy" /></div>`)
          : `<div class="cal-mystery-tile">?</div>`;
        cell.innerHTML = `
          <div class="cal-cell-top">
            <span>${day}</span>
            ${isSeen ? '' : '<span class="cal-dot"></span>'}
          </div>
          ${innerPreview}
          ${isSeen ? '<div class="cal-seen-bar">ОТКРЫТО</div>' : ''}
        `;
        cell.addEventListener('click', () => walkCalendarCoupleTo(cell, () => openPolaroid(index, idx)));
      } else {
        // Choose icon: angry in Jul/Aug, blue heart before May 19, pink heart from May 19+!
        const isBeforeMay19 = index < 4 || (index === 4 && day < 19);
        const iconSvg = (index === 6 || index === 7)
          ? svgAngryMini
          : (isBeforeMay19 ? svgHeartBlue : svgHeartPink);
        cell.innerHTML = `<span>${day}</span><div class="cal-day-icon">${iconSvg}</div>`;
        cell.style.cursor = 'pointer';
        cell.addEventListener('click', () => walkCalendarCoupleTo(cell, null));
      }
      calGrid.appendChild(cell);
    }

    if (m.memories.length > 0) {
      calProgress.textContent = `открыто ${seenCount} из ${m.memories.length}`;
    } else {
      calProgress.textContent = m.season === 'storm' ? 'дождь...' : 'пусто';
    }
    calFinaleBtn.classList.toggle('hidden', m.index !== 11);

    calendarModal.classList.remove('hidden');
    chapterBanner.classList.add('hidden');

    // Place mini pixel couple right onto Day 1 of the calendar grid (like example video!)
    requestAnimationFrame(() => {
      const startCell = dayCells[1];
      if (!startCell) return;
      const wr = calGridWrap.getBoundingClientRect();
      const cr = startCell.getBoundingClientRect();
      state.calWalk.x = cr.left - wr.left + cr.width / 2;
      state.calWalk.y = cr.top - wr.top + cr.height * 0.72;
      state.calWalk.tx = state.calWalk.x;
      state.calWalk.ty = state.calWalk.y;
      state.calWalk.walking = false;
      state.calWalk.callback = null;
      state.calWalk.delay = 0;
      calWalkerCanvas.style.left = `${state.calWalk.x}px`;
      calWalkerCanvas.style.top = `${state.calWalk.y}px`;
      calWalkerCanvas.classList.remove('hidden');
    });
  }

  function walkCalendarCoupleTo(cell, onArrive) {
    const wr = calGridWrap.getBoundingClientRect();
    const cr = cell.getBoundingClientRect();
    state.calWalk.tx = cr.left - wr.left + cr.width / 2;
    state.calWalk.ty = cr.top - wr.top + cr.height * 0.72;
    state.calWalk.walking = true;
    state.calWalk.callback = onArrive;
    state.calWalk.delay = 0;
    audio.playButton();
  }

  // Smooth chest lid-opening animation before displaying the month calendar!
  function triggerChestOpen(index) {
    if (state.chestOpeningIdx !== null || state.modalOpen) return;
    audio.playChestOpen();
    state.chestOpeningIdx = index;
    state.chestOpenTimer = 0;
  }

  function startFinaleClap() {
    closeCalendar();
    state.phase = 'finaleClap';
    state.finaleClapTimer = 0;
    state.activeOutfit = 'december_7';
    state.activeMood = 'clap';
    showSpeech('ПОЗДРАВЛЯЕМ! ВЫ ПРОШЛИ 2026 ГОД ♥', 4.5);
    for (let i = 0; i < 4; i++) {
      setTimeout(() => { spawnFireworkBurst(); audio.playFirework(); }, i * 350);
    }
  }

  function closeCalendar() {
    calendarModal.classList.add('hidden');
    state.modalOpen = false;
    const prevIdx = state.activeModalMonth;
    state.activeModalMonth = null;
    if (prevIdx === 4 && state.viewedPhotos.has('may_21')) {
      state.activeOutfit = 'may_21';
      state.activeMood = 'holding_happy';
    }
    updateBottomButton();
  }

  // ==================== SCRATCH-OFF CARD & POLAROID ====================
  function setupScratchCard(mem) {
    const alreadyRevealed = state.viewedPhotos.has(mem.id);
    const rect = scratchContainer.getBoundingClientRect();
    const cw = Math.max(260, Math.round(rect.width));
    const ch = Math.max(260, Math.round(rect.height));
    scratchCanvas.width = cw;
    scratchCanvas.height = ch;

    const sctx = scratchCanvas.getContext('2d');
    if (alreadyRevealed) {
      sctx.clearRect(0, 0, cw, ch);
      scratchCanvas.classList.add('revealed');
      scratchHint.classList.add('hidden');
      scratchSkipBtn.classList.add('hidden');
      state.scratchRevealed = true;
      return;
    }

    state.scratchRevealed = false;
    scratchCanvas.classList.remove('revealed');
    scratchHint.classList.remove('hidden');
    scratchSkipBtn.classList.remove('hidden');
    scratchPct.textContent = '0%';

    // Paint chunky pixelated metallic silver-gold foil!
    const tile = 10;
    for (let y = 0; y < ch; y += tile) {
      for (let x = 0; x < cw; x += tile) {
        const n = ((Math.sin(x * 0.13 + y * 0.07) + 1) * 0.5);
        const shade = n > 0.7 ? '#d8dde6' : (n > 0.35 ? '#b8bec9' : '#9aa1b0');
        sctx.fillStyle = shade;
        sctx.fillRect(x, y, tile, tile);
        if ((x / tile + y / tile) % 5 === 0) {
          sctx.fillStyle = 'rgba(255, 224, 110, 0.45)';
          sctx.fillRect(x + 2, y + 2, 4, 4);
        }
      }
    }

    // Crisp pixel border + big pixel question mark in center
    sctx.fillStyle = '#120f18';
    sctx.font = 'bold 48px "Press Start 2P", monospace';
    sctx.textAlign = 'center';
    sctx.textBaseline = 'middle';
    sctx.fillText('?', cw / 2, ch / 2 - 10);
    sctx.fillStyle = '#ffd94a';
    sctx.fillText('?', cw / 2 - 3, ch / 2 - 13);

    sctx.fillStyle = '#282c38';
    sctx.font = 'bold 12px "Press Start 2P", monospace';
    sctx.fillText(mem.type === 'video' ? 'СЕКРЕТНОЕ ВИДЕО' : 'СОТРИ МЕНЯ', cw / 2, ch / 2 + 42);
  }

  function scratchAt(clientX, clientY) {
    if (state.scratchRevealed) return;
    const rect = scratchCanvas.getBoundingClientRect();
    const x = (clientX - rect.left) * (scratchCanvas.width / rect.width);
    const y = (clientY - rect.top) * (scratchCanvas.height / rect.height);
    const sctx = scratchCanvas.getContext('2d');
    sctx.globalCompositeOperation = 'destination-out';

    const radius = 32;
    if (state.lastScratchPt) {
      const lx = state.lastScratchPt.x;
      const ly = state.lastScratchPt.y;
      const dist = Math.hypot(x - lx, y - ly);
      const steps = Math.max(1, Math.ceil(dist / 8));
      for (let i = 0; i <= steps; i++) {
        const px = lx + ((x - lx) * i) / steps;
        const py = ly + ((y - ly) * i) / steps;
        sctx.beginPath();
        sctx.arc(px, py, radius, 0, Math.PI * 2);
        sctx.fill();
      }
    } else {
      sctx.beginPath();
      sctx.arc(x, y, radius, 0, Math.PI * 2);
      sctx.fill();
    }
    state.lastScratchPt = { x, y };
    sctx.globalCompositeOperation = 'source-over';
    audio.playScratch();
    checkScratchPercent();
  }

  let checkCounter = 0;
  function checkScratchPercent() {
    checkCounter++;
    if (checkCounter % 4 !== 0) return;
    const cw = scratchCanvas.width;
    const ch = scratchCanvas.height;
    const data = scratchCanvas.getContext('2d').getImageData(0, 0, cw, ch).data;
    let cleared = 0;
    let total = 0;
    // Sample every 12th pixel for super fast mobile performance
    for (let i = 3; i < data.length; i += 48) {
      total++;
      if (data[i] < 120) cleared++;
    }
    const pct = Math.min(100, Math.round((cleared / total) * 100));
    scratchPct.textContent = `${pct}%`;
    if (pct >= 48) {
      revealCurrentMemory();
    }
  }

  function revealCurrentMemory() {
    if (state.scratchRevealed) return;
    state.scratchRevealed = true;
    const m = MONTHS[state.activePolaroidMonth];
    const mem = m && m.memories[state.activePolaroidIdx];
    if (!mem) return;

    scratchCanvas.classList.add('revealed');
    scratchHint.classList.add('hidden');
    scratchSkipBtn.classList.add('hidden');
    audio.playReveal();

    // Mark viewed & save!
    state.viewedPhotos.add(mem.id);
    saveState();
    buildMonthDrawer();

    // Auto-play video gently once scratched open!
    if (mem.type === 'video') {
      audio.stopMusic();
      polaroidVideo.play().catch(() => {});
    }

    // Unlock achievement ONLY AFTER scratching off the card!
    if (mem.achievement) {
      setTimeout(() => unlockAchievement(mem.achievement), 320);
    }
  }

  scratchCanvas.addEventListener('pointerdown', (e) => {
    state.scratching = true;
    state.lastScratchPt = null;
    scratchCanvas.setPointerCapture(e.pointerId);
    scratchAt(e.clientX, e.clientY);
  });
  scratchCanvas.addEventListener('pointermove', (e) => {
    if (!state.scratching) return;
    scratchAt(e.clientX, e.clientY);
  });
  scratchCanvas.addEventListener('pointerup', () => {
    state.scratching = false;
    state.lastScratchPt = null;
  });
  scratchCanvas.addEventListener('pointercancel', () => {
    state.scratching = false;
    state.lastScratchPt = null;
  });
  scratchSkipBtn.addEventListener('click', revealCurrentMemory);

  function openPolaroid(monthIdx, photoIdx) {
    const m = MONTHS[monthIdx];
    const mem = m.memories[photoIdx];
    if (!mem) return;

    state.activePolaroidMonth = monthIdx;
    state.activePolaroidIdx = photoIdx;
    state.activeOutfit = mem.outfit;
    state.activeMood = mem.mood;
    audio.playPolaroid();

    // Switch between photo & video cleanly!
    polaroidVideo.pause();
    if (mem.type === 'video') {
      polaroidImg.classList.add('hidden');
      polaroidVideo.classList.remove('hidden');
      polaroidVideo.src = mem.src;
      if (state.viewedPhotos.has(mem.id)) audio.stopMusic();
    } else {
      polaroidVideo.classList.add('hidden');
      polaroidVideo.src = '';
      polaroidImg.classList.remove('hidden');
      polaroidImg.src = mem.src;
    }

    polaroidTitle.textContent = mem.title;
    polaroidDate.textContent = mem.dateLabel;
    if (mem.caption) {
      polaroidCaption.textContent = mem.caption;
      polaroidCaption.classList.remove('hidden');
    } else {
      polaroidCaption.textContent = '';
      polaroidCaption.classList.add('hidden');
    }

    const hasMultiple = m.memories.length > 1;
    polPrevBtn.classList.toggle('hidden', !hasMultiple);
    polNextBtn.classList.toggle('hidden', !hasMultiple);

    polaroidModal.classList.remove('hidden');
    requestAnimationFrame(() => setupScratchCard(mem));
  }

  function closePolaroid() {
    polaroidVideo.pause();
    polaroidModal.classList.add('hidden');
    if (!audio.muted) audio.startMusic();
    const mi = state.activePolaroidMonth;
    state.activePolaroidMonth = null;
    if (mi !== null) openCalendar(mi);
  }

  function openAchievementsModal() {
    achGrid.innerHTML = '';
    ACHIEVEMENTS.forEach((a) => {
      const unlocked = state.unlockedAch.has(a.id);
      const card = document.createElement('div');
      card.className = `ach-card${unlocked ? '' : ' locked'}`;
      card.innerHTML = `
        <div class="ach-icon">${unlocked ? a.icon : '🔒'}</div>
        <div class="ach-info">
          <strong>${unlocked ? a.title : '???'}</strong>
          <span>${unlocked ? a.subtitle : 'Сотри карточку в календаре'}</span>
        </div>
      `;
      achGrid.appendChild(card);
    });
    achModalSummary.textContent = `Открыто ${state.unlockedAch.size} из ${ACHIEVEMENTS.length}`;
    achModal.classList.remove('hidden');
    state.modalOpen = true;
    audio.playButton();
  }

  function openFinaleModal() {
    closeCalendar();
    unlockAchievement('new_year_2027');
    const total = MONTHS.reduce((sum, m) => sum + m.memories.length, 0);
    finPhotosCount.textContent = `${total}`;
    finMonthsCount.textContent = `${Math.max(state.visitedMonths.size, 12)}/12`;
    finAchCount.textContent = `${state.unlockedAch.size}/${ACHIEVEMENTS.length}`;
    finaleModal.classList.remove('hidden');
    state.modalOpen = true;
    for (let i = 0; i < 4; i++) {
      setTimeout(() => { spawnFireworkBurst(); audio.playFirework(); }, i * 380);
    }
  }

  // ==================== EVENT LISTENERS ====================
  function openGift() {
    if (state.phase !== 'gift') return;
    audio.playGiftOpen();
    audio.startMusic(); // start cozy calm background music!
    giftScreen.classList.add('opening');
    state.phase = 'title';
    setTimeout(() => giftScreen.classList.add('hidden'), 600);
  }
  giftBox.addEventListener('click', openGift);
  giftBox.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') openGift();
  });

  // Title screen PLAY -> characters WALK TOWARD EACH OTHER on zoomed village road!
  playBtn.addEventListener('click', () => {
    if (state.phase !== 'title') return;
    audio.playStart();
    audio.startMusic();
    titleScreen.classList.add('leaving');
    state.phase = 'introWalk';
    state.introGap = Math.min(130, lw * 0.42);
    state.introMeetTimer = 0;
    setTimeout(() => titleScreen.classList.add('hidden'), 500);
  });

  drawerToggle.addEventListener('click', () => {
    const collapsed = monthList.classList.toggle('collapsed');
    drawerArrow.textContent = collapsed ? '▸' : '▾';
  });

  achievementsBtn.addEventListener('click', openAchievementsModal);
  closeAchModal.addEventListener('click', () => { achModal.classList.add('hidden'); state.modalOpen = false; });
  achCloseBtn.addEventListener('click', () => { achModal.classList.add('hidden'); state.modalOpen = false; });

  muteBtn.addEventListener('click', () => {
    const muted = audio.toggleMute();
    muteBtn.textContent = muted ? '🔇' : '🔊';
  });

  prevMonthBtn.addEventListener('click', () => {
    if (state.currentMonth > 0 && state.phase === 'map') {
      audio.playButton();
      goToMonth(state.currentMonth - 1, false);
    }
  });
  nextMonthBtn.addEventListener('click', () => {
    if (state.currentMonth < 11 && state.phase === 'map') {
      audio.playButton();
      goToMonth(state.currentMonth + 1, false);
    }
  });

  mainActionBtn.addEventListener('click', () => {
    if (state.phase !== 'map' || state.isWalking || state.chestOpeningIdx !== null) return;
    const m = MONTHS[state.currentMonth];
    if (!state.visitedMonths.has(m.index)) triggerChestOpen(m.index);
    else if (m.index < 11) { audio.playButton(); goToMonth(m.index + 1, false); }
    else startFinaleClap();
  });

  closeCalendarBtn.addEventListener('click', closeCalendar);
  backToMapBtn.addEventListener('click', closeCalendar);
  calFinaleBtn.addEventListener('click', startFinaleClap);

  closePolaroidBtn.addEventListener('click', closePolaroid);
  polBackBtn.addEventListener('click', closePolaroid);
  polPrevBtn.addEventListener('click', () => {
    const m = MONTHS[state.activePolaroidMonth];
    if (!m) return;
    openPolaroid(state.activePolaroidMonth, (state.activePolaroidIdx - 1 + m.memories.length) % m.memories.length);
  });
  polNextBtn.addEventListener('click', () => {
    const m = MONTHS[state.activePolaroidMonth];
    if (!m) return;
    openPolaroid(state.activePolaroidMonth, (state.activePolaroidIdx + 1) % m.memories.length);
  });

  keepExploringBtn.addEventListener('click', () => { finaleModal.classList.add('hidden'); state.modalOpen = false; });
  replayBtn.addEventListener('click', () => {
    finaleModal.classList.add('hidden');
    state.modalOpen = false;
    state.visitedMonths.clear();
    state.viewedPhotos.clear();
    state.unlockedAch.clear();
    saveState();
    updateAchCounter();
    goToMonth(0, false);
  });

  calendarModal.addEventListener('click', (e) => { if (e.target === calendarModal) closeCalendar(); });
  achModal.addEventListener('click', (e) => { if (e.target === achModal) { achModal.classList.add('hidden'); state.modalOpen = false; } });
  polaroidModal.addEventListener('click', (e) => { if (e.target === polaroidModal) closePolaroid(); });

  // Click chest on canvas!
  canvas.addEventListener('click', (e) => {
    if (state.phase !== 'map' || state.modalOpen) return;
    const rect = canvas.getBoundingClientRect();
    const lx = (e.clientX - rect.left) / pixelScale;
    const ly = (e.clientY - rect.top) / pixelScale;
    const worldX = lx - lw / 2 + state.camX;
    const worldY = ly - lh / 2 + state.camY;

    for (let i = 0; i < MONTHS.length; i++) {
      const p = getStationPos(i);
      if (Math.hypot(worldX - p.x, worldY - (p.y - 6)) < 24) {
        if (state.currentMonth === i && !state.isWalking) triggerChestOpen(i);
        else goToMonth(i, true);
        return;
      }
    }
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!polaroidModal.classList.contains('hidden')) closePolaroid();
      else if (!calendarModal.classList.contains('hidden')) closeCalendar();
      else if (!achModal.classList.contains('hidden')) { achModal.classList.add('hidden'); state.modalOpen = false; }
      else if (!finaleModal.classList.contains('hidden')) { finaleModal.classList.add('hidden'); state.modalOpen = false; }
      return;
    }
    if (state.phase === 'map' && !state.modalOpen) {
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        if (state.currentMonth < 11) goToMonth(state.currentMonth + 1, false);
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        if (state.currentMonth > 0) goToMonth(state.currentMonth - 1, false);
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        mainActionBtn.click();
      }
    }
  });

  // ==================== PARTICLES & WEATHER ====================
  function spawnDust(x, y) {
    state.dust.push({
      x: x + (Math.random() - 0.5) * 6,
      y: y + (Math.random() - 0.5) * 2,
      vy: -6 - Math.random() * 6,
      life: 0.4,
      maxLife: 0.4,
    });
  }

  function spawnFireworkBurst() {
    const colors = ['#ffd94a', '#ff5f87', '#4cc9f0', '#9ef08a', '#ff9f43', '#ffffff'];
    const cx = (Math.random() - 0.5) * lw * 0.7;
    const cy = -lh * 0.28 + (Math.random() - 0.5) * 28;
    const col = colors[Math.floor(Math.random() * colors.length)];
    for (let i = 0; i < 18; i++) {
      const ang = (Math.PI * 2 * i) / 18;
      const spd = 24 + Math.random() * 28;
      state.fireworks.push({ x: cx, y: cy, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, col, life: 0.8 + Math.random() * 0.4, maxLife: 1.2 });
    }
  }

  for (let i = 0; i < 42; i++) {
    state.particles.push({
      x: Math.random() * 500,
      y: Math.random() * 300,
      speed: 12 + Math.random() * 18,
      drift: (Math.random() - 0.5) * 10,
      phase: Math.random() * Math.PI * 2,
    });
  }

  function enterMapFromIntro() {
    state.phase = 'map';
    monthDrawer.classList.remove('hidden');
    hudTopRight.classList.remove('hidden');
    hudBottom.classList.remove('hidden');
    controlsHint.classList.remove('hidden');
    state.currentMonth = 0;
    state.activeOutfit = MONTHS[0].outfit;
    state.activeMood = MONTHS[0].mood;
    buildMonthDrawer();
    updateBottomButton();
    showChapterBanner(MONTHS[0]);
    showSpeech('Пойдём вспоминать наш год?', 3.4);
  }

  // ==================== MAIN PIXEL-BUFFER LOOP ====================
  let lastTs = performance.now();
  function loop(ts) {
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    state.time += dt;

    if (state.phase === 'introWalk') {
      const targetGap = 16;
      if (state.introGap > targetGap) {
        state.introGap = Math.max(targetGap, state.introGap - dt * 52);
        state.walkPhase += dt * 11;
        state.stepTimer -= dt;
        if (state.stepTimer <= 0) {
          state.stepTimer = 0.22;
          audio.playStep();
          spawnDust(state.charX - state.introGap / 2, state.charY);
          spawnDust(state.charX + state.introGap / 2, state.charY);
        }
      } else {
        state.introMeetTimer += dt;
        if (state.introMeetTimer > 1.0) enterMapFromIntro();
      }
    }

    if (state.phase === 'map' && state.isWalking) {
      const dest = getStationPos(state.targetMonth);
      const tx = dest.x;
      const ty = dest.y + 18;
      const dx = tx - state.charX;
      const dy = ty - state.charY;
      const dist = Math.hypot(dx, dy);
      const speed = 112;

      const approxIdx = Math.max(0, Math.min(11, Math.round((state.charX - WORLD_START_X) / STATION_SPACING)));
      if (approxIdx !== state.currentMonth) {
        state.currentMonth = approxIdx;
        state.activeOutfit = MONTHS[approxIdx].outfit;
        state.activeMood = MONTHS[approxIdx].mood;
        buildMonthDrawer();
      }

      if (dist <= speed * dt + 1) {
        state.charX = tx;
        state.charY = ty;
        onArriveMonth(state.targetMonth);
      } else {
        state.charX += (dx / dist) * speed * dt;
        state.charY += (dy / dist) * speed * dt;
        state.walkPhase += dt * 11;
        state.stepTimer -= dt;
        if (state.stepTimer <= 0) {
          state.stepTimer = 0.2;
          audio.playStep();
          spawnDust(state.charX, state.charY);
        }
      }
    }

    const targetCamX = state.phase === 'map' ? state.charX : firstStation.x;
    const targetCamY = state.phase === 'map' ? (state.charY - 12) : (firstStation.y - 2);
    state.camX += (targetCamX - state.camX) * Math.min(1, dt * 6);
    state.camY += (targetCamY - state.camY) * Math.min(1, dt * 6);

    // Animate chest opening!
    if (state.chestOpeningIdx !== null) {
      const ci = state.chestOpeningIdx;
      state.chestOpenTimer += dt;
      state.chestOpenAnim[ci] = Math.min(1, state.chestOpenTimer / 0.45);
      if (state.chestOpenTimer >= 0.56) {
        state.chestOpeningIdx = null;
        openCalendar(ci);
      }
    }
    // Keep already visited chests visibly open!
    for (let i = 0; i < MONTHS.length; i++) {
      if (state.visitedMonths.has(i) && state.chestOpenAnim[i] < 1) {
        state.chestOpenAnim[i] = Math.min(1, state.chestOpenAnim[i] + dt * 3);
      }
    }

    // Animate Finale Clap in front of 2027 sign!
    if (state.phase === 'finaleClap') {
      const dec = getStationPos(11);
      const goalX = dec.x + 56;
      const goalY = dec.y + 18;
      state.charX += (goalX - state.charX) * Math.min(1, dt * 3.5);
      state.charY += (goalY - state.charY) * Math.min(1, dt * 3.5);
      state.finaleClapTimer += dt;
      state.fireworkTimer -= dt;
      if (state.fireworkTimer <= 0) {
        state.fireworkTimer = 0.9;
        spawnFireworkBurst();
      }
      if (state.finaleClapTimer >= 2.2) {
        state.phase = 'map';
        openFinaleModal();
      }
    }

    if (state.speechTimer > 0) state.speechTimer -= dt;

    if ((state.currentMonth === 11 && state.phase === 'map') || !finaleModal.classList.contains('hidden')) {
      state.fireworkTimer -= dt;
      if (state.fireworkTimer <= 0) {
        state.fireworkTimer = 1.5 + Math.random() * 1.4;
        spawnFireworkBurst();
      }
    }

    for (let i = state.dust.length - 1; i >= 0; i--) {
      state.dust[i].y += state.dust[i].vy * dt;
      state.dust[i].life -= dt;
      if (state.dust[i].life <= 0) state.dust.splice(i, 1);
    }

    for (let i = state.fireworks.length - 1; i >= 0; i--) {
      const f = state.fireworks[i];
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.vy += 32 * dt;
      f.life -= dt;
      if (f.life <= 0) state.fireworks.splice(i, 1);
    }

    // Update calendar walker couple!
    if (!calendarModal.classList.contains('hidden')) {
      const cw = state.calWalk;
      if (cw.walking) {
        const dx = cw.tx - cw.x;
        const dy = cw.ty - cw.y;
        const dist = Math.hypot(dx, dy);
        const spd = 250;
        if (dist <= spd * dt + 2) {
          cw.x = cw.tx;
          cw.y = cw.ty;
          cw.walking = false;
          cw.delay = 0.28;
        } else {
          cw.x += (dx / dist) * spd * dt;
          cw.y += (dy / dist) * spd * dt;
          cw.walkPhase += dt * 13;
        }
        calWalkerCanvas.style.left = `${cw.x}px`;
        calWalkerCanvas.style.top = `${cw.y}px`;
      } else if (cw.callback) {
        cw.delay -= dt;
        if (cw.delay <= 0) {
          const fn = cw.callback;
          cw.callback = null;
          fn();
        }
      }
      renderCalendarWalker();
    }

    renderWorld(dt);
    renderPolaroidMiniSprite();
    renderCalendarStamp();
    requestAnimationFrame(loop);
  }

  function renderWorld(dt) {
    // 1) Draw entire world onto LOW-RES buffer!
    const ox = Math.round(lw / 2 - state.camX);
    const oy = Math.round(lh / 2 - state.camY);

    // Banded seasonal ground
    const sw = 10;
    for (let sx = 0; sx < lw + sw; sx += sw) {
      lctx.fillStyle = getGroundColorAtX(sx - ox);
      lctx.fillRect(sx, 0, sw, lh);
    }

    lctx.save();
    lctx.translate(ox, oy);

    // Ground pixel tile details (grass tufts, wildflowers, snow glints, mossy puddles)
    const tileSz = 16;
    const gx0 = Math.floor((state.camX - lw / 2) / tileSz) * tileSz;
    const gx1 = state.camX + lw / 2 + tileSz;
    const gy0 = Math.floor((state.camY - lh / 2) / tileSz) * tileSz;
    const gy1 = state.camY + lh / 2 + tileSz;
    for (let gx = gx0; gx < gx1; gx += tileSz) {
      for (let gy = gy0; gy < gy1; gy += tileSz) {
        const s = rand(gx * 0.37 + gy * 0.71);
        PA.drawGroundTile(lctx, gx, gy, getSeasonAtX(gx), s);
      }
    }

    // Winding cobblestone road (echoing the reference screenshot!)
    for (let wx = WORLD_START_X - 180; wx <= WORLD_START_X + 12 * STATION_SPACING; wx += 11) {
      const idxF = (wx - WORLD_START_X) / STATION_SPACING;
      const wy = Math.round(Math.sin(Math.max(0, Math.min(11, idxF)) * 0.72) * 20) + 18;
      const s = getSeasonAtX(wx);
      const sd = rand(wx * 1.3);
      // Warm/dark dirt border
      lctx.fillStyle = s === 'storm' ? '#232830' : (s === 'winter' || s === 'newyear' ? '#6a758c' : '#4a3d33');
      lctx.fillRect(wx - 1, wy - 13, 13, 27);
      // Staggered stone slabs
      PA.drawCobblePatch(lctx, wx, wy - 11, 10, 7, s, sd);
      PA.drawCobblePatch(lctx, wx + (sd > 0.5 ? 2 : -1), wy - 3, 10, 7, s, 1 - sd);
      PA.drawCobblePatch(lctx, wx, wy + 5, 10, 7, s, rand(wx * 2.1));
    }

    // Little golden dots between months
    lctx.fillStyle = '#ffd94a';
    for (let i = 0; i < 11; i++) {
      const a = getStationPos(i);
      const b = getStationPos(i + 1);
      for (let st = 1; st <= 5; st++) {
        const t = st / 6;
        lctx.fillRect(Math.round(a.x + (b.x - a.x) * t), Math.round(a.y + (b.y - a.y) * t + 18), 2, 1);
      }
    }

    // Collect depth-sorted drawables
    const drawables = [];
    for (const pr of worldProps) {
      if (Math.abs(pr.x - state.camX) > lw * 0.75) continue;
      drawables.push({ y: pr.y, draw: () => drawWorldProp(pr) });
    }

    const chestLabels = [];
    for (let i = 0; i < MONTHS.length; i++) {
      const m = MONTHS[i];
      const p = getStationPos(i);
      if (Math.abs(p.x - state.camX) > lw * 0.8) continue;
      drawables.push({
        y: p.y + 2,
        draw: () => {
          PA.drawChest(lctx, p.x, p.y + 2, {
            openProgress: state.chestOpenAnim[i] || 0,
            active: state.phase === 'map' && state.currentMonth === i,
            visited: state.visitedMonths.has(i),
            isEmpty: m.emptyState && m.emptyState.theme === 'sad',
            time: state.time,
          });
        },
      });
      chestLabels.push({
        sx: (p.x + ox) * pixelScale,
        sy: (p.y + oy + 8) * pixelScale,
        text: m.name,
        active: state.phase === 'map' && state.currentMonth === i,
      });
    }

    state.dust.forEach((d) => {
      drawables.push({
        y: d.y + 1,
        draw: () => {
          lctx.fillStyle = `rgba(255,250,235,${Math.max(0, d.life / d.maxLife) * 0.8})`;
          lctx.fillRect(Math.round(d.x), Math.round(d.y), 2, 2);
        },
      });
    });

    let tagPositions = null;
    drawables.push({
      y: state.charY,
      draw: () => {
        const isTitleOrIntro = state.phase === 'title' || state.phase === 'introWalk' || state.phase === 'gift';
        const showGap = isTitleOrIntro ? state.introGap : null;
        const mood = isTitleOrIntro
          ? (state.phase === 'introWalk' && state.introGap <= 18 ? 'holding_happy' : 'meet_shy')
          : state.activeMood;
        const outfit = isTitleOrIntro ? 'winter_default' : state.activeOutfit;
        const walking = state.phase === 'introWalk' ? state.introGap > 17 : state.isWalking;

        // Dashed pixel gap indicator on Title Screen!
        if (state.phase === 'title') {
          lctx.fillStyle = 'rgba(255,255,255,0.85)';
          const left = Math.round(state.charX - state.introGap / 2 + 10);
          const right = Math.round(state.charX + state.introGap / 2 - 10);
          for (let dx = left; dx < right; dx += 6) {
            lctx.fillRect(dx, state.charY - 12, 3, 1);
          }
        }

        const res = PA.drawCouple(lctx, state.charX, state.charY, {
          outfitKey: outfit,
          mood,
          gap: showGap,
          isWalking: walking,
          walkPhase: state.walkPhase,
          time: state.time,
          showEffects: state.phase === 'map' || (state.phase === 'introWalk' && state.introGap <= 18),
          nameHim: NAMES.him,
          nameHer: NAMES.her,
        });

        tagPositions = {
          himX: (res.him.cx + ox) * pixelScale,
          himY: (res.him.headTopY + oy) * pixelScale,
          herX: (res.her.cx + ox) * pixelScale,
          herY: (res.her.headTopY + oy) * pixelScale,
          centerX: (state.charX + ox) * pixelScale,
          topY: (Math.min(res.him.headTopY, res.her.headTopY) + oy) * pixelScale,
        };
      },
    });

    drawables.sort((a, b) => a.y - b.y);
    drawables.forEach((d) => d.draw());

    lctx.restore();

    // Storm tint & soft lightning flash in July / August
    const curSeason = MONTHS[state.currentMonth].season;
    if (state.phase === 'map' && curSeason === 'storm') {
      lctx.fillStyle = 'rgba(18, 20, 34, 0.25)';
      lctx.fillRect(0, 0, lw, lh);
      if (Math.sin(state.time * 4.7) > 0.992) {
        lctx.fillStyle = 'rgba(255, 255, 210, 0.22)';
        lctx.fillRect(0, 0, lw, lh);
      }
    }

    // Seasonal weather particles on the LOW-RES buffer so even snow/rain is chunky pixel art!
    const wSeason = state.phase === 'map' ? curSeason : 'winter';
    state.particles.forEach((p) => {
      const mult = wSeason === 'storm' ? 5.2 : 1;
      p.y += p.speed * mult * dt;
      p.x += (p.drift + Math.sin(state.time * 1.4 + p.phase) * 6) * dt;
      if (p.y > lh + 6) { p.y = -4; p.x = Math.random() * lw; }
      if (p.x > lw + 6) p.x = -4;
      if (p.x < -6) p.x = lw + 4;

      if (wSeason === 'storm') { lctx.fillStyle = '#9ecae6'; lctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 5); }
      else if (wSeason === 'spring') { lctx.fillStyle = '#ffb8d4'; lctx.fillRect(Math.round(p.x), Math.round(p.y), 2, 1); }
      else if (wSeason === 'summer') { lctx.fillStyle = 'rgba(255,248,160,0.65)'; lctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1); }
      else if (wSeason === 'autumn' || wSeason === 'late_autumn') { lctx.fillStyle = p.phase > 3 ? '#e87a2c' : '#f5c03d'; lctx.fillRect(Math.round(p.x), Math.round(p.y), 2, 1); }
      else { lctx.fillStyle = 'rgba(255,255,255,0.9)'; lctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1); }
    });

    // Pixel fireworks in December / Finale!
    state.fireworks.forEach((f) => {
      lctx.globalAlpha = Math.max(0, f.life / f.maxLife);
      lctx.fillStyle = f.col;
      lctx.fillRect(Math.round(lw / 2 + f.x), Math.round(lh / 2 + f.y), 2, 2);
    });
    lctx.globalAlpha = 1;

    // 2) BLIT LOW-RES BUFFER UP TO FULL SCREEN WITH ZERO BLUR!
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, vw, vh);
    ctx.drawImage(lowCanvas, 0, 0, lw, lh, 0, 0, vw, vh);

    // 3) Draw crisp pixel-font Cyrillic labels OVER the upscaled art (super sharp & readable!)
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.font = 'bold 10px "Press Start 2P", monospace';
    chestLabels.forEach((lbl) => {
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#120f18';
      ctx.strokeText(lbl.text, lbl.sx, lbl.sy);
      ctx.fillStyle = lbl.active ? '#ffd94a' : '#ffffff';
      ctx.fillText(lbl.text, lbl.sx, lbl.sy);
    });

    if (tagPositions) {
      ctx.textBaseline = 'bottom';
      ctx.font = 'bold 11px "Press Start 2P", monospace';
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#120f18';
      ctx.strokeText(NAMES.him, tagPositions.himX, tagPositions.himY - 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(NAMES.him, tagPositions.himX, tagPositions.himY - 4);

      ctx.strokeText(NAMES.her, tagPositions.herX, tagPositions.herY - 4);
      ctx.fillText(NAMES.her, tagPositions.herX, tagPositions.herY - 4);

      // Speech bubble
      const showMsg = (state.phase === 'map' && state.speechTimer > 0 && state.speechText && !state.modalOpen)
        ? state.speechText
        : (state.phase === 'introWalk' && state.introGap <= 18 ? 'Наконец-то вместе!' : '');
      if (showMsg) {
        drawSpeechBubble(ctx, tagPositions.centerX, tagPositions.topY - 46, showMsg);
      }
    }
    ctx.restore();
  }

  function drawWorldProp(pr) {
    switch (pr.type) {
      case 'pine_snow': PA.drawPineTree(lctx, pr.x, pr.y, true); break;
      case 'pine_green': PA.drawPineTree(lctx, pr.x, pr.y, false); break;
      case 'pine_dark': PA.drawRoundTree(lctx, pr.x, pr.y, '#21332e', '#304740', '#48665c', '#33241c'); break;
      case 'birch': PA.drawRoundTree(lctx, pr.x, pr.y, '#4a7a42', '#6fa362', '#9ac98b', '#dedbd1'); break;
      case 'birch_autumn': PA.drawRoundTree(lctx, pr.x, pr.y, '#a37120', '#d49a35', '#f0c456', '#dedbd1'); break;
      case 'blossom': PA.drawRoundTree(lctx, pr.x, pr.y, '#c96f8f', '#f09bb8', '#ffd1e1', '#543927'); break;
      case 'oak_spring': PA.drawRoundTree(lctx, pr.x, pr.y, '#2c6e37', '#499e4d', '#78cc70', '#543927'); break;
      case 'oak_summer': PA.drawRoundTree(lctx, pr.x, pr.y, '#235e28', '#3c8c3d', '#6cc25d', '#543927'); break;
      case 'oak_storm': PA.drawRoundTree(lctx, pr.x, pr.y, '#283633', '#3b4f49', '#526b62', '#33241c'); break;
      case 'maple': PA.drawRoundTree(lctx, pr.x, pr.y, '#8f371e', '#cc5c33', '#f08e48', '#4d3221'); break;
      case 'maple_dark': PA.drawRoundTree(lctx, pr.x, pr.y, '#6b2a19', '#99472b', '#c4653d', '#3b261b'); break;
      case 'house': PA.drawHouse(lctx, pr.x, pr.y, pr.season); break;
      case 'lamp': PA.drawLampPost(lctx, pr.x, pr.y, pr.glow); break;
      case 'sign': PA.drawSign(lctx, pr.x, pr.y, pr.text); break;
      case 'snowman': PA.drawSnowman(lctx, pr.x, pr.y); break;
      case 'xmas': PA.drawChristmasTree(lctx, pr.x, pr.y, state.time); break;
    }
  }

  function drawSpeechBubble(c, cx, bottomY, text) {
    c.save();
    c.font = 'bold 10px "Press Start 2P", monospace';
    const w = Math.max(120, c.measureText(text).width + 24);
    const h = 30;
    const x = cx - w / 2;
    const y = bottomY - h;
    c.fillStyle = '#120f18';
    c.fillRect(x - 4, y - 4, w + 8, h + 8);
    c.fillRect(cx - 6, bottomY, 12, 8);
    c.fillStyle = '#fff9e6';
    c.fillRect(x, y, w, h);
    c.fillRect(cx - 4, bottomY - 2, 8, 6);
    c.fillStyle = '#120f18';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(text, cx, y + h / 2 + 1);
    c.restore();
  }

  // Animated chunky pixel portrait inside Polaroid (shows exact outfit + ? ? on May 19!)
  function renderPolaroidMiniSprite() {
    if (polaroidModal.classList.contains('hidden')) return;
    const m = MONTHS[state.activePolaroidMonth];
    if (!m) return;
    const mem = m.memories[state.activePolaroidIdx];
    if (!mem) return;

    const pctx = polaroidSpriteCanvas.getContext('2d');
    const pw = polaroidSpriteCanvas.width;
    const ph = polaroidSpriteCanvas.height;
    pctx.clearRect(0, 0, pw, ph);
    pctx.imageSmoothingEnabled = false;

    if (mem.mood === 'angry') pctx.fillStyle = '#d9c5c9';
    else if (mem.mood === 'masks_happy') pctx.fillStyle = '#d9ebde';
    else if (mem.mood === 'holding_question') pctx.fillStyle = '#e2ebd8';
    else if (mem.mood === 'festive_holding') pctx.fillStyle = '#d7e2f2';
    else pctx.fillStyle = '#e6dbbe';
    pctx.fillRect(0, 0, pw, ph);

    pctx.fillStyle = 'rgba(0,0,0,0.12)';
    pctx.fillRect(0, ph - 8, pw, 8);

    PA.drawCouple(pctx, Math.round(pw / 2), ph - 4, {
      outfitKey: mem.outfit,
      mood: mem.mood,
      scale: 2,
      isWalking: false,
      time: state.time,
      showEffects: true,
    });
  }

  function renderCalendarWalker() {
    const m = MONTHS[state.activeModalMonth];
    if (!m) return;
    const wctx = calWalkerCanvas.getContext('2d');
    const ww = calWalkerCanvas.width;
    const wh = calWalkerCanvas.height;
    wctx.clearRect(0, 0, ww, wh);
    wctx.imageSmoothingEnabled = false;
    PA.drawCouple(wctx, Math.round(ww / 2), wh - 2, {
      outfitKey: m.outfit,
      mood: m.mood,
      scale: 1,
      isWalking: state.calWalk.walking,
      walkPhase: state.calWalk.walkPhase,
      time: state.time,
      showEffects: false,
    });
  }

  // Animated pixel stamp inside Calendar (handshake before May 19, kissing couple from May 19+, angry smiley July/Aug!)
  function renderCalendarStamp() {
    if (calendarModal.classList.contains('hidden')) return;
    const m = MONTHS[state.activeModalMonth];
    if (!m) return;
    const cctx = calStampCanvas.getContext('2d');
    const cw = calStampCanvas.width;
    const ch = calStampCanvas.height;
    cctx.clearRect(0, 0, cw, ch);
    cctx.imageSmoothingEnabled = false;

    if (m.calStamp === 'kiss') {
      cctx.fillStyle = '#f5e1e8';
      cctx.fillRect(0, 0, cw, ch);
      PA.drawCouple(cctx, Math.round(cw / 2), ch - 4, {
        outfitKey: m.outfit,
        mood: 'kiss',
        scale: 2,
        isWalking: false,
        time: state.time,
        showEffects: true,
      });
    } else if (m.calStamp === 'angry') {
      cctx.fillStyle = '#f2dada';
      cctx.fillRect(0, 0, cw, ch);
      PA.drawPixelAngrySmiley(cctx, cw / 2, ch / 2, 4);
    } else {
      cctx.fillStyle = '#e2eaf5';
      cctx.fillRect(0, 0, cw, ch);
      PA.drawPixelHandshake(cctx, cw / 2, ch / 2, 3);
    }
  }

  updateAchCounter();
  requestAnimationFrame(loop);
})();
