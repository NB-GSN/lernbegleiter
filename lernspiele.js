/* Lernbegleiter – Spielesaal
 * Die Lernspiele liegen als Unterordner in spiele/<fach>/ (jede Nacht frisch aus ihren Repos geholt,
 * siehe tools/spiele-holen.sh). Weil sie unter derselben Adresse laufen, kann der Lernbegleiter ihren
 * Spielstand direkt aus dem localStorage lesen. Die Spiele selbst werden nicht verändert.
 */
'use strict';

const LATEIN_ARENEN = ['capua', 'ostia', 'pompeji', 'karthago', 'germania', 'palatium', 'colosseum'];

const LERNSPIELE = [
  {
    id: 'latein', subject: 'Latein', name: 'Gladiator der Formen', key: 'gladiator-formarum-paul-v1',
    color: '#e8b04b', unit: 'Arenen', total: LATEIN_ARENEN.length,
    topic: 'Deklinationen, Konjugationen, Satzbau',
    train: '10 Minuten Übungsplatz', focus: 'Schwerpunkt Formen bestimmen und bilden',
    progress: s => ({ done: LATEIN_ARENEN.filter(a => s.won && s.won[a]).length, boss: !!s.bossWon || !!(s.won && s.won.colosseum) }),
    trainedOn: (s, d) => (s.trainDays || []).includes(d) || ((s.days || {})[d]?.a || 0) >= 10,
  },
  {
    id: 'erdkunde', subject: 'Erdkunde', name: 'Expedition Äquator', key: 'expedition-aequator-v1',
    color: '#22d3ee', unit: 'Stempel', total: 8,
    topic: 'Klimazonen, Klimadiagramme, Regenwald',
    train: 'eine Station wiederholen', focus: 'Klimadiagramme lesen',
    progress: s => ({ done: Math.min(8, Object.keys(s.stamps || {}).length), boss: !!(s.boss && s.boss.wins) }),
  },
  {
    id: 'physik', subject: 'Physik', name: 'Lichtstrahl-Expedition', key: 'lichtstrahl-expedition-v1',
    color: '#818cf8', unit: 'Hallen', total: 6,
    topic: 'Spiegelbild, Reflexion, Brechung',
    train: 'eine Halle wiederholen', focus: 'Reflexion und Brechung',
    progress: s => ({ done: Math.min(6, Object.keys(s.stamps || {}).length), boss: !!(s.boss && s.boss.wins) }),
  },
  {
    id: 'musik', subject: 'Musik', name: 'Intervall-Expedition', key: 'intervall-expedition-v1',
    color: '#c084fc', unit: 'Lager', total: 8,
    topic: 'Intervalle bestimmen und hören',
    train: 'ein Lager wiederholen', focus: 'Intervalle hören',
    progress: s => ({ done: Math.min(8, Object.keys(s.stars || {}).length), boss: !!(s.boss && s.boss.wins) }),
  },
];

const XP_LERNSPIEL = 10;          // einmal am Tag für Training im Spielesaal
const TRAIN_DAYS_BEFORE = 10;     // so viele Tage vor einer Arbeit schlägt „Als Nächstes“ Training vor
const PLAYED_SECONDS = 180;       // ab so viel Spielzeit gilt ein Spiel heute als geübt

const LSP_ICON = {
  latein: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M11 13c3.5-7 22.5-7 26 0" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/><path d="M11 36V28c0-7.5 5.8-13 13-13s13 5.5 13 13v8" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><path d="M14 23h20M19 23v13M24 23v13M29 23v13M8 36h32" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>',
  erdkunde: '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="16" fill="none" stroke="currentColor" stroke-width="3"/><path d="M8 24h32M24 8c-6 5-6 27 0 32M24 8c6 5 6 27 0 32" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M11 16h26M11 32h26" stroke="currentColor" stroke-width="1.8" opacity=".6"/></svg>',
  physik: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 9L39 36H9z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><path d="M2 26l14-2" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M31 25l15-6M31 27l15 1M31 29l14 7" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
  musik: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M19 34V10l18-4v24" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><path d="M19 16l18-4" stroke="currentColor" stroke-width="3"/><ellipse cx="14" cy="34" rx="6" ry="4.6" fill="currentColor"/><ellipse cx="32" cy="30" rx="6" ry="4.6" fill="currentColor"/></svg>',
};

function readGame(g) {
  try { const s = JSON.parse(localStorage.getItem(g.key) || 'null'); return s && typeof s === 'object' ? s : null; }
  catch (e) { return null; }
}

/* Spielzeit-Schnappschuss vom Tagesbeginn, damit wir erkennen, ob heute gespielt wurde. */
function lspSnapshot() {
  const today = todayISO();
  if (S.lsp && S.lsp.date === today) return S.lsp;
  S.lsp = { date: today, t: {} };
  LERNSPIELE.forEach(g => { const s = readGame(g); S.lsp.t[g.id] = s ? (s.time || 0) : 0; });
  save();
  return S.lsp;
}

function lspInfo(g) {
  const s = readGame(g);
  const today = todayISO();
  const p = s ? g.progress(s) : { done: 0, boss: false };
  const snap = lspSnapshot().t[g.id] || 0;
  const played = !!s && ((g.trainedOn && g.trainedOn(s, today)) || ((s.time || 0) - snap) >= PLAYED_SECONDS);
  const subj = S.subjects.find(x => x.name.toLowerCase() === g.subject.toLowerCase());
  const exam = subj ? S.events.filter(e => e.subjectId === subj.id && ['Klassenarbeit', 'Test'].includes(e.type) && e.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date))[0] || null : null;
  return { g, s, started: !!s, done: p.done, boss: p.boss, played, exam, subj, days: exam ? diffDays(today, exam.date) : null };
}

/* Welches Spiel sollte heute trainiert werden? Das Fach mit der nächsten Arbeit in den nächsten Tagen. */
function trainingDue() {
  const due = LERNSPIELE.map(lspInfo).filter(i => i.exam && i.days <= TRAIN_DAYS_BEFORE).sort((a, b) => a.days - b.days);
  return due.find(i => !i.played) || null;
}

/* Einmal am Tag XP, wenn im Spielesaal geübt wurde. */
function checkLernspiele() {
  const played = LERNSPIELE.map(lspInfo).filter(i => i.played);
  if (!played.length) return;
  const gained = award(XP_LERNSPIEL, played.map(i => i.g.subject).join(' und ') + ' geübt', 'lsp:' + todayISO());
  if (gained) { markActive(); afterAction(gained, played[0].g.subject + ' geübt'); }
}

/* Latein fehlt in der Standard-Fächerliste; die Klausur am 15.12. ist bekannt. */
function seedLernspiele() {
  let changed = false;
  if (!S.subjects.some(x => x.name.toLowerCase() === 'latein')) {
    S.subjects.push({ id: uid(), name: 'Latein', color: '#e8b04b', items: ['Lateinbuch', 'Lateinheft'] });
    changed = true;
  }
  S.seeded ||= {};
  if (!S.seeded.latein20261215 && todayISO() <= '2026-12-15') {
    const lat = S.subjects.find(x => x.name.toLowerCase() === 'latein');
    if (!S.events.some(e => e.subjectId === lat.id && e.date === '2026-12-15')) {
      S.events.push({ id: uid(), type: 'Klassenarbeit', subjectId: lat.id, date: '2026-12-15', topic: 'Lektion 1–3 und Lesetext I' });
    }
    S.seeded.latein20261215 = true;
    changed = true;
  }
  if (changed) save();
}

function examPillText(i) {
  if (!i.exam) return '';
  const n = i.days;
  return n === 0 ? `${i.exam.type} heute` : n === 1 ? `${i.exam.type} morgen` : `${i.exam.type} in ${n} Tagen`;
}
function examPill(i) {
  if (!i.exam) return '';
  return `<span class="countdown ${i.days <= 1 ? 'now' : i.days <= 7 ? 'soon' : ''}">${esc(examPillText(i))}</span>`;
}

function lspTile(i, featured) {
  const g = i.g;
  const pct = Math.round(100 * i.done / g.total);
  const status = !i.started ? 'Noch nicht angefangen'
    : i.boss ? 'Bossfight geschafft'
    : i.done >= g.total ? 'Bossfight wartet'
    : `${i.done} von ${g.total} ${g.unit}`;
  return `<section class="card lsp ${featured ? 'featured' : ''}" style="--c:${g.color}">
    <div class="lsp-top">
      <span class="lsp-ico">${LSP_ICON[g.id]}</span>
      <div class="lsp-name">
        <span class="eyebrow">${esc(g.subject)}</span>
        <h2>${esc(g.name)}</h2>
        <p class="muted small">${esc(g.topic)}</p>
      </div>
    </div>
    <div class="lsp-prog">
      <div class="row tight"><b>${esc(status)}</b>${i.played ? `<span class="pill p-good">${ICON.check} heute geübt</span>` : ''}</div>
      <div class="bar"><span style="width:${pct}%"></span></div>
    </div>
    <div class="row tight lsp-foot">
      ${i.exam ? examPill(i) + `<span class="muted small">${esc(fmtDate(i.exam.date))}${i.exam.topic ? ' · ' + esc(i.exam.topic) : ''}</span>` : `<span class="muted small">Kein Test eingetragen</span>`}
    </div>
    ${featured && !i.played ? `<p class="small">Heute: ${esc(g.train)} · ${esc(g.focus)}</p>` : ''}
    <div class="row"><button class="btn ${featured ? 'primary' : ''}" data-action="lsp-open" data-id="${g.id}">${i.started ? 'Weiterspielen' : 'Starten'}</button></div>
  </section>`;
}

function viewSpiele() {
  const infos = LERNSPIELE.map(lspInfo);
  const withExam = infos.filter(i => i.exam).sort((a, b) => a.days - b.days);
  const rest = infos.filter(i => !i.exam);
  const ordered = [...withExam, ...rest];
  const featured = withExam[0] && withExam[0].days <= 14 ? withExam[0] : null;
  const playedToday = infos.filter(i => i.played).length;
  return `
  <div class="stack">
    <div class="hello"><div><span class="eyebrow">Lernspiele · ${playedToday ? 'heute geübt +' + XP_LERNSPIEL + ' XP' : 'einmal am Tag +' + XP_LERNSPIEL + ' XP'}</span><h1>Spielesaal</h1></div></div>
    <div class="saal">${ordered.map(i => lspTile(i, i === featured)).join('')}</div>
    <p class="muted small">Dein Spielstand bleibt in jedem Spiel gespeichert. Mit „Spielesaal“ oben links kommst du jederzeit zurück. Das Tagesrätsel und die Spielecke findest du unter Ich → Rätsel.</p>
  </div>`;
}

/* Spiel im Vollbild öffnen, mit Rückweg in den Spielesaal. */
function openLernspiel(id) {
  const g = LERNSPIELE.find(x => x.id === id);
  if (!g) return;
  lspSnapshot();
  const p = document.getElementById('player');
  document.getElementById('player-title').textContent = g.name;
  document.getElementById('player-frame').src = 'spiele/' + g.id + '/';
  p.hidden = false;
  document.body.classList.add('playing');
}
function closeLernspiel() {
  const p = document.getElementById('player');
  if (p.hidden) return;
  p.hidden = true;
  document.getElementById('player-frame').src = 'about:blank';
  document.body.classList.remove('playing');
  render();
  checkLernspiele();
}
