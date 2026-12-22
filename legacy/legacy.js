/* Наследия — интерфейс. Данные лежат в legacy-data.js (формат описан в его начале). */
(function () {
  'use strict';
  var D = window.LEGACY_DATA, $ = function (id) { return document.getElementById(id); };
  var LS = { own: 'alh_legacy_own', troop: 'alh_legacy_troop' };
  function lsGet(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var R = D.rarities;
  var own = {}; (lsGet(LS.own) || []).forEach(function (id) { own[id] = 1; });
  var mainTroop = lsGet(LS.troop) || D.troops[0];
  var F = { view: 'leg', q: '', troop: '', rar: -1, kind: '', army: '', excl: false, size: false, missing: false };
  var antById = {}; D.ants.forEach(function (a) { antById[a.id] = a; });
  function rarPill(r) { return '<span class="pill q' + r + '">' + R[r] + '</span>'; }

  function chips(id, items, key, allLabel) {
    var h = '<button type="button" class="chip active" data-v="">' + allLabel + '</button>';
    items.forEach(function (t, i) { h += '<button type="button" class="chip" data-v="' + i + '">' + esc(t) + '</button>'; });
    $(id).innerHTML = h;
  }
  function initFilters() {
    chips('fTroop', D.troops, 'troop', 'Все'); chips('fRar', R, 'rar', 'Все');
    $('fArmy').innerHTML = '<option value="">Любой</option>' + (D.armies || []).map(function (a) { return '<option>' + esc(a) + '</option>'; }).join('');
    $('demoBanner').hidden = !D.demo;
  }
  function setChip(id, val) { $(id).querySelectorAll('.chip').forEach(function (c) { var on = c.getAttribute('data-v') === String(val); c.classList.toggle('active', on); c.setAttribute('aria-pressed', on); }); }

  function matchLeg(l) {
    if (F.troop !== '' && l.troop !== D.troops[F.troop]) return false;
    if (F.rar >= 0 && l.rarity !== F.rar) return false;
    if (F.kind && l.kind !== F.kind) return false;
    if (F.army && l.army !== F.army) return false;
    if (F.excl && !l.exclusive) return false;
    if (F.size && !l.size) return false;
    if (F.missing && own[l.id]) return false;
    if (F.q) { var a = l.ant ? (antById[l.ant] || {}).name || '' : ''; if ((l.name + ' ' + a + ' ' + (l.effect || '')).toLowerCase().indexOf(F.q) < 0) return false; }
    return true;
  }
  function render() {
    var h = '', n = 0;
    $('filtLeg').hidden = F.view !== 'leg';
    if (F.view === 'leg') {
      var list = D.legacies.filter(matchLeg).sort(function (a, b) { return b.rarity - a.rarity || a.name.localeCompare(b.name, 'ru'); });
      n = list.length;
      list.forEach(function (l) {
        var ant = l.ant && antById[l.ant] ? antById[l.ant] : null;
        h += '<article class="lg-card lg-r' + l.rarity + (own[l.id] ? ' own' : '') + '"><div class="lg-top"><div class="lg-name">' + esc(l.name) + '</div><button class="lg-own" type="button" data-own="' + l.id + '" aria-pressed="' + !!own[l.id] + '" aria-label="Получено: ' + esc(l.name) + '">✓</button></div>' +
          '<div class="lg-tags">' + rarPill(l.rarity) + '<span class="pill">' + esc(l.troop) + '</span><span class="pill">' + (l.kind === 'peace' ? 'Мирное' : 'Боевое') + '</span>' +
          (l.army ? '<span class="pill">Армия: ' + esc(l.army) + '</span>' : '') + (l.exclusive ? '<span class="pill warn">Эксклюзив' + (ant ? ': ' + esc(ant.name) : '') + '</span>' : '') + (l.size ? '<span class="pill ok">+ размер армии</span>' : '') + '</div>' +
          (l.effect ? '<div class="lg-eff">' + esc(l.effect) + '</div>' : '') + '</article>';
      });
      $('found').textContent = 'Найдено: ' + n + ' из ' + D.legacies.length + ' · Получено: ' + D.legacies.filter(function (l) { return own[l.id]; }).length;
    } else {
      var al = D.ants.filter(function (a) { return !F.q || a.name.toLowerCase().indexOf(F.q) >= 0; });
      n = al.length;
      al.forEach(function (a) {
        var ex = D.legacies.filter(function (l) { return l.ant === a.id; });
        h += '<article class="lg-card"><div class="lg-name">' + esc(a.name) + '</div><div class="lg-tags"><span class="pill">' + esc(a.troop) + '</span></div>' +
          (ex.length ? ex.map(function (l) { return '<div class="lg-eff">' + rarPill(l.rarity) + ' ' + esc(l.name) + '</div>'; }).join('') : '<div class="lg-eff" style="color:var(--muted)">Эксклюзивных наследий нет</div>') + '</article>';
      });
      $('found').textContent = 'Муравьёв: ' + n + ' из ' + D.ants.length;
    }
    $('grid').innerHTML = h || '<div class="empty" style="grid-column:1/-1">Ничего не найдено — измените фильтры.</div>';
    $('mineCnt').textContent = D.legacies.filter(function (l) { return own[l.id]; }).length;
  }

  // ---------- Мои наследия ----------
  var tmp = null, tmpTroop = null;
  function mineRender() {
    var list = D.legacies.filter(function (l) { return l.troop === tmpTroop || l.troop === 'Мирный'; }).sort(function (a, b) { return b.rarity - a.rarity; });
    $('mineList').innerHTML = list.map(function (l) {
      return '<label class="item mine-row"><input type="checkbox" data-id="' + l.id + '"' + (tmp[l.id] ? ' checked' : '') + '><div class="grow"><div class="item-title">' + esc(l.name) + '</div><div class="item-sub">' + esc(l.troop) + ' · ' + (l.kind === 'peace' ? 'мирное' : 'боевое') + '</div></div>' + rarPill(l.rarity) + '</label>';
    }).join('') || '<div class="empty">Нет наследий этого типа.</div>';
    $('mineSel').textContent = 'Отмечено: ' + Object.keys(tmp).filter(function (k) { return tmp[k]; }).length;
    $('mineTroop').innerHTML = D.troops.filter(function (t) { return t !== 'Мирный'; }).map(function (t) { return '<button class="seg-btn' + (t === tmpTroop ? ' active' : '') + '" type="button" data-t="' + esc(t) + '" role="radio" aria-checked="' + (t === tmpTroop) + '">' + esc(t) + '</button>'; }).join('');
  }
  function openMine() { tmp = Object.assign({}, own); tmpTroop = mainTroop; mineRender(); bootstrap.Modal.getOrCreateInstance($('mineModal')).show(); }

  // ---------- ИИ-советник (по правилам) ----------
  function advise() {
    var t = mainTroop, miss = D.legacies.filter(function (l) { return !own[l.id] && (l.troop === t || l.troop === 'Мирный'); });
    function score(l) { return l.rarity * 10 + (l.kind === 'combat' && l.troop === t ? 6 : 0) + (l.size ? 3 : 0) + (l.exclusive ? 2 : 0); }
    miss.sort(function (a, b) { return score(b) - score(a); });
    var have = D.legacies.filter(function (l) { return own[l.id] && (l.troop === t || l.troop === 'Мирный'); }).length, all = D.legacies.filter(function (l) { return l.troop === t || l.troop === 'Мирный'; }).length;
    $('advLede').innerHTML = 'Основной тип войск: <b>' + esc(t) + '</b>. Получено ' + have + ' из ' + all + '. ' + (miss.length ? 'Вот что стоит добирать в первую очередь:' : 'Все наследия этого типа уже собраны — отличная работа!');
    $('advList').innerHTML = miss.slice(0, 6).map(function (l, i) {
      var why = [];
      why.push(R[l.rarity].toLowerCase() + ' наследие'); if (l.kind === 'combat' && l.troop === t) why.push('боевое для вашего типа'); else if (l.kind === 'peace') why.push('мирное: помогает развитию'); if (l.size) why.push('даёт бонус к размеру армии'); if (l.exclusive) why.push('эксклюзивное');
      return '<div class="item"><span class="mini-hex" style="--x:0">' + (i + 1) + '</span><div class="grow"><div class="item-title">' + esc(l.name) + '</div><div class="item-sub">Почему: ' + why.join(', ') + '.</div></div>' + rarPill(l.rarity) + '</div>';
    }).join('');
  }

  // ---------- Подбор янтаря ----------
  function ambData() {
    var d = JSON.parse(JSON.stringify(window.AMBER_DATA)), s = lsGet('alh_amber_data');
    if (s) { if (s.rates) d.rates = s.rates; if (s.types) d.types = s.types; }
    return d;
  }
  function amberFor(r) { return r <= 1 ? 'common' : (r === 2 ? 'rare' : 'epic'); }
  function ambOpen() {
    var miss = D.legacies.filter(function (l) { return !own[l.id]; }).sort(function (a, b) { return b.rarity - a.rarity; });
    $('ambSel').innerHTML = (miss.length ? miss : D.legacies).map(function (l) { return '<option value="' + l.id + '">' + esc(l.name) + ' — ' + R[l.rarity] + ', ' + esc(l.troop) + '</option>'; }).join('');
    ambShow(); bootstrap.Modal.getOrCreateInstance($('ambModal')).show();
  }
  function ambShow() {
    var l = D.legacies.filter(function (x) { return x.id === +$('ambSel').value; })[0]; if (!l) return;
    var d = ambData(), id = amberFor(l.rarity), t = d.types.filter(function (x) { return x.id === id; })[0];
    var out = '<div class="stats"><div class="stat"><span class="stat-label">Нужное качество</span><span class="stat-value" style="font-size:1.05rem">' + rarPill(l.rarity) + '</span></div><div class="stat"><span class="stat-label">Янтарь</span><span class="stat-value" style="font-size:1.1rem">' + esc(t ? t.name : id) + '</span></div></div>';
    if (window.AmberCore) { var e = window.AmberCore.estimate(0, id, l.rarity, d, Math.random, 1200); out += '<div class="res-block"><div class="res-item"><span class="res-label">Попыток в среднем</span><span class="res-value">' + (e.avg > 0 ? '≈ ' + Math.round(e.avg) : '—') + '</span></div><div class="res-item"><span class="res-label">Самая долгая из проб</span><span class="res-value">' + e.max + '</span></div></div>'; }
    out += '<p class="hint">Расчёт — до выпадения любого наследия нужной редкости или выше (не конкретного). Шансы берутся из симулятора' + (d.demo && !lsGet('alh_amber_data') ? ' — пока примерные' : '') + '.</p>';
    $('ambOut').innerHTML = out;
  }

  // ---------- события ----------
  $('fTroop').addEventListener('click', function (e) { var b = e.target.closest('.chip'); if (!b) return; F.troop = b.getAttribute('data-v'); setChip('fTroop', F.troop); render(); });
  $('fRar').addEventListener('click', function (e) { var b = e.target.closest('.chip'); if (!b) return; var v = b.getAttribute('data-v'); F.rar = v === '' ? -1 : +v; setChip('fRar', v); render(); });
  $('fKind').addEventListener('click', function (e) { var b = e.target.closest('.seg-btn'); if (!b) return; F.kind = b.getAttribute('data-k'); $('fKind').querySelectorAll('.seg-btn').forEach(function (x) { x.classList.toggle('active', x === b); x.setAttribute('aria-checked', x === b); }); render(); });
  $('fArmy').addEventListener('change', function () { F.army = this.value; render(); });
  $('fExcl').addEventListener('change', function () { F.excl = this.checked; render(); });
  $('fSize').addEventListener('change', function () { F.size = this.checked; render(); });
  $('fMissing').addEventListener('change', function () { F.missing = this.checked; render(); });
  $('q').addEventListener('input', function () { F.q = this.value.trim().toLowerCase(); render(); });
  $('fReset').addEventListener('click', function () {
    F = { view: F.view, q: '', troop: '', rar: -1, kind: '', army: '', excl: false, size: false, missing: false };
    $('q').value = ''; $('fArmy').value = ''; $('fExcl').checked = $('fSize').checked = $('fMissing').checked = false; setChip('fTroop', ''); setChip('fRar', '');
    $('fKind').querySelectorAll('.seg-btn').forEach(function (x, i) { x.classList.toggle('active', i === 0); x.setAttribute('aria-checked', i === 0); }); render();
  });
  document.querySelectorAll('[data-view]').forEach(function (b) { b.addEventListener('click', function () { F.view = b.getAttribute('data-view'); document.querySelectorAll('[data-view]').forEach(function (x) { x.classList.toggle('active', x === b); x.setAttribute('aria-selected', x === b); }); render(); }); });
  $('grid').addEventListener('click', function (e) {
    var b = e.target.closest('[data-own]'); if (!b) return; var id = +b.getAttribute('data-own');
    if (own[id]) delete own[id]; else own[id] = 1; lsSet(LS.own, Object.keys(own).map(Number)); render();
  });
  $('btnMine').addEventListener('click', openMine);
  $('mineTroop').addEventListener('click', function (e) { var b = e.target.closest('[data-t]'); if (!b) return; tmpTroop = b.getAttribute('data-t'); mineRender(); });
  $('mineList').addEventListener('change', function (e) { var c = e.target.closest('input[data-id]'); if (!c) return; if (c.checked) tmp[c.getAttribute('data-id')] = 1; else delete tmp[c.getAttribute('data-id')]; $('mineSel').textContent = 'Отмечено: ' + Object.keys(tmp).length; });
  $('mineAll').addEventListener('click', function () { D.legacies.forEach(function (l) { if (l.troop === tmpTroop || l.troop === 'Мирный') tmp[l.id] = 1; }); mineRender(); });
  $('mineNone').addEventListener('click', function () { tmp = {}; mineRender(); });
  $('mineSave').addEventListener('click', function () { own = {}; Object.keys(tmp).forEach(function (k) { own[+k] = 1; }); mainTroop = tmpTroop; lsSet(LS.own, Object.keys(own).map(Number)); lsSet(LS.troop, mainTroop); bootstrap.Modal.getInstance($('mineModal')).hide(); render(); });
  $('btnAdvice').addEventListener('click', function () { advise(); bootstrap.Modal.getOrCreateInstance($('advModal')).show(); });
  $('btnAmber').addEventListener('click', ambOpen);
  $('ambSel').addEventListener('change', ambShow);
  $('btnHelp').addEventListener('click', function () { bootstrap.Modal.getOrCreateInstance($('helpModal')).show(); });

  initFilters(); render();
})();
