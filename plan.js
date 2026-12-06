/* ============================================================
   DayOS — plan layer
   Tracks (lanes), day templates, the 16-week roadmap, levels/XP,
   the Focus Board, and the insight-driven analytics.
   Loaded after app.js; shares its globals.
   ============================================================ */
'use strict';

ICONS.roadmap = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19V5"/><path d="M4 5h11l-2 3.5L15 12H4"/><circle cx="18" cy="18" r="2.5"/><path d="M4 19h11.5"/></svg>';

/* ---------------- Tracks ---------------- */
const DEFAULT_LANES = [
  { id: 'office', name: 'Office work', area: 'office', target: 0, desc: 'Office tasks, follow-ups, Jira' },
  { id: 'papers', name: 'Research papers', area: 'learn', target: 5, desc: 'Three passes, a summary, re-derive the key idea' },
  { id: 'mlcore', name: 'ML theory & tech books', area: 'learn', target: 6, desc: 'Hands-On ML, d2l, foundations' },
  { id: 'courses', name: 'Courses & lectures', area: 'learn', target: 5, desc: 'CS685, Zero to Hero, CS336' },
  { id: 'llm', name: 'LLM pre & post-training', area: 'code', target: 4, desc: 'LLM from scratch, SFT, LoRA, DPO, GRPO' },
  { id: 'audio', name: 'Audio model build', area: 'code', target: 8, desc: 'Non-speech SED transformer from scratch' },
  { id: 'dsa', name: 'DSA', area: 'career', target: 5, desc: 'One pattern a day; re-solve on day 3 and day 7' },
  { id: 'sysdesign', name: 'System design', area: 'career', target: 2, desc: 'Classic and ML system design' },
  { id: 'career', name: 'Career & proof of work', area: 'career', target: 1, desc: 'Posts, resume, applications, mocks' },
  { id: 'books', name: 'General books', area: 'personal', target: 3, desc: '30 minutes before sleep' },
  { id: 'life', name: 'Money, communication & health', area: 'personal', target: 5, desc: 'Commute podcasts, finance, speaking, negotiation' },
];
const laneById = id => S.lanes.find(l => l.id === id) || { id, name: id || 'No track', area: S.areas[0].id, target: 0, desc: '' };
const laneColor = id => areaColor(laneById(id).area);
const laneName = id => laneById(id).name;
const LEARN_LANE = { paper: 'papers', book: 'mlcore', course: 'courses', video: 'courses', article: 'papers', podcast: 'life', practice: 'dsa' };
const learnLane = type => LEARN_LANE[type] || 'courses';
function laneOfRef(kind, id) {
  if (kind === 'task') { const t = S.tasks.find(x => x.id === id); return t ? t.lane : null; }
  if (kind === 'learn') { const l = S.learning.find(x => x.id === id); return l ? (l.lane || learnLane(l.type)) : null; }
  return null;
}

/* ---------------- Day templates ---------------- */
function planRoutine() {
  const wk = [0, 1, 2, 3, 4], all = [0, 1, 2, 3, 4, 5, 6], we = [5, 6];
  const r = (title, area, start, end, days, extra = {}) => ({ id: uid(), title, area, start, end, days, note: '', ...extra });
  return [
    r('Wake · water · no phone', 'health', '05:45', '06:00', all),
    r('Deep work 1 · core theory', 'learn', '06:00', '07:20', wk, { lane: 'mlcore', slot: 'am' }),
    r('Pending from the week', 'learn', '06:00', '07:20', we, { slot: 'pending' }),
    r('Park · meditation + sunlight', 'health', '07:30', '08:00', all),
    r('DSA · one pattern', 'career', '08:00', '08:50', [0, 1, 2, 3, 4, 5], { lane: 'dsa', slot: 'dsa' }),
    r('DSA · virtual contest', 'career', '08:00', '08:50', [6], { lane: 'dsa', slot: 'contest' }),
    r('Monday deep work', 'code', '09:00', '11:00', [0], { lane: 'audio', slot: 'mon' }),
    r('Badminton', 'health', '09:00', '11:00', [1, 2, 3, 4, 5, 6]),
    r('Deep work 2 · lectures', 'learn', '11:15', '12:15', wk, { lane: 'courses', slot: 'late' }),
    r('Build block A', 'code', '11:30', '13:30', we, { lane: 'audio', slot: 'buildA' }),
    r('Lunch + plan the office day', 'personal', '12:15', '13:00', wk),
    r('Office', 'office', '13:00', '18:00', wk, { lane: 'office' }),
    r('Lunch + rest', 'personal', '13:30', '14:30', we),
    r('Build block B', 'code', '14:30', '17:00', we, { lane: 'audio', slot: 'buildB' }),
    r('System design', 'career', '17:15', '18:15', we, { lane: 'sysdesign', slot: 'sd' }),
    r('Commute home · podcast', 'personal', '18:00', '19:30', wk, { lane: 'life', slot: 'commute' }),
    r('Dinner', 'personal', '19:30', '20:00', all),
    r('Deep work 3 · build / papers', 'code', '20:00', '21:20', wk, { lane: 'audio', slot: 'pm' }),
    r('Write & publish', 'career', '20:00', '21:00', [5], { lane: 'career', slot: 'write' }),
    r('Weekly review + plan next week', 'personal', '20:00', '21:00', [6], { slot: 'review' }),
    r('Syncs', 'sync', '21:30', '22:30', wk, { lane: 'office' }),
    r('General book + daily review', 'personal', '22:30', '23:00', all, { lane: 'books', slot: 'night' }),
  ];
}
function dayTypeChip(date) {
  const di = dow(date);
  const [txt, c] = di >= 5 ? ['Weekend · build + clear the backlog', 'var(--c-aqua)'] : di === 0 ? ['Monday · no badminton, extra deep work', 'var(--c-violet)'] : ['Weekday · office 1–6 PM', 'var(--c-orange)'];
  return `<span class="chip"><span class="dot" style="--c:${c}"></span>${txt}</span>`;
}

/* ---------------- Library seed ---------------- */
function seedLibrary() {
  const have = new Set(S.learning.map(l => l.title.toLowerCase()));
  const add = (o) => { if (have.has(o.title.toLowerCase())) return; have.add(o.title.toLowerCase()); S.learning.push({ id: uid(), createdAt: Date.now(), status: 'planned', link: '', note: '', progress: 0, items: [], area: laneById(o.lane).area, ...o, items: (o.items || []).map(t => ({ id: uid(), title: t, done: false })) }); };
  const cs685 = ['#1 Introduction', '#2 N-gram language models', '#3 Neural LMs: forward propagation', '#4 Neural LMs: backpropagation', '#5 Self-attention', '#6 Transformer language models', '#7 Transformer LM configurations', '#8 Transfer learning (BERT) + instruction tuning', '#9 Tokenization', '#10 Parameter-efficient adaptation (LoRA / prompt tuning)', '#11 LLM alignment & RLHF', '#12 Direct preference optimization (DPO)', '#13 Decoding from language models', '#14 Prompt engineering and RAG', '#15 Evaluating LLM-generated text', '#16+ remaining lectures'];
  const homl = ['Ch 1 The Machine Learning Landscape', 'Ch 2 End-to-End ML Project', 'Ch 3 Classification', 'Ch 4 Training Models', 'Ch 5 Support Vector Machines', 'Ch 6 Decision Trees', 'Ch 7 Ensemble Learning and Random Forests', 'Ch 8 Dimensionality Reduction', 'Ch 9 Unsupervised Learning', 'Ch 10 Intro to ANNs with Keras', 'Ch 11 Training Deep Neural Networks', 'Ch 12 Custom Models and Training', 'Ch 13 Loading and Preprocessing Data', 'Ch 14 Deep Computer Vision with CNNs'];
  add({ title: 'UMass CS685 Advanced NLP (Spring 2024)', type: 'course', lane: 'courses', status: 'active', link: 'https://www.youtube.com/playlist?list=PLWnsVgP6CzafDszSy-njjdqnliv5qT0EW', items: cs685, note: 'From your lead. Week 1: full pass at 1.25–1.5× with a one-page note per lecture.' });
  add({ title: 'Hands-On Machine Learning (Géron)', type: 'book', lane: 'mlcore', status: 'active', items: homl, note: 'From your lead (PDF in PD/Machine Learning). Week 1: coverage pass; weeks 2–3: rebuild key ideas in PyTorch.' });
  add({ title: 'Neural Networks: Zero to Hero (Karpathy)', type: 'course', lane: 'courses', link: 'https://karpathy.ai/zero-to-hero.html' });
  add({ title: 'Stanford CS336: Language Modeling from Scratch', type: 'course', lane: 'llm', link: 'https://stanford-cs336.github.io/' });
  add({ title: 'Build a Large Language Model (From Scratch) — Raschka', type: 'book', lane: 'llm', link: 'https://github.com/rasbt/LLMs-from-scratch' });
  add({ title: 'NeetCode 150', type: 'practice', lane: 'dsa', status: 'active', link: 'https://neetcode.io/practice', note: 'Core pattern list. The roadmap gives the daily problems.' });
  add({ title: 'Striver A2Z DSA sheet', type: 'practice', lane: 'dsa', link: 'https://takeuforward.org/strivers-a2z-dsa-course/strivers-a2z-dsa-course-sheet-2', note: 'Use for concept depth whenever a NeetCode pattern feels shaky.' });
  add({ title: 'System Design Interview Vol 1 — Alex Xu', type: 'book', lane: 'sysdesign' });
  add({ title: 'Machine Learning System Design Interview — Aminian & Xu', type: 'book', lane: 'sysdesign' });
  add({ title: 'Introduction to ML Interviews — Chip Huyen', type: 'book', lane: 'career', link: 'https://huyenchip.com/ml-interviews-book/' });
  for (const [type, title, topic, link] of LIFE_LIBRARY) add({ title, type, lane: type === 'book' ? 'books' : 'life', link: link || '', note: `Topic: ${topic}` });
}

/* ---------------- Migration ---------------- */
function migratePlan() {
  S.roadmap ||= { start: ROADMAP.start, done: {} };
  S.roadmap.done ||= {};
  if (!S.areas.some(a => a.id === 'career')) S.areas.push({ id: 'career', name: 'Career', color: 'red' });
  S.lanes ||= DEFAULT_LANES.map(l => ({ ...l }));
  for (const l of DEFAULT_LANES) if (!S.lanes.some(x => x.id === l.id)) S.lanes.push({ ...l });
  for (const l of S.lanes) if (!S.areas.some(a => a.id === l.area)) l.area = S.areas[0].id;
  for (const t of S.tasks) if (!t.lane) t.lane = ({ office: 'office', sync: 'office', learn: 'courses', code: 'llm', career: 'dsa', content: 'career' })[t.area] || 'life';
  for (const l of S.learning) if (!l.lane) l.lane = learnLane(l.type);
  if ((S.planVersion || 0) < 2) {
    const p = S.areas.find(a => a.id === 'personal'); if (p && p.name === 'Personal') p.name = 'Life & growth';
    if (S.routine?.length) S.routineV1 = S.routine;
    S.routine = planRoutine();
    Object.assign(S.settings, { autoBreak: false, dayStart: 5, dayEnd: 23 });
    const tk = todayKey();
    for (const [k, d] of Object.entries(S.days)) if (k >= tk && !(d.journal || '').trim() && d.blocks.every(b => !b.done && b.rid)) delete S.days[k];
    seedLibrary();
    S.planVersion = 2;
    save();
  }
}

/* ---------------- Roadmap engine ---------------- */
const SLOTS = {
  am: { lane: 'mlcore', label: 'Deep work 1' }, dsa: { lane: 'dsa', label: 'DSA' }, mon: { lane: 'audio', label: 'Monday deep work' },
  late: { lane: 'courses', label: 'Deep work 2' }, commute: { lane: 'life', label: 'Commute' }, pm: { lane: 'audio', label: 'Deep work 3' },
  night: { lane: 'books', label: 'Night reading' }, pending: { lane: null, label: 'Backlog' }, contest: { lane: 'dsa', label: 'Contest' },
  buildA: { lane: 'audio', label: 'Build A' }, buildB: { lane: 'audio', label: 'Build B' }, sd: { lane: 'sysdesign', label: 'System design' },
  write: { lane: 'career', label: 'Write' }, review: { lane: null, label: 'Weekly review' },
};
const DAY_SLOTS = [['am', 'dsa', 'mon', 'late', 'commute', 'pm', 'night'], ['pending', 'dsa', 'buildA', 'buildB', 'sd', 'write', 'night'], ['pending', 'contest', 'buildA', 'buildB', 'sd', 'review', 'night']];
const rmStart = () => (S.roadmap && S.roadmap.start) || ROADMAP.start;
const RM_WEEKS = ROADMAP.weeks.length;
const weekNoOf = key => Math.floor(Math.round((parseKey(key) - parseKey(rmStart())) / 864e5) / 7) + 1;
const weekData = n => ROADMAP.weeks[n - 1] || null;
const keyOf = (n, di) => dateKey(addDays(parseKey(rmStart()), (n - 1) * 7 + di));
function slotText(w, slot, di) {
  switch (slot) {
    case 'am': case 'late': case 'pm': return di < 5 ? w[slot]?.[di] : null;
    case 'mon': return di === 0 ? w.mon : null;
    case 'dsa': return di < 6 ? w.dsa?.[di] : null;
    case 'buildA': case 'buildB': case 'sd': return di >= 5 ? w[slot]?.[di - 5] : null;
    case 'write': case 'night': case 'commute': return w[slot];
    case 'pending': return 'Clear this week\'s pending items (listed under Today\'s mission)';
    case 'contest': return 'Virtual contest: 2 problems in 50 minutes, then upsolve one';
    case 'review': return 'Weekly review: open Analytics, find the lagging track, adjust next week';
  }
  return null;
}
function parseItem(raw, slot) {
  const m = /^([a-z]+)\|(.*)$/.exec(raw);
  return m && DEFAULT_LANES.some(l => l.id === m[1]) ? { lane: m[1], text: m[2] } : { lane: SLOTS[slot].lane, text: raw };
}
function templateFor(slot, di) { return S.routine.find(r => r.slot === slot && (r.days || []).includes(di)); }
function dayItems(key) {
  const n = weekNoOf(key), w = weekData(n); if (!w) return [];
  const di = dow(parseKey(key));
  const out = [];
  for (const slot of DAY_SLOTS[di < 5 ? 0 : di === 5 ? 1 : 2]) {
    const raw = slotText(w, slot, di); if (!raw) continue;
    const { lane, text } = parseItem(raw, slot);
    const tb = templateFor(slot, di);
    out.push({ id: `w${n}d${di}${slot}`, week: n, di, slot, lane, text, key, start: tb ? toMin(tb.start) : null, min: tb ? toMin(tb.end) - toMin(tb.start) : 60 });
  }
  return out.sort((a, b) => (a.start ?? 9999) - (b.start ?? 9999));
}
function dayItemMap(key) { const m = {}; for (const it of dayItems(key)) m[it.slot] = it; return m; }
function itemById(id) { const m = /^w(\d+)d(\d)(\w+)$/.exec(id); if (!m) return null; return dayItems(keyOf(+m[1], +m[2])).find(i => i.id === id) || null; }
const isDone = id => !!S.roadmap.done[id];
function setItemDone(it, v) {
  if (v) S.roadmap.done[it.id] = Date.now(); else delete S.roadmap.done[it.id];
  const day = S.days[it.key]; const b = day && day.blocks.find(x => x.slot === it.slot); if (b) b.done = v;
  save();
}
function syncItemFromBlock(key, slot, v) { const it = dayItemMap(key)[slot]; if (!it) return; if (v) S.roadmap.done[it.id] = Date.now(); else delete S.roadmap.done[it.id]; }
function pendingFor(key) {
  const di = dow(parseKey(key)); if (di < 5) return [];
  const n = weekNoOf(key); if (!weekData(n)) return [];
  const skip = new Set(['commute', 'night', 'pending', 'review', 'contest']);
  const out = [];
  for (let d = 0; d < di; d++) { const k = keyOf(n, d); if (k > todayKey()) continue; for (const it of dayItems(k)) if (!skip.has(it.slot) && !isDone(it.id)) out.push(it); }
  return out;
}
function planProgress() {
  const tk = todayKey(); const p = { total: 0, done: 0, due: 0, doneDue: 0 };
  for (let n = 1; n <= RM_WEEKS; n++) for (let di = 0; di < 7; di++) {
    const k = keyOf(n, di);
    for (const it of dayItems(k)) { const d = isDone(it.id); p.total++; if (d) p.done++; if (k <= tk) { p.due++; if (d) p.doneDue++; } }
  }
  return p;
}
function weekProgress(n) { let t = 0, d = 0; for (let di = 0; di < 7; di++) for (const it of dayItems(keyOf(n, di))) { t++; if (isDone(it.id)) d++; } return { t, d }; }
function blockNoteHtml(b, rm, dur) {
  const it = b.slot && rm[b.slot];
  if (b.note) return `<div class="nt">${esc(b.note)}</div>`;
  if (it) return `<div class="nt rm">${isDone(it.id) ? '✓ ' : ''}${esc(it.text)}</div>`;
  return `<div class="nt muted">${esc(areaName(b.area))} · ${fmtDur(dur)}</div>`;
}

/* ---------------- Minutes per track, XP and levels ---------------- */
function laneMinutes(keys) {
  const res = {}; const add = (l, m) => { if (l && m > 0) res[l] = (res[l] || 0) + m; };
  const set = new Set(keys);
  const sess = (S.sessions || []).filter(x => x.mode === 'focus' && set.has(sessionDay(x)));
  for (const x of sess) add(x.lane || laneOfRef(x.kind, x.refId), x.mins);
  for (const k of keys) {
    const d = S.days[k]; if (!d) continue;
    const day0 = parseKey(k).getTime(); let rm = null;
    const daySess = sess.filter(x => sessionDay(x) === k);
    for (const b of d.blocks) {
      if (!b.done) continue;
      let lane = b.lane;
      if (b.slot) { rm ||= dayItemMap(k); if (rm[b.slot] && rm[b.slot].lane) lane = rm[b.slot].lane; }
      if (!lane) continue;
      const bs = day0 + b.start * 60000, be = day0 + b.end * 60000;
      const ov = daySess.reduce((n, x) => n + Math.max(0, Math.min(be, x.end) - Math.max(bs, x.start)) / 60000, 0);
      add(lane, (b.end - b.start) - ov);
    }
  }
  return res;
}
const XP_K = 150, LANE_K = 60;
function levelOf(xp, k = XP_K) { const L = Math.floor(Math.sqrt(Math.max(0, xp) / k)) + 1; const lo = (L - 1) ** 2 * k, hi = L ** 2 * k; return { L, xp: Math.round(xp), lo, hi, p: (xp - lo) / (hi - lo) }; }
const TITLES = [[1, 'Apprentice'], [4, 'Practitioner'], [7, 'Builder'], [10, 'Engineer'], [13, 'Research engineer'], [16, 'Senior engineer'], [20, 'Principal']];
const titleOf = L => TITLES.reduce((t, [l, n]) => L >= l ? n : t, TITLES[0][1]);
function xpStats() {
  const keys = [...new Set([...Object.keys(S.days), ...(S.sessions || []).map(sessionDay)])];
  const lm = laneMinutes(keys);
  const lanes = {}; let total = 0;
  const add = (l, v) => { if (l === 'office') return; total += v; if (l) lanes[l] = (lanes[l] || 0) + v; };
  for (const [l, m] of Object.entries(lm)) add(l, m);
  for (const id of Object.keys(S.roadmap.done)) { const it = itemById(id); if (it) add(it.lane, 25); }
  for (const t of S.tasks) if (t.done) add(t.lane, 10);
  return { total, lanes };
}

/* ---------------- Sidebar: board sub-navigation ---------------- */
function boardSubNav() {
  const open = id => S.tasks.filter(t => !t.done && t.lane === id).length;
  return `<div class="nav-sub">
    <button class="${!UI.lane ? 'on' : ''}" data-lane-nav="">All tracks<span>${S.tasks.filter(t => !t.done).length}</span></button>
    ${S.lanes.map(l => `<button class="${UI.lane === l.id ? 'on' : ''}" data-lane-nav="${l.id}"><i style="--c:${laneColor(l.id)}"></i>${esc(l.name)}<span>${open(l.id) || ''}</span></button>`).join('')}
  </div>`;
}

/* ---------------- Today: mission card ---------------- */
function missionRow(it, { showDay = false } = {}) {
  return `<label class="mi ${isDone(it.id) ? 'done' : ''}" style="--c:${it.lane ? laneColor(it.lane) : 'var(--text-3)'}">
    <input type="checkbox" data-rm="${it.id}" ${isDone(it.id) ? 'checked' : ''}>
    <span class="tm">${showDay ? DAYS[it.di] : it.start != null ? fmt12(it.start) : ''}</span>
    <span class="t">${esc(it.text)}</span>
    ${it.lane ? `<span class="chip"><span class="dot"></span>${esc(laneName(it.lane))}</span>` : ''}
  </label>`;
}
function missionCardHtml(key) {
  const n = weekNoOf(key), w = weekData(n);
  if (!w) {
    if (n < 1) return `<div class="card mission"><div class="card-head"><h3>Mission</h3><button class="btn ghost sm" data-go-roadmap>Roadmap →</button></div>
      <p class="small muted">Your 16-week plan starts ${fmtLong(parseKey(rmStart()))}. Week 1: ${esc(ROADMAP.weeks[0].title)}.</p></div>`;
    return `<div class="card mission"><div class="card-head"><h3>Mission</h3></div><p class="small muted">The 16-week plan is complete. Set the next cycle in the Roadmap.</p></div>`;
  }
  const items = dayItems(key), pend = pendingFor(key);
  const done = items.filter(i => isDone(i.id)).length;
  return `<div class="card mission">
    <div class="card-head"><h3>Today's mission · Week ${n}</h3><button class="btn ghost sm" data-go-roadmap>Roadmap →</button></div>
    <p class="small muted" style="margin:-4px 0 8px">${esc(w.title)}</p>
    <div class="progress" style="margin-bottom:10px"><i style="width:${pct(done, items.length)}%"></i></div>
    <div class="mission-list">${items.map(it => missionRow(it)).join('')}</div>
    ${pend.length ? `<div class="mission-sub">Pending from this week · ${pend.length}</div><div class="mission-list">${pend.slice(0, 8).map(it => missionRow(it, { showDay: true })).join('')}</div>${pend.length > 8 ? `<button class="btn ghost sm" data-go-roadmap style="margin-top:6px">${pend.length - 8} more in the Roadmap →</button>` : ''}` : ''}
  </div>`;
}
function bindMission(scope) {
  $$('[data-rm]', scope).forEach(c => c.onchange = () => { const it = itemById(c.dataset.rm); if (!it) return; setItemDone(it, c.checked); if (c.checked) toast('+25 XP · ' + laneName(it.lane || 'career')); render(); });
  $$('[data-go-roadmap]', scope).forEach(b => b.onclick = () => { UI.view = 'roadmap'; UI.rmWeek = null; render(); });
}

/* ---------------- Roadmap view ---------------- */
function renderRoadmap(v) {
  const tk = todayKey(), curRaw = weekNoOf(tk), cur = clamp(curRaw, 1, RM_WEEKS);
  const sel = clamp(UI.rmWeek || cur, 1, RM_WEEKS), w = weekData(sel);
  const p = planProgress(), xp = UI.xp || xpStats(), lv = levelOf(xp.total);
  const behind = p.due - p.doneDue;
  const phase = ROADMAP.phases.find(ph => sel >= ph.from && sel <= ph.to) || ROADMAP.phases[0];
  const weekLm = laneMinutes(weekKeys());
  const wp = weekProgress(sel);
  const dayCols = Array.from({ length: 7 }, (_, di) => {
    const k = keyOf(sel, di), items = dayItems(k);
    return `<div class="wday ${k === tk ? 'today' : ''} ${di >= 5 ? 'we' : ''}"><div class="wd-head"><b>${DAYS[di]}</b><span>${fmtShort(parseKey(k))}</span></div>${items.map(it => missionRow(it)).join('')}</div>`;
  }).join('');
  v.innerHTML = `
    <div class="view-head">
      <div><h1>Roadmap</h1><p class="sub rm-goal">${esc(S.settings.goal || ROADMAP.goal)} <button class="btn ghost sm" id="editGoal">Edit</button></p></div>
    </div>
    <div class="tiles">
      <div class="tile"><div class="lbl">${curRaw < 1 ? 'Starts' : 'Current week'}</div><div class="val">${curRaw < 1 ? fmtShort(parseKey(rmStart())) : `${Math.min(curRaw, RM_WEEKS)}<small>/ ${RM_WEEKS}</small>`}</div><div class="delta">${esc(ROADMAP.phases.find(ph => cur >= ph.from && cur <= ph.to).name)}</div></div>
      <div class="tile"><div class="lbl">Plan complete</div><div class="val">${pct(p.done, p.total)}<small>%</small></div><div class="delta">${p.done} of ${p.total} items</div></div>
      <div class="tile"><div class="lbl">Schedule</div><div class="val">${behind > 0 ? behind : '✓'}</div><div class="delta ${behind > 0 ? 'down' : 'up'}">${behind > 0 ? `▲ items behind · clear them on the weekend` : p.due ? 'On schedule' : 'Not started yet'}</div></div>
      <div class="tile"><div class="lbl">Level ${lv.L}</div><div class="val" style="font-size:20px">${titleOf(lv.L)}</div><div class="progress" style="margin-top:8px"><i style="width:${Math.round(lv.p * 100)}%"></i></div><div class="delta">${lv.xp.toLocaleString()} XP · ${Math.round(lv.hi - xp.total).toLocaleString()} to level ${lv.L + 1}</div></div>
    </div>
    <div class="phase-strip">${ROADMAP.phases.map(ph => `<div class="ph ${cur >= ph.from && cur <= ph.to ? 'on' : cur > ph.to ? 'past' : ''}" style="flex:${ph.to - ph.from + 1};--c:var(--c-${ph.color})"><b>${ph.n}. ${esc(ph.name)}</b><span>Weeks ${ph.from}${ph.to > ph.from ? '–' + ph.to : ''}</span></div>`).join('')}</div>

    <div class="card week-card">
      <div class="week-head">
        <button class="btn icon" id="rmPrev" ${sel <= 1 ? 'disabled' : ''}>${ICONS.left}</button>
        <div class="wh-mid"><div class="small muted">Week ${sel} · ${fmtShort(parseKey(keyOf(sel, 0)))} – ${fmtShort(parseKey(keyOf(sel, 6)))} · Phase ${phase.n}: ${esc(phase.name)}${sel === curRaw ? ' · this week' : ''}</div><h2>${esc(w.title)}</h2></div>
        <button class="btn icon" id="rmNext" ${sel >= RM_WEEKS ? 'disabled' : ''}>${ICONS.right}</button>
      </div>
      <p class="why">${esc(w.why)}</p>
      <div class="week-meta">
        <div><h3 class="mh">Goals</h3><ul class="goals">${w.goals.map(g => `<li>${esc(g)}</li>`).join('')}</ul></div>
        <div><h3 class="mh">Deliverable</h3><p class="deliv">${esc(w.deliverable)}</p>
          ${w.resources.length ? `<h3 class="mh" style="margin-top:12px">Resources</h3><div class="res">${w.resources.map(([t, n, u]) => u ? `<a href="${esc(u)}" target="_blank" rel="noopener"><span class="rt">${esc(t)}</span>${esc(n)}</a>` : `<span class="nolink"><span class="rt">${esc(t)}</span>${esc(n)}</span>`).join('')}</div>` : ''}
        </div>
        <div><h3 class="mh">Progress</h3><div class="val-big">${pct(wp.d, wp.t)}%</div><div class="progress"><i style="width:${pct(wp.d, wp.t)}%"></i></div><p class="small muted" style="margin-top:6px">${wp.d} of ${wp.t} items</p></div>
      </div>
      <div class="week-grid">${dayCols}</div>
    </div>

    <div class="rm-grid">
      <div class="card">
        <div class="card-head"><h3>Skill tracks</h3><span class="small muted">level · this week vs target</span></div>
        <div class="skills">${S.lanes.filter(l => l.id !== 'office').map(l => { const lx = levelOf(xp.lanes[l.id] || 0, LANE_K); const h = (weekLm[l.id] || 0) / 60; return `
          <div class="skill" style="--c:${laneColor(l.id)}"><div class="sk-top"><span class="chip"><span class="dot"></span>${esc(l.name)}</span><b>Lv ${lx.L}</b></div>
          <div class="progress"><i style="width:${Math.round(lx.p * 100)}%"></i></div>
          <div class="small muted">${h.toFixed(1)}h of ${l.target}h this week</div></div>`; }).join('')}</div>
      </div>
      <div class="card">
        <div class="card-head"><h3>How to study</h3></div>
        <ol class="approach">${ROADMAP.approach.map(([h, t]) => `<li><b>${esc(h)}.</b> ${esc(t)}</li>`).join('')}</ol>
      </div>
    </div>

    <div class="card" style="margin-top:16px">
      <div class="card-head"><h3>All 16 weeks</h3>
        <div class="actions" style="display:flex;gap:6px;align-items:center"><span class="small muted">Plan starts</span><input type="date" class="input" id="rmStart" value="${rmStart()}" style="width:auto;padding:5px 8px"><button class="btn sm" id="rmShiftBack" title="Pull the plan one week earlier">−1 week</button><button class="btn sm" id="rmShift" title="Push the whole plan one week later if you fell behind">+1 week</button></div></div>
      <div class="weeks-list">${ROADMAP.weeks.map(x => { const q = weekProgress(x.n); return `<button class="wrow ${x.n === sel ? 'on' : ''} ${x.n === curRaw ? 'cur' : ''}" data-week="${x.n}">
        <span class="wn">W${x.n}</span><span class="wt">${esc(x.title)}</span><span class="wd">${fmtShort(parseKey(keyOf(x.n, 0)))}</span>
        <span class="wp"><span class="progress"><i style="width:${pct(q.d, q.t)}%"></i></span></span><span class="wpc">${pct(q.d, q.t)}%</span></button>`; }).join('')}</div>
    </div>`;
  bindMission(v);
  $('#rmPrev').onclick = () => { UI.rmWeek = sel - 1; render(); };
  $('#rmNext').onclick = () => { UI.rmWeek = sel + 1; render(); };
  $$('[data-week]', v).forEach(b => b.onclick = () => { UI.rmWeek = +b.dataset.week; render(); });
  const shift = d => { S.roadmap.start = dateKey(addDays(parseKey(rmStart()), d)); save(); render(); toast(`Plan now starts ${fmtShort(parseKey(rmStart()))}`); };
  $('#rmShift').onclick = () => shift(7);
  $('#rmShiftBack').onclick = () => shift(-7);
  $('#rmStart').onchange = e => { if (!e.target.value) return; const d = parseKey(e.target.value); S.roadmap.start = dateKey(addDays(d, -dow(d))); save(); render(); };
  $('#editGoal').onclick = () => openModal({ title: 'Your 16-week goal', fields: [{ k: 'goal', label: 'Goal', type: 'textarea' }], values: { goal: S.settings.goal || ROADMAP.goal }, onSave: x => { S.settings.goal = x.goal; save(); render(); } });
}

/* ---------------- Day templates view ---------------- */
function renderRoutine(v) {
  const items = [...S.routine].sort((a, b) => toMin(a.start) - toMin(b.start));
  const dur = r => toMin(r.end) - toMin(r.start);
  const wkd = items.filter(r => (r.days || []).some(d => d < 5)), wke = items.filter(r => (r.days || []).some(d => d >= 5));
  const studyMin = list => list.filter(r => r.slot && r.slot !== 'commute' && r.lane !== 'office').reduce((n, r) => n + dur(r), 0);
  const row = r => `<div class="routine-item" data-id="${r.id}" style="--c:${areaColor(r.area)}">
      <span class="grip">${ICONS.grip}</span>
      <div class="tm">${fmt12(toMin(r.start))} – ${fmt12(toMin(r.end))}<small>${fmtDur(dur(r))}</small></div>
      <div><div class="t">${esc(r.title)}</div><div class="nt">${r.slot ? 'Filled daily from the roadmap' : esc(r.note || areaName(r.area))}</div></div>
      <div class="days">${DAYS.map((d, i) => `<b class="${(r.days || []).includes(i) ? 'on' : ''}">${d[0]}</b>`).join('')}</div>
      <span class="chip"><span class="dot"></span>${esc(r.lane ? laneName(r.lane) : areaName(r.area))}</span>
    </div>`;
  v.innerHTML = `
    <div class="view-head">
      <div><h1>Day templates</h1><p class="sub">Every new day is filled from these. Blocks marked "from the roadmap" show that day's task automatically.</p></div>
      <div class="actions"><button class="btn" id="backToday">← Today</button><button class="btn" id="resetRoutine">Reset to the mentor plan</button><button class="btn primary" id="addRoutine">${ICONS.plus} Block</button></div>
    </div>
    <div class="tiles">
      <div class="tile"><div class="lbl">Weekday study time</div><div class="val">${fmtHrs(studyMin(wkd.filter(r => (r.days || []).includes(1))))}</div><div class="delta">Tue–Fri · Monday ${fmtHrs(studyMin(wkd.filter(r => (r.days || []).includes(0))))}</div></div>
      <div class="tile"><div class="lbl">Weekend study time</div><div class="val">${fmtHrs(studyMin(wke.filter(r => (r.days || []).includes(5))))}</div><div class="delta">per day</div></div>
      <div class="tile"><div class="lbl">Sleep window</div><div class="val">23:00</div><div class="delta">to 05:45</div></div>
    </div>
    <h3 class="sec-h">Weekdays · Monday to Friday</h3>
    <div class="routine-list">${wkd.map(row).join('') || '<div class="empty">No weekday blocks</div>'}</div>
    <h3 class="sec-h">Weekend · Saturday and Sunday</h3>
    <div class="routine-list">${wke.map(row).join('') || '<div class="empty">No weekend blocks</div>'}</div>`;
  const laneOpts = [{ v: '', l: 'No track' }, ...S.lanes.map(l => ({ v: l.id, l: l.name }))];
  const edit = r => openModal({
    title: r ? 'Edit template block' : 'New template block',
    fields: [
      { k: 'title', label: 'What', required: true, autofocus: true },
      { k: 'area', label: 'Area', type: 'area', half: true },
      { k: 'lane', label: 'Track (for analytics)', type: 'select', options: laneOpts, half: true },
      { k: 'start', label: 'From', type: 'time', min: S.settings.dayStart * 60, max: S.settings.dayEnd * 60 - 5, half: true, linkEnd: 'end' },
      { k: 'end', label: 'To', type: 'time', min: S.settings.dayStart * 60 + 5, max: S.settings.dayEnd * 60, half: true },
      { k: 'days', label: 'Days', type: 'days' },
      { k: 'note', label: 'Note', type: 'textarea' },
    ],
    values: r ? { ...r, lane: r.lane || '', start: toMin(r.start), end: toMin(r.end) } : { area: S.areas[0].id, lane: '', start: 9 * 60, end: 10 * 60, days: [0, 1, 2, 3, 4] },
    onSave: x => {
      if (x.end <= x.start) x.end = x.start + 30;
      const rec = { title: x.title, area: x.area, lane: x.lane || null, start: fromMin(x.start), end: fromMin(x.end), days: x.days, note: x.note };
      if (r) Object.assign(r, rec); else S.routine.push({ id: uid(), ...rec });
      save(); render();
    },
    onDelete: r ? () => { S.routine = S.routine.filter(x => x !== r); save(); render(); } : null,
  });
  $('#addRoutine').onclick = () => edit(null);
  $('#backToday').onclick = () => { UI.view = 'today'; render(); };
  $$('.routine-item', v).forEach(el => el.onclick = () => edit(S.routine.find(r => r.id === el.dataset.id)));
  $('#resetRoutine').onclick = async () => { if (await confirmModal('Reset templates', 'Replace your templates with the mentor plan (weekday office schedule, weekend build days)? Days already planned are kept.', { label: 'Reset' })) { S.routine = planRoutine(); save(); render(); } };
}

/* ---------------- Focus Board: one board, many tracks ---------------- */
const QRANK = { vital: 0, later: 1, quick: 2, someday: 3 };
function dueHtml(t) {
  if (!t.due) return '';
  const tk = todayKey(); const cls = t.due < tk ? 'over' : t.due === tk ? 'today' : '';
  return `<span class="due ${cls}">${t.due === tk ? 'Due today' : t.due < tk ? 'Overdue · ' + fmtShort(parseKey(t.due)) : 'Due ' + fmtShort(parseKey(t.due))}</span>`;
}
function taskRowHtml(t, { moves = false, showQ = false } = {}) {
  return `<div class="task ${t.done ? 'done' : ''}" draggable="true" data-id="${t.id}">
    <input type="checkbox" ${t.done ? 'checked' : ''}><div><div class="t">${esc(t.title)}</div>
    <div class="meta">${showQ ? `<span class="chip">${esc(QUADS.find(q => q.id === t.q)?.name || '')}</span>` : ''}${dueHtml(t)}<span class="chip time" title="Focus time spent / estimate">⏱ <span data-timer-spent="task:${t.id}">${fmtDur(spentOn('task', t.id))}</span> / ${fmtDur(t.estimate || S.settings.focusMin)}</span></div>
    ${t.note ? `<div class="nt">${esc(t.note)}</div>` : ''}</div>
    <span class="side">${t.done ? '' : timerButton('task', t)}${moves ? `<span class="mv"><button class="btn ghost icon sm" data-mv="top" title="Move to top">&#8648;</button><button class="btn ghost icon sm" data-mv="up" title="Move up">&#8593;</button><button class="btn ghost icon sm" data-mv="down" title="Move down">&#8595;</button><button class="btn ghost icon sm" data-mv="bottom" title="Move to bottom">&#8650;</button></span>` : ''}</span>
  </div>`;
}
function quickAddHtml({ lane = '', q = '' } = {}) {
  return `<form class="quick-add" data-lane="${lane}" data-q="${q}" autocomplete="off">
    <input class="input" name="title" placeholder="Add a task — Enter to save">
    <div class="qa-opts">
      ${lane ? '' : `<select class="input" name="lane" title="Which track?"><option value="">Track…</option>${S.lanes.map(l => `<option value="${l.id}">${esc(l.name)}</option>`).join('')}</select>`}
      ${q ? '' : `<select class="input" name="q" title="Priority">${QUADS.map(x => `<option value="${x.id}">${x.name}</option>`).join('')}</select>`}
      <select class="input" name="est" title="Focus time">${[25, 45, 60, 90, 120].map(m => `<option value="${m}" ${m === S.settings.focusMin ? 'selected' : ''}>⏱ ${m} min</option>`).join('')}</select>
      <input class="input" type="date" name="due" title="Due date">
      <button class="btn primary sm" type="submit">Add</button>
    </div>
  </form>`;
}
function bindQuickAdd(scope) {
  $$('.quick-add', scope).forEach(f => {
    f.onsubmit = e => {
      e.preventDefault();
      const fd = new FormData(f); const title = (fd.get('title') || '').trim();
      if (!title) return $('[name=title]', f).focus();
      const lane = f.dataset.lane || fd.get('lane');
      if (!lane) { toast('Pick a track for this task'); return $('[name=lane]', f).focus(); }
      const q = f.dataset.q || fd.get('q') || 'vital';
      S.tasks.push({ id: uid(), title, lane, q, area: laneById(lane).area, estimate: +fd.get('est') || S.settings.focusMin, due: fd.get('due') || '', note: '', done: false, createdAt: Date.now(), order: Date.now() });
      save(); render(); toast(`Added to ${laneName(lane)}`);
      setTimeout(() => $(`.quick-add[data-lane="${f.dataset.lane}"][data-q="${f.dataset.q}"] [name=title]`)?.focus(), 0);
    };
  });
}
function editTask(t, { lane, q } = {}) {
  openModal({
    title: t ? 'Edit task' : 'New task',
    fields: [
      { k: 'title', label: 'Task', required: true, autofocus: true },
      { k: 'lane', label: 'Track', type: 'select', options: S.lanes.map(l => ({ v: l.id, l: l.name })), half: true },
      { k: 'q', label: 'Priority block', type: 'select', options: QUADS.map(x => ({ v: x.id, l: x.name })), half: true },
      { k: 'estimate', label: 'Focus timer (minutes)', type: 'number', min: 5, step: 5, half: true },
      { k: 'due', label: 'Due date', type: 'date', half: true },
      { k: 'note', label: 'Notes', type: 'textarea', placeholder: 'Context, links, sub-steps…' },
      { k: 'done', label: 'Done', type: 'checkbox' },
    ],
    values: t ? { ...t, estimate: t.estimate || S.settings.focusMin } : { lane: lane || UI.lane || 'office', q: q || 'vital', estimate: S.settings.focusMin, due: '', note: '', done: false },
    onSave: x => {
      x.area = laneById(x.lane).area;
      if (t) { if (x.done && !t.done) t.doneAt = Date.now(); if (!x.done) t.doneAt = null; Object.assign(t, x); }
      else S.tasks.push({ id: uid(), createdAt: Date.now(), doneAt: x.done ? Date.now() : null, order: Date.now(), ...x });
      save(); render();
    },
    onDelete: t ? () => { S.tasks = S.tasks.filter(x => x !== t); save(); render(); } : null,
  });
}
function bindTaskRows(scope, { lane } = {}) {
  $$('.task', scope).forEach(el => {
    const t = S.tasks.find(x => x.id === el.dataset.id); if (!t) return;
    $('input', el).onclick = e => { e.stopPropagation(); t.done = e.target.checked; t.doneAt = t.done ? Date.now() : null; save(); if (t.done) toast('+10 XP · ' + laneName(t.lane)); render(); };
    el.onclick = e => { if (e.target.closest('[data-mv], [data-timer]')) return; editTask(t); };
    $$('[data-mv]', el).forEach(b => b.onclick = e => {
      e.stopPropagation();
      const list = quadList(t.q, UI.showDone, t.lane); const i = list.indexOf(t);
      const to = { top: 0, up: i - 1, down: i + 1, bottom: list.length - 1 }[b.dataset.mv];
      if (to !== i) moveTask(t, t.q, to);
    });
    el.addEventListener('dragstart', e => { e.dataTransfer.setData('text/plain', 'task:' + t.id); e.dataTransfer.effectAllowed = 'move'; el.classList.add('dragging'); });
    el.addEventListener('dragend', () => el.classList.remove('dragging'));
  });
}
function boardTiles() {
  const open = S.tasks.filter(t => !t.done);
  const total = S.tasks.length, done = total - open.length;
  return `<div class="tiles">
    <div class="tile"><div class="lbl">Open</div><div class="val">${open.length}</div><div class="delta">${open.filter(t => t.q === 'vital').length} very important</div></div>
    <div class="tile"><div class="lbl">Done today</div><div class="val">${tasksDoneIn([todayKey()])}</div></div>
    <div class="tile"><div class="lbl">Done this week</div><div class="val">${tasksDoneIn(weekKeys())}</div></div>
    <div class="tile"><div class="lbl">Overall</div><div class="val">${pct(done, total)}<small>%</small></div><div class="delta">${done} of ${total} tasks</div></div>
  </div>`;
}
function renderBoard(v) {
  if (UI.lane && !S.lanes.some(l => l.id === UI.lane)) UI.lane = null;
  return UI.lane ? renderLaneBoard(v, laneById(UI.lane)) : renderBoardOverview(v);
}
function renderBoardOverview(v) {
  const lm = laneMinutes(weekKeys());
  const wk = new Set(weekKeys());
  v.innerHTML = `
    <div class="view-head">
      <div><h1>Focus Board</h1><p class="sub">One board, one block per track. Open a track to work its four priority blocks.</p></div>
      <div class="actions"><button class="btn primary" id="addTask">${ICONS.plus} Task</button></div>
    </div>
    ${boardTiles()}
    <div class="card" style="margin-bottom:16px"><div class="card-head"><h3>Quick add</h3><span class="small muted">Track, priority, timer and due date are asked up front</span></div>${quickAddHtml()}</div>
    <div class="lane-grid">${S.lanes.map(l => {
      const all = S.tasks.filter(t => t.lane === l.id), open = all.filter(t => !t.done);
      const top = [...open].sort((a, b) => QRANK[a.q] - QRANK[b.q] || taskOrder(a) - taskOrder(b)).slice(0, 3);
      const m = lm[l.id] || 0, dw = all.filter(t => t.done && t.doneAt && wk.has(dateKey(new Date(t.doneAt)))).length;
      return `<div class="lane-card" style="--c:${laneColor(l.id)}">
        <div class="lc-head" data-open="${l.id}"><div><h3>${esc(l.name)}</h3><p class="small muted">${esc(l.desc || '')}</p></div><span class="btn ghost sm">Open →</span></div>
        <div class="lc-stats"><span><b>${open.length}</b> open</span><span><b>${open.filter(t => t.q === 'vital').length}</b> very important</span><span><b>${dw}</b> done this week</span></div>
        ${l.target ? `<div class="lc-time"><div class="progress"><i style="width:${Math.min(100, pct(m, l.target * 60))}%"></i></div><span class="small muted">${fmtHrs(Math.round(m))} of ${l.target}h this week</span></div>` : ''}
        <div class="tasks">${top.map(t => taskRowHtml(t, { showQ: true })).join('') || '<div class="empty small">Nothing open</div>'}</div>
        ${quickAddHtml({ lane: l.id })}
      </div>`; }).join('')}</div>`;
  $('#addTask').onclick = () => editTask(null);
  $$('[data-open]', v).forEach(h => h.onclick = () => { UI.lane = h.dataset.open; render(); });
  bindQuickAdd(v); bindTaskRows(v);
}
function renderLaneBoard(v, lane) {
  const lm = laneMinutes(weekKeys()), m = lm[lane.id] || 0;
  v.innerHTML = `
    <div class="view-head">
      <div><button class="btn ghost sm" id="backBoard" style="margin-left:-8px">← All tracks</button><h1 style="margin-top:4px">${esc(lane.name)}</h1><p class="sub">${esc(lane.desc || '')}${lane.target ? ` · ${fmtHrs(Math.round(m))} of ${lane.target}h this week` : ''}</p></div>
      <div class="actions"><label class="check"><input type="checkbox" id="showDone" ${UI.showDone ? 'checked' : ''}> Show completed</label><button class="btn" id="laneTarget">Weekly target</button><button class="btn primary" id="addTask">${ICONS.plus} Task</button></div>
    </div>
    <div class="lane-tabs">${S.lanes.map(l => `<button class="${l.id === lane.id ? 'on' : ''}" data-tab="${l.id}" style="--c:${laneColor(l.id)}"><i></i>${esc(l.name)}<span>${S.tasks.filter(t => !t.done && t.lane === l.id).length || ''}</span></button>`).join('')}</div>
    <div class="board">${QUADS.map(q => {
      const all = quadList(q.id, true, lane.id), dn = all.filter(t => t.done).length;
      const list = quadList(q.id, UI.showDone, lane.id);
      return `<div class="quad" data-q="${q.id}" style="--qc:${q.color}">
        <div class="quad-head"><h3>${q.name}</h3><span class="cnt">${dn}/${all.length}</span></div>
        <div class="desc">${q.desc}</div>
        <div class="progress"><i style="width:${pct(dn, all.length)}%"></i></div>
        ${quickAddHtml({ lane: lane.id, q: q.id })}
        <div class="tasks">${list.map(t => taskRowHtml(t, { moves: true })).join('') || '<div class="empty small">Nothing here</div>'}</div>
      </div>`; }).join('')}</div>`;
  $('#backBoard').onclick = () => { UI.lane = null; render(); };
  $('#addTask').onclick = () => editTask(null, { lane: lane.id });
  $('#showDone').onchange = e => { UI.showDone = e.target.checked; render(); };
  $('#laneTarget').onclick = () => openModal({ title: `Weekly target · ${lane.name}`, fields: [{ k: 'target', label: 'Hours per week (0 = no target)', type: 'number', min: 0, max: 60, step: 0.5 }, { k: 'desc', label: 'Description', placeholder: 'What this track is for' }], values: lane, onSave: x => { const l = S.lanes.find(y => y.id === lane.id); l.target = +x.target || 0; l.desc = x.desc; save(); render(); } });
  $$('[data-tab]', v).forEach(b => b.onclick = () => { UI.lane = b.dataset.tab; render(); });
  bindQuickAdd(v); bindTaskRows(v);
  // drag to reorder within and across priority blocks
  let drop = null;
  const clearDrop = () => { drop = null; $$('.task.drop-before, .task.drop-after', v).forEach(x => x.classList.remove('drop-before', 'drop-after')); };
  $$('.task', v).forEach(el => el.addEventListener('dragover', e => {
    e.preventDefault(); const r = el.getBoundingClientRect(); const before = e.clientY < r.top + r.height / 2;
    if (drop?.id !== el.dataset.id || drop.before !== before) { clearDrop(); drop = { id: el.dataset.id, before }; el.classList.add(before ? 'drop-before' : 'drop-after'); }
  }));
  $$('.quad', v).forEach(q => {
    q.addEventListener('dragover', e => { e.preventDefault(); q.classList.add('drag-over'); if (!e.target.closest('.task')) clearDrop(); });
    q.addEventListener('dragleave', e => { if (!q.contains(e.relatedTarget)) { q.classList.remove('drag-over'); clearDrop(); } });
    q.addEventListener('drop', e => {
      e.preventDefault(); q.classList.remove('drag-over');
      const d = e.dataTransfer.getData('text/plain'); const t = d.startsWith('task:') && S.tasks.find(x => x.id === d.slice(5));
      if (!t) return clearDrop();
      t.lane = lane.id; t.area = lane.area;
      const list = quadList(q.dataset.q, UI.showDone, lane.id).filter(x => x !== t);
      let index = list.length;
      if (drop) { const i = list.findIndex(x => x.id === drop.id); if (i >= 0) index = i + (drop.before ? 0 : 1); }
      clearDrop(); moveTask(t, q.dataset.q, index);
    });
  });
}

/* ---------------- Analytics: insights ---------------- */
const STATUS = { good: ['✓', 'On track', 'var(--good)'], warn: ['▲', 'Lagging', 'var(--warning)'], bad: ['✕', 'Behind', 'var(--critical)'] };
function renderInsights(el, keys) {
  const tk = todayKey(), elapsed = keys.filter(k => k <= tk);
  const scale = Math.max(1, elapsed.length) / 7;
  const lm = laneMinutes(elapsed);
  const rows = S.lanes.filter(l => l.target > 0).map(l => {
    const actual = (lm[l.id] || 0) / 60, target = l.target * scale, r = target ? actual / target : 0;
    return { l, actual, target, r, st: r >= 0.8 ? 'good' : r >= 0.4 ? 'warn' : 'bad' };
  });
  const items = elapsed.flatMap(k => dayItems(k)), itemsDone = items.filter(i => isDone(i.id)).length;
  const skipped = {}; let pastBlocks = 0;
  for (const k of elapsed) { if (k >= tk) continue; const d = S.days[k]; if (!d) continue; for (const b of d.blocks) { if (!b.slot && !b.lane) continue; pastBlocks++; if (!b.done) skipped[b.title] = (skipped[b.title] || 0) + 1; } }
  const worstSkip = Object.entries(skipped).sort((a, b) => b[1] - a[1])[0];
  const byDow = Array.from({ length: 7 }, () => []);
  for (const k of lastNDays(28)) { const s = dayStats(k); if (s) byDow[dow(parseKey(k))].push(s.rate); }
  const avgDow = byDow.map((a, i) => ({ i, v: a.length ? a.reduce((x, y) => x + y, 0) / a.length : null })).filter(x => x.v != null);
  const sorted = [...rows].sort((a, b) => a.r - b.r);
  const notes = [];
  if (sorted.length && sorted[0].r < 0.8) notes.push(['bad', `Biggest gap: <b>${esc(sorted[0].l.name)}</b> at ${sorted[0].actual.toFixed(1)}h of ${sorted[0].target.toFixed(1)}h so far. Put its next block first thing tomorrow.`]);
  if (sorted.length && sorted[sorted.length - 1].r >= 0.8) notes.push(['good', `Strongest: <b>${esc(sorted[sorted.length - 1].l.name)}</b> at ${Math.round(sorted[sorted.length - 1].r * 100)}% of target.`]);
  if (items.length) notes.push([itemsDone / items.length >= 0.8 ? 'good' : itemsDone / items.length >= 0.5 ? 'warn' : 'bad', `Plan adherence: ${itemsDone} of ${items.length} roadmap items done (${pct(itemsDone, items.length)}%).`]);
  if (worstSkip && worstSkip[1] > 0) notes.push(['warn', `Most skipped block: <b>${esc(worstSkip[0])}</b>, missed ${worstSkip[1]} time${worstSkip[1] === 1 ? '' : 's'}. Move it, shorten it, or protect it.`]);
  if (avgDow.length >= 3) { const s = [...avgDow].sort((a, b) => b.v - a.v); notes.push(['good', `Best day (last 4 weeks): <b>${DAYS[s[0].i]}</b> at ${Math.round(s[0].v)}%. Weakest: <b>${DAYS[s[s.length - 1].i]}</b> at ${Math.round(s[s.length - 1].v)}%.`]); }
  if (!notes.length) notes.push(['warn', 'Not enough data yet. Tick blocks on Today and use the timer; insights appear within a day or two.']);
  el.innerHTML = `<div class="ins-grid">
    <div class="ins-rows">${rows.map(x => { const [ic, lbl, c] = STATUS[x.st]; return `<div class="ins-row" style="--c:${laneColor(x.l.id)}">
      <span class="n">${esc(x.l.name)}</span>
      <span class="bar"><span class="fill" style="width:${Math.min(100, x.r * 100)}%"></span><span class="tgt"></span></span>
      <span class="v">${x.actual.toFixed(1)} / ${x.target.toFixed(1)}h</span>
      <span class="st" style="color:${c}">${ic} ${lbl}</span></div>`; }).join('')}</div>
    <ul class="ins-notes">${notes.map(([s, t]) => `<li><span class="st" style="color:${STATUS[s][2]}">${STATUS[s][0]}</span><span>${t}</span></li>`).join('')}</ul>
  </div>`;
}

/* ---------------- Analytics: month sheet ---------------- */
function monthSheetData(off) {
  const keys = monthKeys(off), tk = todayKey();
  const perDay = keys.map(k => ({ k, lm: laneMinutes([k]), items: dayItems(k), s: dayStats(k), f: focusMins(sessionsIn([k])), t: tasksDoneIn([k]) }));
  const rows = [];
  for (const l of S.lanes) {
    const daily = l.target ? l.target * 60 / 7 : 240;
    const vals = perDay.map(d => Math.round(d.lm[l.id] || 0));
    if (!vals.some(Boolean) && !l.target) continue;
    rows.push({ name: l.name, c: laneColor(l.id), cells: vals.map((m, i) => ({ txt: m ? (m >= 60 ? (m / 60).toFixed(1) + 'h' : m + 'm') : '', a: Math.min(1, m / daily), csv: m, future: keys[i] > tk })), total: fmtHrs(vals.reduce((a, b) => a + b, 0)), csvTotal: vals.reduce((a, b) => a + b, 0) });
  }
  rows.push({ name: 'Roadmap items', c: 'var(--accent)', sep: true, cells: perDay.map(d => { const n = d.items.length, dn = d.items.filter(i => isDone(i.id)).length; return { txt: n ? `${dn}/${n}` : '', a: n ? dn / n : 0, csv: n ? `${dn}/${n}` : '', future: d.k > tk }; }), total: (() => { const n = perDay.reduce((a, d) => a + d.items.length, 0), dn = perDay.reduce((a, d) => a + d.items.filter(i => isDone(i.id)).length, 0); return `${dn}/${n}`; })() });
  rows.push({ name: 'Day blocks done', c: 'var(--accent)', cells: perDay.map(d => ({ txt: d.s ? d.s.rate + '%' : '', a: d.s ? d.s.rate / 100 : 0, csv: d.s ? d.s.rate : '', future: d.k > tk })), total: (() => { const a = perDay.filter(d => d.s); return a.length ? Math.round(a.reduce((x, d) => x + d.s.rate, 0) / a.length) + '%' : ''; })() });
  rows.push({ name: 'Focus timer', c: 'var(--accent)', cells: perDay.map(d => ({ txt: d.f ? Math.round(d.f) + 'm' : '', a: Math.min(1, d.f / 240), csv: Math.round(d.f), future: d.k > tk })), total: fmtHrs(Math.round(perDay.reduce((a, d) => a + d.f, 0))) });
  rows.push({ name: 'Tasks done', c: 'var(--accent)', cells: perDay.map(d => ({ txt: d.t || '', a: Math.min(1, d.t / 5), csv: d.t, future: d.k > tk })), total: perDay.reduce((a, d) => a + d.t, 0) });
  return { keys, rows };
}
function renderMonthSheet(el) {
  const off = UI.sheetOff || 0; const { keys, rows } = monthSheetData(off);
  const d0 = parseKey(keys[0]), tk = todayKey();
  el.innerHTML = `
    <div class="sheet-head"><button class="btn icon sm" id="shPrev">${ICONS.left}</button><b>${MONTHS[d0.getMonth()]} ${d0.getFullYear()}</b><button class="btn icon sm" id="shNext" ${off >= 0 ? 'disabled' : ''}>${ICONS.right}</button>
      <span class="small muted" style="flex:1">Darker = closer to that track's daily target. Hours per track count ticked blocks plus timer sessions, never twice.</span><button class="btn sm" id="shCsv">Export CSV</button></div>
    <div class="sheet-wrap"><table class="sheet"><thead><tr><th class="rh">Track</th>${keys.map(k => { const d = parseKey(k); return `<th class="${dow(d) >= 5 ? 'we' : ''} ${k === tk ? 'td' : ''}"><span>${'MTWTFSS'[dow(d)]}</span>${d.getDate()}</th>`; }).join('')}<th class="tot">Total</th></tr></thead>
    <tbody>${rows.map(r => `<tr class="${r.sep ? 'sep' : ''}"><th class="rh"><i style="--c:${r.c}"></i>${esc(r.name)}</th>${r.cells.map((c, i) => `<td class="${c.future ? 'fut' : ''} ${dow(parseKey(keys[i])) >= 5 ? 'we' : ''}" style="${c.a ? `background:color-mix(in srgb, ${r.c} ${Math.round(15 + c.a * 60)}%, transparent)` : ''}" title="${esc(r.name)} · ${fmtShort(parseKey(keys[i]))}${c.txt !== '' ? ' · ' + c.txt : ''}">${c.txt}</td>`).join('')}<td class="tot">${r.total}</td></tr>`).join('')}</tbody></table></div>`;
  $('#shPrev').onclick = () => { UI.sheetOff = off - 1; renderMonthSheet(el); };
  $('#shNext').onclick = () => { UI.sheetOff = Math.min(0, off + 1); renderMonthSheet(el); };
  $('#shCsv').onclick = () => {
    const q = s => `"${String(s).replace(/"/g, '""')}"`;
    const lines = [['Track', ...keys, 'Total'].map(q).join(',')];
    for (const r of rows) lines.push([r.name, ...r.cells.map(c => c.csv ?? ''), r.csvTotal ?? r.total].map(q).join(','));
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/csv' }));
    a.download = `dayos-${keys[0].slice(0, 7)}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
}
