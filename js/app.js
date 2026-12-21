(() => {
  const $ = s => document.querySelector(s);
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const D = window.DISHES, ING = window.ING, BASES = window.BASES, N = D.length;
  const ingById = Object.fromEntries(ING.map(r => [r[0], r]));
  let lang = new URLSearchParams(location.search).get('lang');
  if (!L[lang]) lang = (navigator.language || 'ru').slice(0, 2) === 'uz' ? 'uz' : (navigator.language || '').startsWith('en') ? 'en' : 'ru';
  const T = () => L[lang];
  const li = r => r[{ ru: 1, uz: 2, en: 3 }[lang]];
  const fmt = n => n.toLocaleString('ru-RU').replace(/\u00a0/g, ' ');
  const money = n => `${fmt(n)} ${T().sum}`;
  const ingImg = id => `img/ing/${id}.webp`;

  /* ---------- toast + tray ---------- */
  const tray = [];
  let toastT;
  function toast(msg) {
    const el = $('#toast'); el.textContent = msg; el.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2200);
  }
  function addTray(item) {
    tray.push(item);
    $('#tray-n').textContent = tray.length;
    const t = $('.tray'); t.classList.remove('bump'); void t.offsetWidth; t.classList.add('bump');
    renderTray(); toast(T().toastAdd(item.name));
  }
  function renderTray() {
    $('#tray-list').innerHTML = tray.map(i => `<li><span>${i.name}</span><span>${money(i.price)}</span></li>`).join('') +
      (tray.length ? `<li><b>${T().total}</b><b>${money(tray.reduce((a, b) => a + b.price, 0))}</b></li>` : '');
  }

  /* ---------- 1. hero ---------- */
  const hero = $('#hero'), stage = $('#stage');
  hero.style.setProperty('--n', N);
  let cur = 0, size = 0, front = $('#bowl-a'), back = $('#bowl-b'), busy = null;
  const flies = $('#flies');
  const dots = $('#dots');
  D.forEach((d, i) => {
    const b = document.createElement('button'); b.type = 'button';
    b.setAttribute('aria-label', d.word); b.onclick = () => goDish(i);
    dots.appendChild(b);
  });
  [...D.map(d => `img/${d.id}.webp`)].forEach(s => { const i = new Image(); i.src = s; });

  function ringWord(w) {
    const reps = Math.max(4, Math.round(2513 / (w.length * 70 + 130)));
    return Array(reps).fill(w).join(' ✺ ') + ' ✺ ';
  }
  function setVars(d) {
    const r = document.documentElement.style;
    r.setProperty('--bg', d.bg); r.setProperty('--ink', d.ink); r.setProperty('--hi', d.hi);
    document.querySelector('meta[name=theme-color]').content = d.bg;
  }
  function fillDish(i) {
    const d = D[i], t = T();
    $('#d-i').textContent = String(i + 1).padStart(2, '0');
    $('#d-word').textContent = d.word;
    $('#d-lead').textContent = t.dishLead[i];
    $('#d-text').textContent = t.dishText[i];
    $('#d-chips').innerHTML = d.ing.map(id => `<li><img src="${ingImg(id)}" alt="">${li(ingById[id])}</li>`).join('');
    $('#ring-t').textContent = ringWord(d.word);
    [...dots.children].forEach((b, k) => b.setAttribute('aria-current', k === i));
    fillPrice();
  }
  function fillPrice() {
    const d = D[cur], t = T();
    $('#d-price').textContent = money(d.price[size]);
    $('#d-meta').textContent = `${d.g[size]} ${t.g} · ${d.kcal[size]} ${t.kcal}`;
    const a = $('#d-add'); a.classList.remove('done'); $('#d-add-t').textContent = t.add;
  }
  function buildFlies(i) {
    flies.innerHTML = '';
    D[i].ing.forEach((id, k) => {
      const f = document.createElement('div'); f.className = 'fly';
      f.innerHTML = `<img src="${ingImg(id)}" alt="">`;
      f.dataset.a = (k / D[i].ing.length) * 360 + 18;
      flies.appendChild(f);
    });
  }
  function bowlCenter() {
    const r = $('#bowl-wrap').getBoundingClientRect(), s = stage.getBoundingClientRect();
    return [r.left + r.width / 2 - s.left, r.top + r.height / 2 - s.top];
  }
  function swap(i) {
    if (i === cur) return;
    const dir = i > cur ? 1 : -1, d = D[i];
    cur = i;
    const [cx, cy] = bowlCenter();
    const spill = $('#spill');
    spill.style.setProperty('--cx', cx + 'px'); spill.style.setProperty('--cy', cy + 'px');
    spill.style.background = d.bg;
    if (busy) busy.forEach(a => a.finish());
    back.src = `img/${d.id}.webp`;
    const dur = RM ? 1 : 900;
    const a1 = spill.animate([{ clipPath: `circle(0px at ${cx}px ${cy}px)` }, { clipPath: `circle(${Math.hypot(innerWidth, innerHeight)}px at ${cx}px ${cy}px)` }], { duration: dur * .85, easing: 'cubic-bezier(.6,0,.2,1)', fill: 'forwards' });
    const a2 = front.animate([{ transform: 'none', opacity: 1 }, { transform: `translateY(${dir * -115}%) rotate(${dir * -140}deg) scale(.8)`, opacity: 1 }], { duration: dur, easing: 'cubic-bezier(.6,0,.3,1)', fill: 'forwards' });
    const a3 = back.animate([{ transform: `translateY(${dir * 115}%) rotate(${dir * 160}deg) scale(.8)`, opacity: 1 }, { transform: 'none', opacity: 1 }], { duration: dur, easing: 'cubic-bezier(.2,.9,.3,1.06)', fill: 'forwards' });
    const panel = $('#dish');
    const a4 = panel.animate([{ opacity: 1, transform: 'translateY(-46%)' }, { opacity: 0, transform: `translateY(calc(-46% + ${dir * -24}px))` }], { duration: dur * .35, fill: 'forwards' });
    busy = [a1, a2, a3, a4];
    setTimeout(() => setVars(d), dur * .3);
    a4.onfinish = () => {
      fillDish(i); buildFlies(i);
      if (innerWidth > 820) panel.animate([{ opacity: 0, transform: `translateY(calc(-46% + ${dir * 24}px))` }, { opacity: 1, transform: 'translateY(-46%)' }], { duration: dur * .45, easing: 'cubic-bezier(.22,1,.36,1)' });
      else panel.animate([{ opacity: 0 }, { opacity: 1 }], { duration: dur * .4 });
      a4.cancel();
    };
    a3.onfinish = () => {
      $('#bg').style.background = d.bg;
      a1.cancel(); spill.style.background = 'transparent';
      front.src = back.src; a2.cancel(); a3.cancel(); back.style.opacity = 0; busy = null;
    };
  }
  function heroLocal() {
    const h = hero.offsetHeight - innerHeight;
    return Math.min(1, Math.max(0, (scrollY - hero.offsetTop) / h));
  }
  function goDish(i) {
    const h = hero.offsetHeight - innerHeight;
    scrollTo({ top: hero.offsetTop + h * ((i + .12) / N), behavior: RM ? 'auto' : 'smooth' });
  }
  $('#prev').onclick = () => goDish(Math.max(0, cur - 1));
  $('#next').onclick = () => cur < N - 1 ? goDish(cur + 1) : $('#how').scrollIntoView({ behavior: 'smooth' });
  document.querySelectorAll('.size button').forEach(b => b.onclick = () => {
    size = +b.dataset.size;
    document.querySelectorAll('.size button').forEach(x => x.setAttribute('aria-checked', x === b));
    fillPrice();
  });
  $('#d-add').onclick = () => {
    const d = D[cur];
    addTray({ name: `${d.word} · ${size ? T().large : T().regular}`, price: d.price[size] });
    $('#d-add').classList.add('done'); $('#d-add-t').textContent = T().added;
  };

  /* ---------- frame loop: ring, bowl spin, flying ingredients, kosa plate ---------- */
  const ring = $('#ring'), wrap = $('#bowl-wrap'), plateEl = document.querySelector('.plate');
  function frame(t) {
    const local = heroLocal();
    const idx = Math.min(N - 1, Math.floor(local * N + 1e-6));
    if (idx !== cur && !busy) swap(idx);
    const f = Math.min(1, local * N - cur);
    const s = scrollY;
    if (!RM) {
      ring.style.transform = `rotate(${s * .045 + t * .004}deg)`;
      wrap.style.transform = `rotate(${-s * .03}deg)`;
      const P = plateEl.offsetWidth;
      const e = f < 0 ? 0 : f * f * (3 - 2 * f);
      [...flies.children].forEach((el, k) => {
        const a = (+el.dataset.a + s * .02 + t * .006) * Math.PI / 180;
        const rr = (0.5 - e * 0.27 + Math.sin(t / 900 + k) * .012) * P;
        const sc = 1 - e * .35;
        el.style.transform = `translate(${Math.cos(a) * rr}px,${Math.sin(a) * rr}px) rotate(${a * 57 + t * .01}deg) scale(${sc})`;
        el.style.opacity = f > .92 ? Math.max(0, (1 - f) / .08) : 1;
      });
    }
    const k = $('#k-plate');
    if (k && !RM) k.style.transform = `rotate(${(s - $('#kosa').offsetTop) * .06}deg)`;
    document.body.classList.toggle('past', s > hero.offsetTop + hero.offsetHeight - innerHeight * .9);
    requestAnimationFrame(frame);
  }

  /* ---------- 2. how ---------- */
  const sl = $('#s-lines');
  for (let k = 0; k < 6; k++) {
    const a = (k * 60 - 90) * Math.PI / 180;
    sl.insertAdjacentHTML('beforeend', `<line x1="0" y1="0" x2="${Math.cos(a) * 88}" y2="${Math.sin(a) * 88}" style="transition-delay:${k * .12}s"/>`);
    const b = a + Math.PI / 6;
    sl.insertAdjacentHTML('beforeend', `<circle cx="${Math.cos(b) * 52}" cy="${Math.sin(b) * 52}" r="7" style="transition-delay:${.7 + k * .1}s"/>`);
  }
  new IntersectionObserver(es => es.forEach(e => e.isIntersecting && e.target.classList.add('on')), { threshold: .4 }).observe($('#how'));

  /* ---------- 3. builder ---------- */
  let base = 0; const tops = [];
  const bowl = $('#b-bowl'), topsEl = $('#b-tops');
  const ticks = $('#ticks');
  for (let g = 0; g <= 1000; g += 50) {
    const a = (-180 + g / 1000 * 180) * Math.PI / 180, big = g % 200 === 0;
    const r1 = 100, r2 = big ? 88 : 93;
    ticks.insertAdjacentHTML('beforeend', `<line x1="${Math.cos(a) * r1}" y1="${Math.sin(a) * r1}" x2="${Math.cos(a) * r2}" y2="${Math.sin(a) * r2}"/>` +
      (big ? `<text x="${Math.cos(a) * 76}" y="${Math.sin(a) * 76 + 3}">${g}</text>` : ''));
  }
  function slotPos(k) {
    const a = (k * 60 - 60) * Math.PI / 180;
    return { x: 50 + Math.cos(a) * 25.5, y: 50 + Math.sin(a) * 25.5, r: k * 60 + 30 };
  }
  function renderBases() {
    $('#bases').innerHTML = BASES.map((b, i) => `<button type="button" role="radio" aria-checked="${i === base}" data-b="${i}"><img src="img/base-${b[0]}.webp" alt="">${T().bases[i]}</button>`).join('');
    $('#bases').querySelectorAll('button').forEach(b => b.onclick = () => {
      base = +b.dataset.b; renderBases();
      const img = $('#b-base');
      img.animate([{ transform: 'scale(.92) rotate(-20deg)', opacity: .4 }, { transform: 'none', opacity: 1 }], { duration: RM ? 1 : 500, easing: 'cubic-bezier(.22,1,.36,1)' });
      img.src = `img/base-${BASES[base][0]}.webp`;
      update();
    });
  }
  function renderIngs() {
    $('#ings').innerHTML = ING.map(r => `<li><button type="button" class="ing" data-id="${r[0]}"><img src="${ingImg(r[0])}" alt="" draggable="false"><span>${li(r)}</span><small>${fmt(r[4] / 1000)}k · ${r[5]}${T().g}</small></button></li>`).join('');
    $('#ings').querySelectorAll('.ing').forEach(bindIng);
    markIngs();
  }
  function markIngs() { $('#ings').querySelectorAll('.ing').forEach(b => b.classList.toggle('in', tops.includes(b.dataset.id))); }
  function renderTops() {
    topsEl.innerHTML = '';
    tops.forEach((id, k) => {
      const p = slotPos(k);
      const b = document.createElement('button'); b.type = 'button'; b.className = 'top-i';
      b.style.left = p.x + '%'; b.style.top = p.y + '%'; b.style.transform = `rotate(${p.r}deg)`;
      b.setAttribute('aria-label', `− ${li(ingById[id])}`);
      b.innerHTML = `<img src="${ingImg(id)}" alt="">`;
      b.onclick = () => removeTop(k, b);
      topsEl.appendChild(b);
    });
  }
  function msg(s) { $('#b-msg').textContent = s; }
  function addTop(id, from) {
    if (tops.length >= 6) {
      bowl.classList.remove('shake'); void bowl.offsetWidth; bowl.classList.add('shake');
      msg(T().full); return;
    }
    tops.push(id); renderTops(); update(); markIngs(); msg('');
    if (innerWidth <= 820) toast(T().toastAdd(li(ingById[id])));
    const el = topsEl.lastElementChild, to = el.getBoundingClientRect();
    if (from && !RM) {
      const dx = from.x - (to.left + to.width / 2), dy = from.y - (to.top + to.height / 2);
      const rot = slotPos(tops.length - 1).r;
      el.animate([
        { transform: `translate(${dx}px,${dy}px) rotate(${rot - 120}deg) scale(.55)` },
        { transform: `translate(${dx * .45}px,${dy * .45 - 120}px) rotate(${rot - 40}deg) scale(1.15)`, offset: .55 },
        { transform: `rotate(${rot}deg) scale(.94)`, offset: .85 },
        { transform: `rotate(${rot}deg)` },
      ], { duration: 720, easing: 'cubic-bezier(.3,.7,.4,1)' });
      setTimeout(() => bowl.animate([{ transform: 'none' }, { transform: 'translateY(6px) scale(.985)' }, { transform: 'none' }], { duration: 300 }), 560);
    }
  }
  function removeTop(k, el) {
    const done = () => { tops.splice(k, 1); renderTops(); update(); markIngs(); };
    if (RM) return done();
    el.animate([{ transform: el.style.transform }, { transform: `${el.style.transform} translateY(-40px) scale(0)`, opacity: 0 }], { duration: 300, easing: 'ease-in' }).onfinish = done;
  }
  let shownG = 0;
  function update() {
    const b = BASES[base];
    const g = b[2] + tops.reduce((a, id) => a + ingById[id][5], 0);
    const sum = b[1] + tops.reduce((a, id) => a + ingById[id][4], 0);
    const kc = b[3] + tops.reduce((a, id) => a + ingById[id][6], 0);
    $('#needle').style.transform = `rotate(${-90 + Math.min(g, 1000) / 1000 * 180}deg)`;
    const from = shownG, t0 = performance.now();
    (function roll(now) {
      const p = RM ? 1 : Math.min(1, (now - t0) / 700);
      shownG = Math.round(from + (g - from) * (1 - Math.pow(1 - p, 3)));
      $('#w-g').textContent = shownG;
      if (p < 1) requestAnimationFrame(roll);
    })(t0);
    const lines = [[T().bases[base], b[1]], ...tops.map(id => [li(ingById[id]), ingById[id][4]])];
    const old = $('#r-lines').children.length;
    $('#r-lines').innerHTML = lines.map(([n, p], i) => `<li style="${i < old ? 'animation:none' : ''}"><span>${n}</span><span>${fmt(p)}</span></li>`).join('');
    $('#r-sum').textContent = money(sum);
    $('#r-kcal').textContent = `${g} ${T().g} · ${kc} ${T().kcal}`;
    $('#r-time').textContent = new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
    return { g, sum };
  }
  function bindIng(btn) {
    let start = null, ghost = null, dragged = false;
    btn.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      start = { x: e.clientX, y: e.clientY }; dragged = false;
      btn.setPointerCapture(e.pointerId);
    });
    btn.addEventListener('pointermove', e => {
      if (!start) return;
      if (!ghost && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 8) {
        ghost = document.createElement('img'); ghost.className = 'ghost-drag'; ghost.src = ingImg(btn.dataset.id);
        document.body.appendChild(ghost); dragged = true;
      }
      if (ghost) {
        ghost.style.left = e.clientX + 'px'; ghost.style.top = e.clientY + 'px';
        const r = bowl.getBoundingClientRect();
        bowl.classList.toggle('over', e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom);
      }
    });
    const end = e => {
      if (!start) return;
      if (ghost) {
        const r = bowl.getBoundingClientRect();
        if (e.type === 'pointerup' && e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom) addTop(btn.dataset.id, { x: e.clientX, y: e.clientY });
        ghost.remove(); ghost = null; bowl.classList.remove('over');
      }
      start = null;
    };
    btn.addEventListener('pointerup', end);
    btn.addEventListener('pointercancel', end);
    btn.addEventListener('click', () => {
      if (dragged) { dragged = false; return; }
      const r = btn.getBoundingClientRect();
      addTop(btn.dataset.id, { x: r.left + r.width / 2, y: r.top + r.height / 2 });
    });
  }
  $('#b-clear').onclick = () => { tops.length = 0; renderTops(); update(); markIngs(); msg(''); };
  $('#b-add').onclick = () => {
    if (!tops.length) { msg(T().empty); return; }
    const { sum } = update();
    addTray({ name: `${T().myBowl}: ${T().bases[base]} + ${tops.map(id => li(ingById[id]).toLowerCase()).join(', ')}`, price: sum });
    tops.length = 0; renderTops(); update(); markIngs();
  };

  /* ---------- kitchen, strip, where, order ---------- */
  function renderStatic() {
    const t = T();
    $('#how-list').innerHTML = t.how.map(([a, b]) => `<li><b>${a}</b><span>${b}</span></li>`).join('');
    $('#k-list').innerHTML = t.kitchen.map(([a, b]) => `<li><b>${a}</b><span>${b}</span></li>`).join('');
    $('#w-list').innerHTML = t.where.map(([a, b]) => `<li><b>${a}</b><span>${b}</span></li>`).join('');
    $('#strip-l').innerHTML = D.map((d, i) => `<li style="background:${d.bg};color:${d.ink}"><button type="button" data-i="${i}"><span class="w">${d.word}</span><span class="p">${t.dishLead[i]}<br>${money(d.price[0])}</span></button><img src="img/${d.id}.webp" alt=""></li>`).join('');
    $('#strip-l').querySelectorAll('button').forEach(b => b.onclick = () => goDish(+b.dataset.i));
    $('#o-points').innerHTML = t.where.map(([a], i) => `<button type="button" aria-pressed="${i === pt}" data-i="${i}">${a}</button>`).join('');
    $('#o-points').querySelectorAll('button').forEach(b => b.onclick = () => { pt = +b.dataset.i; renderStatic(); });
    $('#o-times').innerHTML = slots().map((s, i) => `<button type="button" aria-pressed="${i === tm}" data-i="${i}">${s}</button>`).join('');
    $('#o-times').querySelectorAll('button').forEach(b => b.onclick = () => { tm = +b.dataset.i; renderStatic(); });
  }
  let pt = 0, tm = 0;
  function slots() {
    const d = new Date(); let m = Math.ceil((d.getHours() * 60 + d.getMinutes() + 20) / 15) * 15;
    if (m < 11 * 60 || m > 22 * 60) m = 12 * 60;
    return [0, 15, 30, 45].map(x => { const v = m + x; return `${String(Math.floor(v / 60) % 24).padStart(2, '0')}:${String(v % 60).padStart(2, '0')}`; });
  }
  $('#o-form').addEventListener('submit', e => {
    e.preventDefault();
    const n = $('#o-name'), ok = $('#o-ok');
    if (!n.value.trim()) { n.setAttribute('aria-invalid', 'true'); ok.hidden = false; ok.textContent = T().err; n.focus(); return; }
    n.removeAttribute('aria-invalid');
    const p = T().where[pt][0], t = slots()[tm];
    ok.hidden = false;
    ok.textContent = tray.length ? T().ok(n.value.trim(), p, t, tray.length) : T().okEmpty(n.value.trim(), p, t);
  });

  /* ---------- language ---------- */
  function setLang(l) {
    lang = l; const t = T();
    document.documentElement.lang = l;
    document.title = t.title;
    document.querySelectorAll('[data-t]').forEach(el => { const v = t[el.dataset.t]; if (typeof v === 'string') el.textContent = v; });
    document.querySelectorAll('[data-ta]').forEach(el => el.setAttribute('aria-label', t[el.dataset.ta]));
    document.querySelectorAll('[data-lang]').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === l));
    const u = new URL(location); u.searchParams.set('lang', l); history.replaceState(null, '', u);
    fillDish(cur); renderBases(); renderIngs(); renderStatic(); update(); renderTray();
    $('#o-ok').hidden = true;
  }
  document.querySelectorAll('[data-lang]').forEach(b => b.onclick = () => setLang(b.dataset.lang));

  setVars(D[0]); $('#bg').style.background = D[0].bg;
  setLang(lang); buildFlies(0);
  requestAnimationFrame(frame);
})();
