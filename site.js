'use strict';
(() => {
  const REPO = 'ElloboDK/KeyCat';
  const LATEST = `https://github.com/${REPO}/releases/latest/download/`;
  const $ = id => document.getElementById(id);

  // Which installer to offer. iPads report themselves as Macs, so touch screens are left out.
  function detectOS() {
    const ua = navigator.userAgent;
    const platform = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '';
    if (/Android|iPhone|iPad|iPod/i.test(ua) || (/Mac/.test(platform) && navigator.maxTouchPoints > 1)) return 'mobile';
    if (/Win/i.test(platform) || /Windows/.test(ua)) return 'win';
    if (/Mac/i.test(platform) || /Mac OS X/.test(ua)) return 'mac';
    if (/Linux/i.test(platform) || /Linux/.test(ua)) return 'linux';
    return 'other';
  }
  const APPLE = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16.37 12.6c-.02-2.2 1.8-3.26 1.88-3.31-1.03-1.5-2.62-1.7-3.18-1.73-1.35-.14-2.64.8-3.33.8-.69 0-1.74-.78-2.87-.76-1.47.02-2.83.86-3.59 2.18-1.53 2.66-.39 6.6 1.1 8.75.73 1.05 1.6 2.24 2.73 2.2 1.1-.05 1.51-.71 2.84-.71 1.32 0 1.7.71 2.86.69 1.18-.02 1.93-1.07 2.65-2.13.84-1.22 1.18-2.4 1.2-2.46-.03-.01-2.3-.88-2.3-3.52zM14.2 6.13c.6-.73 1.01-1.75.9-2.76-.87.04-1.92.58-2.54 1.31-.56.64-1.05 1.67-.92 2.66.97.08 1.96-.49 2.56-1.21z"/></svg>';
  const WINDOWS = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 5.1l7.4-1v7.1H3V5.1zm0 13.8l7.4 1v-7H3v6zm8.3 1.1L21 21.3v-8.4h-9.7v7.1zm0-15.9v7.2H21V2.7l-9.7 1.4z"/></svg>';

  // For each system: its installer, button text, icon, and the other installers offered beside it.
  const OFFERS = {
    mac: { file: 'KeyCat-macOS.zip', label: '下载 macOS 版', sub: 'macOS 13+ · Intel / Apple 芯片', ico: APPLE, alt: '<a href="#install">终端一键安装</a> · ' },
    win: { file: 'KeyCat-Windows-Setup.exe', label: '下载 Windows 版', sub: 'Windows 10 / 11 · 64 位', ico: WINDOWS, alt: '' },
    linux: { file: 'KeyCat-Linux.deb', label: '下载 Linux 版', sub: 'Ubuntu / Debian · 64 位 · X11', ico: null, alt: '<a href="#install">终端一键安装</a> · <a href="' + LATEST + 'KeyCat-Linux.AppImage">AppImage</a> · ' },
  };
  const NAMES = { mac: 'macOS 版', win: 'Windows 版' };

  const os = detectOS();
  const offer = OFFERS[os];
  if (offer) {
    $('dl').href = LATEST + offer.file;
    if (offer.ico) $('dl-ico').outerHTML = offer.ico;
    $('dl-label').textContent = offer.label;
    $('dl-sub').textContent = offer.sub;
    const others = Object.keys(NAMES).filter(k => k !== os).map(k => `<a href="${LATEST + OFFERS[k].file}">${NAMES[k]}</a>`);
    $('dl-alt').innerHTML = offer.alt + `也有 ${others.join('、')}`;
    const card = $('os-' + os);
    card.classList.add('mine');
    card.querySelector('.tag').hidden = false;
    card.parentNode.prepend(card);
  } else {
    $('dl').href = '#install';
    // A phone cannot scan its own screen: in WeChat the code can be long-pressed, elsewhere saved
    // and picked from the album in WeChat's scanner.
    if (os === 'mobile') $('feed-how').textContent = /MicroMessenger/i.test(navigator.userAgent) ? '长按赞赏码识别，多少都行。' : '保存图片，在微信「扫一扫」里从相册选它，多少都行。';
    $('dl-label').textContent = os === 'mobile' ? '在电脑上安装' : '选择安装包';
    $('dl-sub').textContent = os === 'mobile' ? 'KeyCat 是 Mac / Windows / Linux 桌面应用' : '支持 macOS、Windows 和 Linux';
  }

  for (const b of document.querySelectorAll('.copy')) {
    b.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText($(b.dataset.copy).textContent);
        b.textContent = '已复制';
      } catch (e) {
        getSelection().selectAllChildren($(b.dataset.copy));
        b.textContent = '已选中';
      }
      setTimeout(() => { b.textContent = '复制'; }, 1600);
    });
  }

  // Downloads: every macOS zip and Windows and Linux installer across all releases. stats.json is written
  // when the site deploys (and every half hour after), so the number shows even when the GitHub
  // API turns a visitor away: without a token it allows 60 requests an hour per IP, which a
  // shared office or carrier address runs through quickly. The live count then replaces it.
  let shown = false;
  function showStats(s) {
    if (!s || typeof s.downloads !== 'number') return;
    if (shown) $('downloads').textContent = s.downloads.toLocaleString('zh-CN');
    else animate($('downloads'), s.downloads);
    shown = true;
    // Only the stats.json copy carries `updated`; say how old it is. The live count has no such note.
    $('downloads-note').textContent = s.updated
      ? `累计下载 · 截至 ${new Date(s.updated).toLocaleString('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}`
      : '累计下载';
    if (s.version) $('version').textContent = s.version;
    if (s.published) {
      const d = new Date(s.published).toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' });
      $('released').textContent = `最新版本 · ${d}`;
    }
  }
  function animate(el, n) {
    const start = performance.now(), ms = 900;
    const step = t => {
      const u = Math.min(1, (t - start) / ms), e = 1 - (1 - u) ** 3;
      el.textContent = Math.round(n * e).toLocaleString('zh-CN');
      if (u < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  async function live() {
    const KEY = 'keycat.stats';
    try {
      const cached = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (cached && Date.now() - cached.at < 10 * 60 * 1000) return cached;
    } catch (e) { /* storage unavailable */ }
    const res = await fetch(`https://api.github.com/repos/${REPO}/releases?per_page=100`, { headers: { Accept: 'application/vnd.github+json' } });
    if (!res.ok) throw new Error(res.status);
    const releases = (await res.json()).filter(r => !r.draft && !r.prerelease);
    let downloads = 0;
    for (const r of releases) for (const a of r.assets) if (/\.(zip|exe|AppImage|deb)$/i.test(a.name)) downloads += a.download_count;
    const s = { at: Date.now(), downloads, version: releases[0] && releases[0].tag_name, published: releases[0] && releases[0].published_at };
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* storage unavailable */ }
    return s;
  }
  // Whichever comes first shows; the live count wins if it arrives later.
  function loadStats() {
    fetch('stats.json', { cache: 'no-cache' }).then(r => (r.ok ? r.json() : null))
      .then(s => { if (!shown) showStats(s); }).catch(() => {});
    live().then(showStats).catch(() => {});
  }
  loadStats();

  // The live cat: the same scene the apps draw, fed this page's keyboard and mouse.
  const COATS = [['黑猫', 'black', '#151515'], ['奶牛猫', 'tuxedo', 'linear-gradient(135deg,#1a1a1a 50%,#f8f7f2 50%)'],
    ['橘猫', 'orange', '#eda25a'], ['蓝灰猫', 'grey', '#8995a4'], ['白猫', 'white', '#fbf9f3'],
    ['三花猫', 'calico', 'conic-gradient(#e5964a 0 33%,#2b2522 0 66%,#fbf8f1 0)'], ['暹罗猫', 'siamese', 'radial-gradient(#4b3428 40%,#f0e4cf 42%)'],
    ['布偶猫', 'ragdoll', 'radial-gradient(#fdfbf7 30%,#6f5242 32%)'], ['德文卷毛猫', 'devon', '#b3a8ad'],
    ['美短银虎斑', 'silver', 'repeating-linear-gradient(60deg,#c7ccd1 0 3px,#2e3136 3px 5px)'],
    ['狸花猫', 'lihua', 'repeating-linear-gradient(60deg,#a98a62 0 3px,#3d2f22 3px 5px)'],
    ['金渐层', 'goldshade', 'linear-gradient(#94653a,#ecc07c 55%,#fbeed6)'], ['银渐层', 'silvershade', 'linear-gradient(#7c838b,#eceef0 55%,#fbfbfb)'],
    ['缅因猫', 'maine', 'repeating-linear-gradient(60deg,#a97c4c 0 3px,#4a3322 3px 5px)']];
  const frame = $('cat'), stage = $('stage');
  const cat = () => frame.contentWindow && frame.contentWindow.cat;
  let coat = 'black';
  try { coat = localStorage.getItem('keycat.coat') || 'black'; } catch (e) { /* storage unavailable */ }
  for (const [name, id, swatch] of COATS) {
    const b = document.createElement('button');
    b.className = 'coat';
    b.innerHTML = `<i style="background:${swatch}"></i>${name}`;
    b.setAttribute('aria-pressed', id === coat);
    b.addEventListener('click', () => {
      coat = id;
      for (const o of document.querySelectorAll('.coat')) o.setAttribute('aria-pressed', o === b);
      cat() && cat().options({ coat });
      try { localStorage.setItem('keycat.coat', coat); } catch (e) { /* storage unavailable */ }
    });
    $('coats').append(b);
  }
  frame.addEventListener('load', () => cat() && cat().options({ coat, style: '2d' }));

  let hint = false;
  const used = () => { if (!hint) { hint = true; setTimeout(() => $('hint').classList.add('gone'), 1500); } };
  const local = e => { const r = frame.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  let down = false, petting = false;
  addEventListener('pointermove', e => {
    const c = cat();
    if (!c) return;
    const [x, y] = local(e);
    c.cursor(x, y);
    c.mouseMove(e.movementX || 0, e.movementY || 0);
    const hit = c.hitTest(x, y);
    stage.classList.toggle('hand', hit !== 'none');
    if (petting) c.pet(true, x);
  });
  addEventListener('pointerdown', e => {
    const c = cat();
    if (!c || e.button !== 0) return;
    const [x, y] = local(e);
    down = true;
    if (c.hitTest(x, y) === 'pet') { petting = true; c.pet(true, x); used(); stage.classList.add('down'); }
    else c.mouseButton(true);
  });
  addEventListener('pointerup', () => {
    const c = cat();
    if (!c || !down) return;
    down = false;
    stage.classList.remove('down');
    if (petting) { petting = false; c.pet(false, 0); } else c.mouseButton(false);
  });
  const typing = e => e.target.closest && e.target.closest('input, textarea, [contenteditable]');
  addEventListener('keydown', e => {
    if (typing(e) || e.repeat || !cat()) return;
    // Space would scroll the page; here it is the tail's key.
    if (e.code === 'Space' && !e.target.closest('button, a')) e.preventDefault();
    cat().key(e.code, true);
    used();
  });
  addEventListener('keyup', e => { if (!typing(e) && cat()) cat().key(e.code, false); });
  addEventListener('blur', () => { const c = cat(); if (c) c.reset(); });
})();
