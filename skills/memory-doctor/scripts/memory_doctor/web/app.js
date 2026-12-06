/* Memory Doctor page. No dependencies, no network beyond the local Memory Doctor process. */
(() => {
'use strict';

const ICON = {
  home: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  browse: '<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>',
  projects: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>',
  triage: '<rect x="3" y="6" width="13" height="15" rx="2"/><path d="M8 6V5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2h-3"/>',
  graph: '<circle cx="6" cy="6" r="3"/><circle cx="18" cy="9" r="3"/><circle cx="9" cy="18" r="3"/><path d="m8.7 7.2 6.5 1.3"/><path d="m7 8.8 1.4 6.4"/><path d="m11.6 16.5 4.6-5.2"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  stranded: '<path d="M9 10h.01"/><path d="M15 10h.01"/><path d="M12 2a8 8 0 0 0-8 8v12l3-3 2.5 2.5L12 19l2.5 2.5L17 19l3 3V10a8 8 0 0 0-8-8z"/>',
  stale: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  dup: '<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>',
  unindexed: '<path d="M11 12H3"/><path d="M16 6H3"/><path d="M16 18H3"/><path d="m19 10-4 4"/><path d="m15 10 4 4"/>',
  overflow: '<path d="M11 12H3"/><path d="M16 6H3"/><path d="M16 18H3"/><path d="M18 9v4"/><path d="M18 17h.01"/>',
  broken: '<path d="m18.84 12.25 1.72-1.71h-.02a5.004 5.004 0 0 0-.12-7.07 5.006 5.006 0 0 0-6.95 0l-1.72 1.71"/><path d="m5.17 11.75-1.71 1.71a5.004 5.004 0 0 0 .12 7.07 5.006 5.006 0 0 0 6.95 0l1.71-1.71"/><path d="M8 2v3"/><path d="M2 8h3"/><path d="M16 22v-3"/><path d="M22 16h-3"/>',
  ghost: '<path d="M12 5v14"/><path d="M5 12h14"/>',
  copy: '<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
  back: '<path d="M19 12H5"/><path d="m12 19-7-7 7-7"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  trash: '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  move: '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/><path d="M12 10v6"/><path d="m9 13 3-3 3 3"/>',
  skip: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
  undo: '<path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/>',
  plus: '<path d="M12 5v14"/><path d="M5 12h14"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
  moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  file: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
};
const ic = k => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICON[k] || ''}</svg>`;
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = id => document.getElementById(id);
const plural = (n, one, many) => `${n} ${n === 1 ? one : (many || one + 's')}`;
const narrow = () => matchMedia('(max-width: 820px)').matches;

const TYPE = {
  feedback: ['Feedback', 'How you want Claude to work'],
  project: ['Project', 'Decisions and context for ongoing work'],
  reference: ['Reference', 'Links and outside sources'],
  user: ['User', 'Who you are'],
  other: ['Other', 'No type set'],
};
const FLAG = {
  stranded: { label: 'Stranded', many: 'Stranded memories',
    why: m => projById.get(m.project).kind === 'orphan'
      ? "Its project folder no longer exists, so no new session will load it."
      : "Saved in a throwaway session with no project folder. A new session won't load it.",
    fix: 'Move what still matters into a real project and trash the rest.' },
  dup: { label: 'Duplicate', many: 'Duplicates',
    why: () => 'The same memory is saved in more than one place.',
    fix: 'Keep one copy where it loads and trash the others.' },
  unindexed: { label: 'Not in index', many: 'Missing from the index',
    why: () => "MEMORY.md doesn't list this file. Claude uses that index to know what's stored, so it may never read this.",
    fix: 'Add it to the index, or trash it.' },
  overflow: { label: 'Past the limit', many: 'Past the load limit',
    why: () => 'Its MEMORY.md line sits beyond the first 200 lines or 25KB, the part Claude loads at the start of a session.',
    fix: 'Trash or merge older memories so the index fits.' },
  stale: { label: 'Stale', many: 'Stale memories',
    why: () => `Unchanged for ${D.staleDays}+ days. It may still be right; it's worth a look.`,
    fix: 'Keep it if it is still true, trash it if not.' },
};
const FLAG_ORDER = ['stranded', 'dup', 'unindexed', 'overflow', 'stale'];

let D = null, byId = new Map(), projById = new Map(), RO = false;
let token = '';
const pending = []; // read-only mode: decisions collected instead of applied

/* ---------- theme ---------- */
const root = document.documentElement;
const darkMQ = matchMedia('(prefers-color-scheme: dark)');
const theme = () => { const t = root.getAttribute('data-theme'); return t === 'dark' || t === 'light' ? t : (darkMQ.matches ? 'dark' : 'light'); };
function paintTheme() {
  const dark = theme() === 'dark', b = $('theme');
  b.innerHTML = ic(dark ? 'sun' : 'moon');
  b.title = dark ? 'Switch to light mode' : 'Switch to dark mode';
  b.setAttribute('aria-label', b.title);
  if (G.sim) { G.colors = null; G.dirty = true; }
}
try { const s = localStorage.getItem('memory-doctor-theme'); if (s === 'dark' || s === 'light') root.setAttribute('data-theme', s); } catch (e) {}
darkMQ.addEventListener && darkMQ.addEventListener('change', paintTheme);

/* ---------- time ---------- */
const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
function ago(ts) {
  const d = (Date.now() / 1000 - ts) / 86400;
  if (d < 1) return 'today';
  if (d < 30) return rtf.format(-Math.round(d), 'day');
  if (d < 365) return rtf.format(-Math.round(d / 30), 'month');
  return rtf.format(-Math.round(d / 365), 'year');
}
const day = ts => new Date(ts * 1000).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });

/* ---------- toast ---------- */
function toast(msg, action) {
  const t = $('toast');
  t.innerHTML = `<span>${esc(msg)}</span>${action ? `<button type="button">${esc(action.label)}</button>` : ''}`;
  if (action) t.querySelector('button').onclick = () => { t.classList.remove('on'); action.run(); };
  t.classList.add('on');
  clearTimeout(toast.h);
  toast.h = setTimeout(() => t.classList.remove('on'), action ? 6000 : 2200);
}
async function copyText(text, label) {
  try {
    await Promise.race([navigator.clipboard.writeText(text), new Promise((_, no) => setTimeout(() => no(new Error('slow')), 800))]);
    toast(label || 'Copied');
  }
  catch (e) { // some browsers refuse the clipboard API on a file:// page
    const ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;left:-999px;top:0';
    (document.querySelector('dialog[open]') || document.body).appendChild(ta); ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e2) {}
    ta.remove();
    toast(ok ? (label || 'Copied') : 'The browser blocked copying. Select the text and copy it by hand.');
  }
}

/* ---------- data ---------- */
function setData(d) {
  D = d; RO = !!d.readOnly || !!window.MEMDOCTOR_READONLY;
  byId = new Map(d.memories.map(m => [m.id, m]));
  projById = new Map(d.projects.map(p => [p.id, p]));
  G.stamp = null;
  const l = $('local');
  l.textContent = RO ? 'Local file' : 'Local only';
  l.classList.toggle('ro', RO);
  l.title = RO ? 'This page is one file on your machine. Your decisions are collected as a request you copy into Claude Code.' : 'This page talks only to the Memory Doctor process on your machine.';
}
const pname = p => p.label;
const flagged = f => D.memories.filter(m => m.flags.includes(f));
const brokenCount = () => D.projects.reduce((a, p) => a + p.broken.length, 0);
const realProjects = () => D.projects.filter(p => p.kind === 'project' || p.kind === 'home').sort((a, b) => b.count - a.count);

async function api(path, body) {
  const res = await fetch(path, {
    method: body ? 'POST' : 'GET',
    headers: Object.assign({ 'X-Shelf-Token': token }, body ? { 'Content-Type': 'application/json' } : {}),
    body: body ? JSON.stringify(body) : undefined,
  });
  const out = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(out.error || `Request failed (${res.status})`);
  return out;
}

const VERB = {
  trash: e => `Trashed ${e.label}`,
  keep: e => `Kept ${e.label}`,
  rescue: e => `Moved ${e.label} to ${projById.get(e.to) ? pname(projById.get(e.to)) : 'project'}`,
  index_add: e => `Added ${e.label} to the index`,
  index_prune: e => `Removed ${e.label} from the index`,
};

/* Apply a change. Returns true when it went through. */
async function act(request, opts) {
  opts = opts || {};
  if (RO) return actLocally(request);
  try {
    const out = await api('/api/act', request);
    setData(out.data);
    if (request.action === 'undo') {
      T.done.delete(out.entry.memory);
      toast('Undone');
    } else if (!opts.quiet) {
      toast(VERB[out.entry.kind](out.entry), { label: 'Undo', run: () => act({ action: 'undo', journal: out.entry.id }).then(render) });
    }
    return true;
  } catch (err) {
    toast(err.message);
    return false;
  }
}
function actLocally(r) {
  const m = byId.get(r.id);
  if (r.action === 'index_prune') { const p = projById.get(r.project); pending.push({ action: 'prune', path: p.indexPath, files: p.broken.slice(), req: r }); p.broken = []; }
  else if (!m) return false;
  else {
    pending.push({ req: r, action: r.action, path: m.path, to: r.project && projById.get(r.project) ? projById.get(r.project).indexPath.replace(/MEMORY\.md$/, '') : undefined });
    if (r.action === 'trash' || r.action === 'rescue') { D.memories = D.memories.filter(x => x !== m); byId.delete(m.id); }
    if (r.action === 'keep') { m.flags = m.flags.filter(f => f !== 'stale'); m.kept = true; }
    if (r.action === 'index_add') m.flags = m.flags.filter(f => f !== 'unindexed');
  }
  savePending();
  if (!replaying) toast(`Noted (${plural(pending.length, 'decision')}). Copy the request on Home when you are done.`, { label: 'Home', run: () => go('home') });
  return true;
}
let replaying = false;
const pendingKey = () => 'memory-doctor-pending-' + D.generated;
function savePending() { try { sessionStorage.setItem(pendingKey(), JSON.stringify(pending.map(d => d.req))); } catch (e) {} }
function restorePending() { // the page is a file: a reload must not lose what was decided
  let saved = [];
  try { saved = JSON.parse(sessionStorage.getItem(pendingKey())) || []; } catch (e) {}
  replaying = true;
  for (const r of saved) actLocally(r);
  replaying = false;
}
function dropPending(all) {
  const keep = all ? [] : pending.slice(0, -1).map(d => d.req);
  try { sessionStorage.setItem(pendingKey(), JSON.stringify(keep)); } catch (e) {}
  location.reload();
}
function pendingText() {
  const say = { trash: 'Trash', keep: 'Keep as is', rescue: 'Move', index_add: 'Add to MEMORY.md', prune: 'Remove broken lines from' };
  const list = pending.map(d => `- ${say[d.action]}: ${d.path}${d.to ? ' -> ' + d.to : ''}${d.files ? ' (' + d.files.join(', ') + ')' : ''}`).join('\n');
  if (!D.runPath) return "Apply these decisions to my Claude Code memory. Move trashed files to ~/.claude/memory-doctor/trash instead of deleting them, and keep each MEMORY.md in step.\n\n" + list;
  const q = x => "'" + String(x).replace(/'/g, "'\\''") + "'";
  return `Apply the decisions I made in Memory Doctor to my Claude Code memory. Run this exactly; do not move or delete the files by hand:

python3 ${q(D.runPath)} apply${D.rootArg ? ' --root ' + q(D.rootArg) : ''} <<'MEMDOCTOR'
${JSON.stringify(pending.map(d => d.req))}
MEMDOCTOR

It moves trashed files to a trash folder (nothing is deleted), keeps each MEMORY.md in step and records every change so it can be undone. Then tell me what it printed.

What I decided:
${list}`;
}

/* ---------- markdown (escape first, then a small safe subset) ---------- */
function inline(s, projectId) {
  s = esc(s);
  const codes = [];
  s = s.replace(/`([^`\n]+)`/g, (_, c) => { codes.push(c); return `\u0000${codes.length - 1}\u0000`; });
  s = s.replace(/\[\[([^\]\n|#]+)(?:[|#][^\]\n]*)?\]\]/g, (_, n) => {
    const t = resolveLink(n, projectId);
    return t ? `<button type="button" class="wl" data-open="${esc(t.id)}">${n}</button>`
             : `<span class="wl ghost" title="No memory with this name yet">${n}</span>`;
  });
  s = s.replace(/\[([^\]\n]+)\]\(([^)\s]+)\)/g, (all, text, url) => {
    if (/^https?:\/\//i.test(url)) return `<a href="${url}" target="_blank" rel="noopener noreferrer">${text}</a>`;
    if (/^[^/:]+\.md$/.test(url) && projectId) {
      const t = byId.get(projectId + '/' + url.replace(/&amp;/g, '&'));
      return t ? `<button type="button" class="wl" data-open="${esc(t.id)}">${text}</button>`
               : `<span class="wl ghost" title="This file doesn't exist">${text}</span>`;
    }
    return text;
  });
  s = s.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>').replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s).,;:!?]|$)/g, '$1<em>$2</em>');
  s = s.replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g, '$1<a href="$2" target="_blank" rel="noopener noreferrer">$2</a>');
  return s.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${codes[+i]}</code>`);
}
function resolveLink(name, projectId) {
  const n = name.trim().toLowerCase().replace(/[\s_]+/g, '-');
  const norm = x => x.toLowerCase().replace(/[\s_]+/g, '-');
  let any = null;
  for (const m of D.memories) {
    if (norm(m.name) === n || norm(m.file.slice(0, -3)) === n) { if (m.project === projectId) return m; any = any || m; }
  }
  return any;
}
function md(text, projectId) {
  const lines = String(text || '').replace(/\r/g, '').split('\n');
  const out = [];
  let i = 0, para = [];
  const flush = () => { if (para.length) { out.push(`<p dir="auto">${inline(para.join(' '), projectId)}</p>`); para = []; } };
  while (i < lines.length) {
    const ln = lines[i];
    if (/^\s*```/.test(ln)) {
      flush(); const buf = []; i++;
      while (i < lines.length && !/^\s*```/.test(lines[i])) buf.push(lines[i++]);
      i++; out.push(`<pre><code>${esc(buf.join('\n'))}</code></pre>`); continue;
    }
    if (/^\s*$/.test(ln)) { flush(); i++; continue; }
    const hd = ln.match(/^(#{1,6})\s+(.*)$/);
    if (hd) { flush(); out.push(`<h3 dir="auto">${inline(hd[2], projectId)}</h3>`); i++; continue; }
    if (/^\s*>/.test(ln)) {
      flush(); const buf = [];
      while (i < lines.length && /^\s*>/.test(lines[i])) buf.push(lines[i++].replace(/^\s*>\s?/, ''));
      out.push(`<blockquote dir="auto">${inline(buf.join(' '), projectId)}</blockquote>`); continue;
    }
    const li = ln.match(/^\s*([-*+]|\d+[.)])\s+(.*)$/);
    if (li) {
      flush(); const ordered = /\d/.test(li[1]); const items = [];
      while (i < lines.length) {
        const mm = lines[i].match(/^\s*([-*+]|\d+[.)])\s+(.*)$/);
        if (mm) { items.push(mm[2]); i++; }
        else if (/^\s{2,}\S/.test(lines[i]) && items.length) { items[items.length - 1] += ' ' + lines[i].trim(); i++; }
        else break;
      }
      out.push(`<${ordered ? 'ol' : 'ul'}>${items.map(x => `<li dir="auto">${inline(x, projectId)}</li>`).join('')}</${ordered ? 'ol' : 'ul'}>`);
      continue;
    }
    if (/^\s*(-{3,}|\*{3,})\s*$/.test(ln)) { flush(); i++; continue; }
    para.push(ln.trim()); i++;
  }
  flush();
  return out.join('');
}

/* ---------- routing ---------- */
const VIEWS = [['home', 'Home'], ['projects', 'Projects'], ['browse', 'Browse'], ['triage', 'Triage'], ['graph', 'Graph']];
let route = 'home';
function readRoute() {
  const h = location.hash.replace(/^#/, '');
  route = VIEWS.some(v => v[0] === h) ? h : 'home';
}
function go(view) { if (location.hash !== '#' + view) location.hash = view; else render(); }
function renderTabs() {
  const todo = triageQueue('all').length;
  $('tabs').innerHTML = VIEWS.map(([k, label], i) =>
    `<a class="tab" role="tab" href="#${k}" ${route === k ? 'aria-current="page"' : ''}>${ic(k)}<span>${label}</span>${k === 'triage' && todo ? `<span class="n">${todo}</span>` : `<kbd class="k">${i + 1}</kbd>`}</a>`).join('');
}
function render() {
  if (!D) return;
  renderTabs();
  if (route !== 'graph') stopGraph();
  ({ home: renderHome, projects: renderProjects, browse: renderBrowse, triage: renderTriage, graph: renderGraph })[route]();
}

/* ---------- HOME ---------- */
function renderHome() {
  const h = D.health, g = h.grade.toLowerCase();
  const head = h.todo === 0 ? 'Everything Claude remembers is in order.'
    : { A: 'In great shape.', B: 'In good shape, with some loose ends.', C: 'Getting cluttered.', D: 'Needs a tidy.', F: 'Most of it is out of reach.' }[h.grade];
  const pt = (deg, r) => { const a = deg * Math.PI / 180; return (60 + Math.cos(a) * r).toFixed(2) + ' ' + (60 + Math.sin(a) * r).toFixed(2); };
  const arcD = `M${pt(135, 50)} A50 50 0 1 1 ${pt(45, 50)}`;
  const ticks = Array.from({ length: 51 }, (_, i) => `<line class="tick${i * 2 <= h.score ? ' on' : ''}" x1="${pt(135 + i * 5.4, 55).split(' ')[0]}" y1="${pt(135 + i * 5.4, 55).split(' ')[1]}" x2="${pt(135 + i * 5.4, i % 5 ? 58.5 : 62).split(' ')[0]}" y2="${pt(135 + i * 5.4, i % 5 ? 58.5 : 62).split(' ')[1]}"/>`).join('');
  const stranded = flagged('stranded').length, dup = flagged('dup').length;
  const unidx = flagged('unindexed').length + flagged('overflow').length, stale = flagged('stale').length, broken = brokenCount();
  const ghosts = D.graph.ghosts.length, links = D.graph.edges.filter(e => e.kind === 'link').length;
  const row = (flag, n, title, desc, btn) => `<div class="row ${n ? '' : 'clean'}">
      <span class="ic flag ${flag}">${ic(flag)}</span>
      <div><strong>${n ? n + ' ' : 'No '}${esc(title)}</strong><span class="d">${esc(desc)}</span></div>
      ${n ? btn : `<span class="flag ok">${ic('check')}Clean</span>`}</div>`;
  const tri = f => `<button class="btn sm" data-triage="${f}">Triage</button>`;
  const recent = D.journal.slice().reverse();

  $('view').innerHTML = `<div class="page">
    <section class="hero">
      <div class="gauge sheet"><div class="dial ${g}" role="img" aria-label="Memory Health ${h.score} out of 100, grade ${h.grade}">
        <svg viewBox="-6 -6 132 132">${ticks}<path class="rim" d="${arcD}"/><path class="arc" id="arc" d="${arcD}" pathLength="100" stroke-dasharray="0 100" style="transition:stroke-dasharray 1.1s var(--ease)"/></svg>
        <div class="num"><b>${h.score}</b><span>Memory Health</span></div>
        <div class="grade">Grade ${h.grade}</div>
      </div>${fixBlock()}</div>
      <div class="verdict">
        <div style="display:grid;gap:6px"><h1 class="h1">${esc(head)}</h1>
          <p class="sub">${plural(h.memories, 'memory', 'memories')} across ${plural(D.projects.length, 'project')}${h.todo ? `, ${h.todo} worth a look` : ''}. The score is the share of memory a new session can actually use.</p></div>
        <div class="parts">${h.parts.map(p => `<div class="part" title="${esc(p.hint)}">
            <span class="lb">${esc(p.label)}</span>
            <span class="meter"><i class="${p.score < 60 ? 'bad' : p.score < 80 ? 'warn' : ''}" style="width:${p.score}%"></i></span>
            <span class="sc">${p.score}</span>
            <span class="hint">${p.good} of ${p.total} · ${esc(p.hint)}</span></div>`).join('')}</div>
        <div class="cta">${h.todo ? `<button class="btn primary lg" data-triage="all">${ic('triage')}Start triage</button><span class="note">${plural(triageQueue('all').length, 'card')}, about ${Math.max(1, Math.round(triageQueue('all').length * 0.15))} min</span>` : `<a class="btn lg" href="#browse">${ic('browse')}Browse memories</a>`}</div>
      </div>
    </section>

    <div class="two">
      <section class="sect"><h2 class="h2">What needs attention</h2>
        <div class="rows">
          ${row('stranded', stranded, stranded === 1 ? 'stranded memory' : 'stranded memories', 'Saved where no new session will load them.', tri('stranded'))}
          ${row('dup', dup, dup === 1 ? 'duplicate' : 'duplicates', 'The same memory kept in more than one place.', tri('dup'))}
          ${row('unindexed', unidx, unidx === 1 ? 'memory missing from the index' : 'memories missing from the index', 'MEMORY.md does not point to them, or the line is past the load limit.', tri('unindexed'))}
          ${row('broken', broken, broken === 1 ? 'broken index line' : 'broken index lines', 'MEMORY.md lines that point to files that are gone.', `<button class="btn sm" data-act="prune-all">Remove ${broken === 1 ? 'it' : 'them'}</button>`)}
          ${row('stale', stale, stale === 1 ? 'stale memory' : 'stale memories', `Unchanged for ${D.staleDays}+ days. Keep the ones that are still true.`, tri('stale'))}
        </div>
        <p class="sub" >${links ? `${plural(links, 'link')} between memories` : 'No links between memories yet'}${ghosts ? `, and ${ghosts} ${ghosts === 1 ? 'points' : 'point'} to a memory that isn't written yet. That's normal and doesn't lower the score.` : '.'} <a href="#graph">See the graph</a></p>
      </section>

      <section class="sect"><h2 class="h2">Projects <a href="#projects">See all as cards</a></h2>
        <div><table class="ptable"><thead><tr><th>Project</th><th class="num">Memories</th><th>Index used</th><th></th></tr></thead><tbody>
          ${D.projects.slice().sort((a, b) => b.count - a.count).map(p => {
            const pct = Math.min(100, p.indexLines / D.indexLimit * 100);
            const issues = D.memories.filter(m => m.project === p.id && m.flags.length && !m.kept).length + p.broken.length;
            const strandedP = p.kind === 'temp' || p.kind === 'orphan';
            return `<tr class="pr" data-proj="${esc(p.id)}" title="${esc(p.path || p.label)}"><td class="nm">${esc(pname(p))}</td><td class="num">${p.count}</td>
              <td>${strandedP ? `<span class="flag stranded">${p.kind === 'orphan' ? 'Folder gone' : 'Throwaway'}</span>` : `<span class="meter"><i class="${pct > 80 ? 'warn' : ''}" style="width:${Math.max(3, pct)}%"></i></span>${p.indexLines}/${D.indexLimit}`}</td>
              <td class="num">${issues ? `<span class="flag stale" data-tip="${plural(issues, 'thing')} to look at in this project.">${issues}</span>` : ''}</td></tr>`; }).join('')}
        </tbody></table></div>
        ${recent.length ? `<h2 class="h2" style="margin-top:14px">${RO ? 'Recent changes' : `Changes you can undo (${recent.filter(e => !e.undone).length})`}</h2>${RO ? '<p class="sub">To take the latest one back, ask Claude to undo the last Memory Doctor change.</p>' : ''}<div class="rows journal">${recent.map(e => `<div class="row"><span class="${e.undone ? 'undone' : ''}">${esc((VERB[e.kind] || (() => e.kind))(e))} <span style="color:var(--muted)">· ${ago(e.at)}</span></span>${e.undone || RO ? '' : `<button class="btn sm" data-undo="${esc(e.id)}">${ic('undo')}Undo</button>`}</div>`).join('')}</div>` : ''}
        ${pending.length ? pendingBlock() : ''}
      </section>
    </div>
  </div>`;
  requestAnimationFrame(() => requestAnimationFrame(() => { const a = $('arc'); if (a) a.setAttribute('stroke-dasharray', `${h.score} 100`); }));
}
const PF_KEY = 'memory-doctor.fixprompt';
const PF = { on: null }; // what the fix prompt covers; null until first use
const PF_OPTS = [
  ['stranded', 'Rescue stranded', 'Move memories out of throwaway sessions and missing folders into a project that loads.'],
  ['dup', 'Merge duplicates', 'Keep one copy of each repeated memory.'],
  ['index', 'Fix the index', 'Add missing MEMORY.md lines, remove broken ones, and fit the index inside the load limit.'],
  ['stale', 'Review stale', 'Check memories that have not changed in a long time.'],
  ['condense', 'Condense', 'Merge small memories on the same topic and cut long ones down to the fact.'],
  ['sharpen', 'Sharpen descriptions', 'Rewrite vague descriptions and index lines so Claude can tell when a memory applies.'],
  ['ask', 'Ask before each change', 'On: Claude proposes and waits for your OK. Off: it applies the safe changes and reports.'],
];
function pfCount(k) {
  const live = f => D.memories.filter(m => m.flags.includes(f) && !m.kept).length;
  if (k === 'index') return live('unindexed') + live('overflow') + brokenCount();
  return FLAG[k] ? live(k) : null;
}
function pfState() {
  if (PF.on) return PF.on;
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(PF_KEY)); } catch (e) {}
  PF.on = new Set(Array.isArray(saved) ? saved : ['stranded', 'dup', 'index', 'stale', 'ask']);
  return PF.on;
}
function pfActive() { return PF_OPTS.map(o => o[0]).filter(k => pfState().has(k) && pfCount(k) !== 0); }
function healthPrompt() {
  const h = D.health, on = new Set(pfActive()), ask = on.has('ask'), shown = new Set(), out = [];
  const flags = FLAG_ORDER.filter(f => on.has(f === 'unindexed' || f === 'overflow' ? 'index' : f));
  const todo = D.memories.filter(m => m.flags.length && !m.kept);
  const goals = PF_OPTS.filter(o => o[0] !== 'ask' && on.has(o[0])).map(o => o[1].toLowerCase());
  out.push(`My Claude Code memory scores ${h.score}/100 (grade ${h.grade}) on Memory Health, the share of memory a new session can actually use. Help me raise it.`);
  if (goals.length) out.push(`Focus on this and leave the rest alone: ${goals.join(', ')}.`);
  out.push('', 'Score parts:', ...h.parts.map(p => `- ${p.label}: ${p.score}/100 (${p.good} of ${p.total})`));
  out.push('', 'Rules:',
    ask ? '- Read each file before you decide. Suggest keep, trash, merge or move, and wait for my OK before you change anything. Go one group at a time.'
        : '- Read each file before you decide. Apply the changes you are sure of, and ask me only about the ones that are a judgment call.',
    ...(D.runPath ? [
      `- Never delete, move or re-index memory files by hand. Make those changes with: python3 '${D.runPath}' apply${D.rootArg ? " --root '" + D.rootArg + "'" : ''}  (a JSON list on stdin). It moves trashed files to a trash folder, keeps MEMORY.md in step and records each change so \`undo\` can revert it.`,
      '- The JSON items: {"action":"trash","id":ID}, {"action":"keep","id":ID}, {"action":"rescue","id":ID,"project":PROJECT}, {"action":"index_add","id":ID}, {"action":"index_prune","project":PROJECT}. Each ID is given in [brackets] below.',
    ] : [
      `- Never delete. To trash a memory, move it to ${D.root}/memory-doctor/trash/ and remove its line from that project's MEMORY.md.`,
      '- Keep every MEMORY.md in step: one line per memory file, `- [Title](file.md) - one-line hook`, with no line pointing to a missing file.',
    ]));
  if (on.has('dup') || on.has('condense')) out.push('- When two memories say the same thing, keep the copy in the project where it is used, fold anything extra into it, and trash the other.');
  if (on.has('stale')) out.push('- A stale memory may still be true. Check it against the project before you call it outdated.');
  const HOW = {
    stranded: 'Stranded: saved in a session with no project folder, or the folder is gone, so no new session loads them. Move what still matters into the memory folder of a real project and add a MEMORY.md line; trash the rest.',
    dup: 'Duplicates: the same memory in more than one place.',
    unindexed: 'Not in MEMORY.md: the index does not list these files. Add a line, or trash the file.',
    overflow: 'Past the load limit: the MEMORY.md line sits after the first 200 lines or 25KB, which is all Claude loads. Trash or merge older memories until the index fits.',
    stale: `Stale: unchanged for ${D.staleDays}+ days. Keep the ones that are still true and fix or trash the rest.`,
  };
  for (const f of flags) {
    const lines = [];
    for (const m of todo.filter(m => m.flags.includes(f))) {
      if (shown.has(m.id)) continue; // already named under an earlier group, or as a copy
      shown.add(m.id);
      const also = m.flags.filter(x => x !== f).map(x => FLAG[x].label.toLowerCase());
      const twins = f === 'dup' ? (m.dups || []).map(d => byId.get(d.id)).filter(Boolean) : [];
      twins.forEach(t => shown.add(t.id));
      lines.push(`- ${m.path}${D.runPath ? ' [' + m.id + ']' : ''}${also.length ? ' (also ' + also.join(', ') + ')' : ''}`, ...twins.map(t => `  same as ${t.path}${D.runPath ? ' [' + t.id + ']' : ''}`));
    }
    if (lines.length) out.push('', `${HOW[f]} (${lines.filter(l => l[0] === '-').length})`, ...lines);
  }
  const broken = on.has('index') ? D.projects.filter(p => p.broken.length) : [];
  if (broken.length) {
    out.push('', 'Broken index lines: MEMORY.md points to files that are gone. Remove these lines.');
    for (const p of broken) out.push(`- ${p.indexPath}${D.runPath ? ' [project ' + p.id + ']' : ''}: ${p.broken.join(', ')}`);
  }
  const real = D.projects.filter(p => p.kind === 'project' || p.kind === 'home');
  const dirs = real.map(p => `- ${pname(p)}: ${p.indexPath.replace(/MEMORY\.md$/, '')}${D.runPath ? ' [project ' + p.id + ']' : ''}`);
  const wide = on.has('condense') || on.has('sharpen');
  if (on.has('condense')) out.push('', 'Condense: in each project below, merge small memories that cover the same topic into one file, and cut long memories down to the fact, the why and how to apply it. Fewer, clearer memories are the goal; do not drop a fact that is still true.');
  if (on.has('sharpen')) out.push('', "Sharpen descriptions: in each project below, rewrite any frontmatter `description` and MEMORY.md hook that does not say when the memory applies. One specific line each, so a session can tell from the index alone whether to open the file.");
  if (real.length && (wide || on.has('stranded'))) out.push('', wide ? 'Projects whose memory loads:' : 'Projects whose memory does load (move targets):', ...dirs);
  out.push('', 'When you finish, list what you changed and what you left for me to decide.');
  return { text: out.join('\n'), files: shown.size, goals: goals.length };
}
function fixNote() {
  const r = healthPrompt();
  return r.goals ? `${plural(r.files, 'memory', 'memories')} listed` : 'Pick at least one focus';
}
function fixBlock() {
  return `<button class="btn fixopen" data-act="open-fix" title="Build a request for Claude Code that fixes what lowers the score">Optimize memory</button>`;
}
function openFix() {
  let dlg = $('fixdlg');
  if (!dlg) {
    dlg = document.createElement('dialog');
    dlg.id = 'fixdlg'; dlg.className = 'dlg';
    dlg.setAttribute('aria-labelledby', 'fixtitle');
    dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); }); // click on the backdrop
    document.body.appendChild(dlg);
  }
  const on = pfState(), r = healthPrompt();
  const opt = ([k, l, tip]) => { const c = pfCount(k); return `<button class="opt" role="checkbox" data-pf="${k}" aria-checked="${on.has(k) && c !== 0}"${c === 0 ? ' disabled' : ''}>
      <span class="box">${ic('check')}</span><span class="tx"><strong>${l}</strong><span class="d">${esc(c === 0 ? 'Nothing to do here.' : tip)}</span></span>${c === null ? '' : `<b>${c}</b>`}</button>`; };
  dlg.innerHTML = `<div class="dlg-hd"><div><h2 class="h1" id="fixtitle">Optimize memory</h2>
      <p class="sub">Tick what to improve, then copy a prompt for Claude Code. It carries your score, the rules and the exact files.</p></div>
      <button class="btn sm" data-act="close-fix" aria-label="Close">Close</button></div>
    <div class="opts">${PF_OPTS.filter(o => o[0] !== 'ask').map(opt).join('')}</div>
    <div class="opts sep">${opt(PF_OPTS.find(o => o[0] === 'ask'))}</div>
    <div class="dlg-ft"><span class="fixnote" id="fixnote">${fixNote()}</span>
      <button class="btn primary lg" data-act="copy-health" id="fixbtn"${r.goals ? '' : ' disabled'}>${ic('copy')}Copy prompt</button></div>`;
  if (!dlg.open) dlg.showModal();
}
function togglePf(k) {
  const on = pfState();
  on.has(k) ? on.delete(k) : on.add(k);
  try { localStorage.setItem(PF_KEY, JSON.stringify([...on])); } catch (e) {}
  document.querySelectorAll('[data-pf]').forEach(b => b.setAttribute('aria-checked', on.has(b.dataset.pf) && !b.disabled));
  const r = healthPrompt();
  $('fixnote').textContent = fixNote(); $('fixbtn').disabled = !r.goals;
}
function pendingBlock() {
  return `<div class="card decisions" style="padding:14px;display:grid;gap:10px"><strong>${plural(pending.length, 'decision')} waiting</strong>
    <p class="sub" >Nothing has changed yet. Copy this and paste it into Claude Code to apply it. Every change can be undone.</p>
    <pre>${esc(pendingText())}</pre><div><button class="btn primary" data-act="copy-pending">${ic('copy')}Copy request</button> <button class="btn" data-act="undo-pending">Take back the last one</button> <button class="btn" data-act="clear-pending">Start over</button></div></div>`;
}

/* ---------- PROJECTS ---------- */
const PJ = { sort: 'count' };
const PJ_SORTS = [['count', 'Most memories'], ['score', 'Lowest score'], ['recent', 'Recently updated'], ['name', 'A to Z']];
const PJ_KIND = { project: 'Project', home: 'Home folder', temp: 'Throwaway session', orphan: 'Folder gone' };
function projectCard(p) {
  const mine = D.memories.filter(m => m.project === p.id);
  const h = p.health, g = h.grade.toLowerCase(), stranded = p.kind === 'temp' || p.kind === 'orphan';
  const issues = FLAG_ORDER.map(f => [f, mine.filter(m => m.flags.includes(f) && !m.kept).length]).filter(x => x[1] && !(stranded && x[0] === 'stranded'));
  const files = p.instructions.map(i => [i, D.instructions[i]]);
  const parts = h.parts.map(x => `${x.label} ${x.score}`).join(' · ');
  return `<article class="pcard${stranded ? ' off' : ''}">
    <span class="hd a"></span><span class="hd b"></span><span class="hd c"></span><span class="hd d"></span>
    <span class="seltag">${esc(p.path ? p.path.split('/').pop() || '~' : 'no folder')}/memory</span>
    <span class="selsize">${stranded ? 'never loaded' : `index ${p.indexLines} / ${D.indexLimit} lines`}</span>
    <header class="pc-hd sheet">
      <div class="pc-id"><span class="pc-kind${stranded ? ' alert' : ''}">${PJ_KIND[p.kind]}</span>
        <h2 title="${esc(pname(p))}">${esc(pname(p))}</h2>
        <code>${esc(p.path || 'No folder on disk')}</code></div>
      <div class="pc-score ${g}" role="img" aria-label="Memory Health ${h.score} out of 100, grade ${h.grade}. ${esc(parts)}" title="${esc(parts)}"><b>${h.score}</b><span>Grade ${h.grade}</span></div>
    </header>
    <div class="pc-flags">${stranded ? `<span class="flag stranded">${ic('stranded')}Stranded</span>` : ''}${issues.map(([f, n]) => `<span class="flag ${f}">${ic(f)}${n} ${FLAG[f].label}</span>`).join('')}${p.broken.length ? `<span class="flag broken">${ic('broken')}${p.broken.length} broken</span>` : ''}${!stranded && !issues.length && !p.broken.length ? `<span class="flag ok">${ic('check')}Clean</span>` : ''}</div>
    <footer class="pc-ft"><span class="d">${plural(p.count, 'memory', 'memories')} · ${ago(p.last)}</span>
      <span class="pc-btns">${files.map(([i, f]) => `<button class="btn sm" data-pinstr="${i}" data-pid="${esc(p.id)}" title="${esc(f.path)} · ${plural(f.lines, 'line')}">${ic('file')}${esc(f.name.split('/').pop())}</button>`).join('')}
      <button class="btn sm" data-pbrowse="${esc(p.id)}">Open</button></span></footer>
  </article>`;
}
function renderProjects() {
  const key = { count: p => -p.count, score: p => p.health.score, recent: p => -p.last, name: p => pname(p).toLowerCase() }[PJ.sort];
  const list = D.projects.slice().sort((a, b) => { const x = key(a), y = key(b); return x < y ? -1 : x > y ? 1 : b.count - a.count; });
  const real = D.projects.filter(p => p.kind === 'project' || p.kind === 'home').length, withMd = D.projects.filter(p => p.instructions.length).length;
  $('view').innerHTML = `<div class="page">
    <section class="sect"><h1 class="h1">Projects</h1>
      <p class="sub">${plural(D.projects.length, 'project')} hold memories. ${real} load in new sessions, ${D.projects.length - real} ${D.projects.length - real === 1 ? 'is' : 'are'} stranded, and ${withMd} ${withMd === 1 ? 'has' : 'have'} a CLAUDE.md of ${withMd === 1 ? 'its' : 'their'} own. Each score is that project's own Memory Health.</p>
      <div class="chips" role="group" aria-label="Sort projects">${PJ_SORTS.map(([k, l]) => `<button class="chip" data-psort="${k}" aria-pressed="${PJ.sort === k}">${l}</button>`).join('')}</div>
    </section>
    <div class="pgrid">${list.map(projectCard).join('')}</div>
  </div>`;
}

/* ---------- BROWSE ---------- */
const B = { q: '', flag: 'all', type: 'all', project: '', sort: 'new', sel: null };
function matches(m, q) {
  if (!q) return true;
  const p = projById.get(m.project);
  return (m.name + '\n' + m.description + '\n' + m.body + '\n' + m.file + '\n' + (p.path || '') + '\n' + p.label).toLowerCase().includes(q);
}
function browseItems() {
  const q = B.q.trim().toLowerCase();
  const xs = D.memories.filter(m => (B.flag === 'all' || m.flags.includes(B.flag) || (B.flag === 'unindexed' && m.flags.includes('overflow')))
    && (B.type === 'all' || m.type === B.type) && (!B.project || m.project === B.project) && matches(m, q));
  const s = B.sort;
  return xs.sort((a, b) => s === 'new' ? b.mtime - a.mtime : s === 'old' ? a.mtime - b.mtime : s === 'name' ? a.name.localeCompare(b.name) : b.links - a.links || b.mtime - a.mtime);
}
function hl(text, q) {
  if (!q) return esc(text);
  const i = text.toLowerCase().indexOf(q);
  return i < 0 ? esc(text) : esc(text.slice(0, i)) + '<mark>' + esc(text.slice(i, i + q.length)) + '</mark>' + esc(text.slice(i + q.length));
}
function snippet(m, q) {
  if (!q || m.description.toLowerCase().includes(q) || m.name.toLowerCase().includes(q)) return m.description || m.body.slice(0, 200);
  const i = m.body.toLowerCase().indexOf(q);
  if (i < 0) return m.description;
  const s = Math.max(0, i - 60);
  return (s ? '…' : '') + m.body.slice(s, i + 140).replace(/\s+/g, ' ');
}
function renderBrowse() {
  const scoped = D.memories.filter(m => !B.project || m.project === B.project);
  const n = f => scoped.filter(m => m.flags.includes(f) || (f === 'unindexed' && m.flags.includes('overflow'))).length;
  const chips = [['all', 'All', scoped.length], ['stranded', 'Stranded', n('stranded')], ['dup', 'Duplicates', n('dup')], ['unindexed', 'Not in index', n('unindexed')], ['stale', 'Stale', n('stale')]];
  $('view').innerHTML = `<div class="browse">
    <div class="bar">
      <label class="search">${ic('search')}<input id="q" type="search" placeholder="Search names, descriptions and text" value="${esc(B.q)}" autocomplete="off" spellcheck="false"><kbd>/</kbd></label>
      <select class="sel" id="b-proj" aria-label="Project"><option value="">All projects</option>
        ${D.projects.slice().sort((a, b) => b.count - a.count).map(p => `<option value="${esc(p.id)}"${B.project === p.id ? ' selected' : ''}>${esc(pname(p))} (${p.count})</option>`).join('')}</select>
      <select class="sel" id="b-type" aria-label="Type"><option value="all">All types</option>${Object.keys(TYPE).map(t => `<option value="${t}"${B.type === t ? ' selected' : ''}>${TYPE[t][0]}</option>`).join('')}</select>
      <select class="sel" id="b-sort" aria-label="Sort">${[['new', 'Newest first'], ['old', 'Oldest first'], ['name', 'By name'], ['links', 'Most linked']].map(([v, l]) => `<option value="${v}"${B.sort === v ? ' selected' : ''}>${l}</option>`).join('')}</select>
      <div class="chips">${chips.map(([f, l, c]) => `<button class="chip" data-bflag="${f}" aria-pressed="${B.flag === f}">${l} <b>${c}</b></button>`).join('')}</div>
    </div>
    <div class="cols">
      <section class="card listpane"><div class="listhead" id="listhead"></div><div class="list" id="list" role="listbox" tabindex="0" aria-label="Memories"></div></section>
      <article class="card reader" id="reader"></article>
    </div></div>`;
  renderList(); renderReader();
}
function renderList() {
  const xs = browseItems(), q = B.q.trim().toLowerCase();
  const p = B.project && projById.get(B.project);
  $('listhead').innerHTML = `<div class="count">${xs.length} <span>${xs.length === 1 ? 'memory' : 'memories'}</span></div>
    <div style="display:flex;gap:6px">${p ? `<button class="btn sm" data-open="index:${esc(p.id)}">${ic('file')}MEMORY.md</button>` : ''}
    ${D.instructions.length ? `<button class="btn sm" data-open="instr:0">${ic('file')}CLAUDE.md</button>` : ''}</div>`;
  $('list').innerHTML = xs.length ? xs.map(m => `<div class="item" role="option" data-open="${esc(m.id)}" aria-selected="${B.sel === m.id}">
      <div class="nm">${hl(m.name, q)}</div>
      <div class="ds" dir="auto">${hl(snippet(m, q), q)}</div>
      <div class="meta"><span class="tag ${m.type}">${TYPE[m.type][0]}</span>${B.project ? '' : `<span class="pj">${esc(pname(projById.get(m.project)))}</span><span>·</span>`}<span title="${day(m.mtime)}">${ago(m.mtime)}</span>
        <span class="fl">${m.flags.map(f => `<span class="flag ${f}" aria-label="${FLAG[f].label}">${ic(f)}</span>`).join('')}</span></div></div>`).join('')
    : `<div class="empty"><strong>No memories match</strong><button class="btn sm" data-act="b-reset">${ic('x')}Clear filters</button></div>`;
}
function pathRow(path) { return `<div class="pathrow"><code>${esc(path)}</code><button class="btn sm" data-copy="${esc(path)}">${ic('copy')}Copy</button></div>`; }
function memoryActions(m) {
  const out = [];
  if (m.flags.includes('stale')) out.push(`<button class="btn" data-do="keep" data-id="${esc(m.id)}">${ic('check')}Still true, keep</button>`);
  if (m.flags.includes('unindexed')) out.push(`<button class="btn" data-do="index_add" data-id="${esc(m.id)}">${ic('plus')}Add to index</button>`);
  if (m.flags.includes('stranded')) out.push(`<select class="sel" data-rescue="${esc(m.id)}" aria-label="Move to project"><option value="">Move to project…</option>${realProjects().map(p => `<option value="${esc(p.id)}">${esc(pname(p))}</option>`).join('')}</select>`);
  out.push(`<button class="btn danger" data-do="trash" data-id="${esc(m.id)}">${ic('trash')}Trash</button>`);
  return out.join('');
}
function flagNotes(m) {
  return m.flags.map(f => `<div class="note ${f}">${ic(f)}<div><strong>${FLAG[f].label}.</strong> ${esc(FLAG[f].why(m))} ${esc(FLAG[f].fix)}
    ${f === 'dup' ? `<div class="links">${m.dups.map(d => { const o = byId.get(d.id); return o ? `<button class="linkbtn" data-open="${esc(o.id)}">${esc(o.name)} · ${esc(pname(projById.get(o.project)))} (${d.why})</button>` : ''; }).join('')}</div>` : ''}</div></div>`).join('');
}
function linkLists(m) {
  const out = D.graph.edges.filter(e => e.kind === 'link' && e.s === m.id).map(e => byId.get(e.t)).filter(Boolean);
  const inn = D.graph.edges.filter(e => e.kind === 'link' && e.t === m.id).map(e => byId.get(e.s)).filter(Boolean);
  const li = x => `<button class="linkbtn" data-open="${esc(x.id)}">${esc(x.name)}</button>`;
  if (!out.length && !inn.length) return '';
  return `<div class="facts">${out.length ? `<span><b>Links to</b> ${out.map(li).join(', ')}</span>` : ''}${inn.length ? `<span><b>Linked from</b> ${inn.map(li).join(', ')}</span>` : ''}</div>`;
}
function renderReader() {
  const r = $('reader'); if (!r) return;
  const id = B.sel;
  const back = `<button class="btn sm back" data-act="b-close">${ic('back')}Back to list</button>`;
  r.hidden = !id && narrow();
  if (!id) {
    r.innerHTML = `<div class="empty" style="padding-top:18vh"><strong>Pick a memory to read it</strong><span><kbd>/</kbd> search · <kbd>↑</kbd> <kbd>↓</kbd> move</span></div>`;
    return;
  }
  if (id.startsWith('instr:')) {
    const f = D.instructions[+id.slice(6)];
    r.innerHTML = `<div class="rd">${back}<div class="rd-top"><span class="tag other">${f.scope === 'project' ? 'Project instructions' : 'Instructions · always loaded'}</span></div><h2>${esc(f.path)}</h2>
      <p class="lede">${f.scope === 'project' ? `This file loads at the start of every session in ${esc(pname(projById.get(f.project)))}.` : 'This file loads at the start of every session, in every project.'}</p>
      <div class="facts"><span><b>${f.lines}</b> lines</span><span>Updated <b>${day(f.mtime)}</b></span></div>${pathRow(f.path)}<div class="prose sep">${md(f.body)}</div></div>`;
  } else if (id.startsWith('index:')) {
    const p = projById.get(id.slice(6));
    r.innerHTML = `<div class="rd">${back}<div class="rd-top"><span class="tag other">Index · MEMORY.md</span></div><h2>${esc(pname(p))}</h2>
      <p class="lede">The file Claude loads at the start of every session in this project. Each line points to one memory.</p>
      <div class="facts"><span><b>${p.indexLines}</b> of ${D.indexLimit} lines</span><span><b>${p.count}</b> memory files</span>${p.path ? `<span class="path">${esc(p.path)}</span>` : ''}</div>
      ${p.broken.length ? `<div class="notes"><div class="note broken">${ic('broken')}<div><strong>${plural(p.broken.length, 'broken line')}.</strong> These point to files that are gone: ${p.broken.map(esc).join(', ')}<div style="margin-top:8px"><button class="btn sm" data-do="index_prune" data-project="${esc(p.id)}">Remove ${p.broken.length === 1 ? 'it' : 'them'}</button></div></div></div></div>` : ''}
      ${pathRow(p.indexPath)}<div class="prose sep">${p.index ? md(p.index, p.id) : '<p>This project has no MEMORY.md.</p>'}</div></div>`;
  } else {
    const m = byId.get(id);
    if (!m) { B.sel = null; return renderReader(); }
    const p = projById.get(m.project);
    r.innerHTML = `<div class="rd">${back}
      <div class="rd-top"><span class="tag ${m.type}">${TYPE[m.type][0]}</span><span>${TYPE[m.type][1]}</span></div>
      <h2>${esc(m.name)}</h2>
      ${m.description ? `<p class="lede" dir="auto">${esc(m.description)}</p>` : ''}
      <div class="facts"><span><b>${esc(pname(p))}</b></span><span>Updated <b>${day(m.mtime)}</b> (${ago(m.mtime)})</span>${m.kept ? '<span>You reviewed this and kept it</span>' : ''}</div>
      ${m.flags.length ? `<div class="notes">${flagNotes(m)}</div>` : ''}
      <div class="acts">${memoryActions(m)}</div>
      ${linkLists(m)}${pathRow(m.path)}
      <div class="prose sep">${md(m.body, m.project)}</div></div>`;
  }
  r.scrollTop = 0;
}
function openInBrowse(id) {
  const m = byId.get(id);
  if (m && !browseItems().some(x => x.id === id)) Object.assign(B, { q: '', flag: 'all', type: 'all', project: m.project });
  B.sel = id;
  if (route !== 'browse') return go('browse');
  let el = document.querySelector(`.item[data-open="${CSS.escape(id)}"]`);
  if (el && $('reader')) { // already listed: move the selection without redrawing the list
    document.querySelectorAll('.item[aria-selected="true"]').forEach(n => n.setAttribute('aria-selected', 'false'));
    el.setAttribute('aria-selected', 'true');
    return renderReader();
  }
  renderBrowse();
  el = document.querySelector(`.item[data-open="${CSS.escape(id)}"]`);
  if (el) el.scrollIntoView({ block: 'nearest' });
}

/* ---------- TRIAGE ---------- */
const T = { filter: 'all', done: new Set(), skipped: new Set(), start: null, picker: false, busy: false };
function triageQueue(filter) {
  const rank = m => Math.min.apply(null, m.flags.map(f => FLAG_ORDER.indexOf(f)));
  return D.memories.filter(m => m.flags.length && !m.kept && (filter === 'all' || m.flags.includes(filter) || (filter === 'unindexed' && m.flags.includes('overflow'))))
    .sort((a, b) => rank(a) - rank(b) || b.mtime - a.mtime);
}
function triageCurrent() {
  const q = triageQueue(T.filter).filter(m => !T.done.has(m.id));
  const fresh = q.filter(m => !T.skipped.has(m.id));
  return { queue: q, list: fresh, card: fresh[0] || null };
}
function tcard(m, cls) {
  const p = projById.get(m.project);
  const twin = m.dups.length ? byId.get(m.dups[0].id) : null;
  const top = cls === 'enter';
  return `<article class="tcard ${cls}${top ? ' selbox' : ''}" data-card="${esc(m.id)}">
    ${top ? `<span class="hd a"></span><span class="hd b"></span><span class="hd c"></span><span class="hd d"></span><span class="seltag">${esc(m.file)}</span><span class="selsize">${m.size < 1024 ? m.size + ' B' : (m.size / 1024).toFixed(1) + ' KB'} · ${m.body.split(/\n/).length} lines</span>` : ''}
    <span class="stamp keep">KEEP</span><span class="stamp trash">TRASH</span><span class="stamp move">MOVE</span>
    <div class="inner"><header class="tc-head">
      <div class="tc-meta"><span class="tag ${m.type}">${TYPE[m.type][0]}</span><span>${esc(pname(p))}</span><span>·</span><span>${ago(m.mtime)}</span>${m.flags.map(f => `<span class="flag ${f}">${ic(f)}${FLAG[f].label}</span>`).join('')}</div>
      <h2>${esc(m.name)}</h2>
    </header>
    <div class="tc-why">${m.flags.map(f => `<div>${ic(f)}<span>${esc(FLAG[f].why(m))}${f === 'dup' && twin ? ` Other copy: <button class="linkbtn" data-open="${esc(twin.id)}">${esc(pname(projById.get(twin.project)))}</button> (${m.dups[0].why}, updated ${ago(twin.mtime)}).` : ''}</span></div>`).join('')}</div>
    <div class="tc-body">${m.description ? `<p class="lede" dir="auto">${esc(m.description)}</p>` : ''}<div class="prose">${md(m.body, m.project)}</div></div></div>
  </article>`;
}
function renderTriage() {
  if (T.start === null) T.start = { score: D.health.score, total: triageQueue('all').length };
  const all = triageQueue('all');
  const counts = f => triageQueue(f).filter(m => !T.done.has(m.id)).length;
  const cur = triageCurrent();
  const chips = [['all', 'Everything'], ['stranded', 'Stranded'], ['dup', 'Duplicates'], ['unindexed', 'Not in index'], ['stale', 'Stale']]
    .map(([f, l]) => `<button class="chip" data-tfilter="${f}" aria-pressed="${T.filter === f}">${l} <b>${counts(f)}</b></button>`).join('');
  const handled = T.done.size, total = handled + cur.queue.length;

  if (!cur.card) {
    const delta = D.health.score - T.start.score;
    $('view').innerHTML = `<div class="triage" style="grid-template-rows:auto 1fr"><div class="t-top"><div class="chips">${chips}</div></div>
      <div class="done">
        <span class="flag ok">${ic('check')}${cur.queue.length ? 'End of the stack' : 'Queue clear'}</span>
        <p class="big">${handled ? `You went through ${plural(handled, 'memory', 'memories')}.` : all.length ? 'Nothing left in this pile.' : 'Nothing needs triage.'}</p>
        <p class="delta">Memory Health is <strong>${D.health.score}</strong>${delta > 0 ? ` <b>(+${delta})</b>` : ''}${RO ? '. It updates after Claude applies your decisions.' : '.'}</p>
        <div class="cta" style="justify-content:center">${cur.queue.length ? `<button class="btn primary" data-act="t-skipped">Go through the ${cur.queue.length} skipped</button>` : ''}${T.filter !== 'all' && counts('all') ? `<button class="btn" data-tfilter="all">Triage everything (${counts('all')})</button>` : ''}<a class="btn" href="#home">${ic('home')}Back to Home</a></div>
        ${pending.length ? pendingBlock() : ''}
      </div></div>`;
    return;
  }
  const m = cur.card, canMove = m.flags.includes('stranded'), canIndex = m.flags.includes('unindexed');
  const rest = cur.list.slice(1, 3);
  $('view').innerHTML = `<div class="triage">
    <div class="t-top">
      <div class="chips">${chips}</div>
      <div class="t-prog"><span>${handled + 1} of ${total}</span><span class="meter"><i style="width:${total ? handled / total * 100 : 0}%"></i></span><span>Health ${D.health.score}</span></div>
    </div>
    <div class="deck" id="deck">${rest.reverse().map((x, i) => tcard(x, rest.length - i === 2 ? 'under2' : 'under')).join('')}${tcard(m, 'enter')}</div>
    <div class="t-acts">
      <button class="tbtn trash" data-t="trash">${ic('trash')}Trash<small><kbd>←</kbd> can be undone</small></button>
      <button class="tbtn skip" data-t="skip">${ic('skip')}Skip<small><kbd>↓</kbd> decide later</small></button>
      ${canMove ? `<button class="tbtn move" data-t="move">${ic('move')}Move to project<small><kbd>↑</kbd> rescue it</small></button>` : ''}
      ${canIndex ? `<button class="tbtn move" data-t="index">${ic('plus')}Add to index<small><kbd>↑</kbd> so it loads</small></button>` : ''}
      <button class="tbtn keep" data-t="keep">${ic('check')}Keep<small><kbd>→</kbd> ${canMove ? 'leave it there' : 'still true'}</small></button>
      ${T.picker ? `<div class="pop" id="pop"><h3>Move to which project?</h3>${realProjects().map(p => `<button type="button" data-moveto="${esc(p.id)}">${esc(pname(p))}<span>${p.count}</span></button>`).join('')}</div>` : ''}
    </div></div>`;
  wireDrag();
  if (T.picker) { const b = document.querySelector('#pop button'); if (b) b.focus(); }
}
function topCard() { return document.querySelector('.tcard:not(.under):not(.under2)'); }
async function triageDo(kind, extra) {
  const cur = triageCurrent(), m = cur.card;
  if (!m || T.busy) return;
  if (kind === 'move' && !extra) {
    if (!m.flags.includes('stranded')) return kind = null;
    T.picker = !T.picker; return renderTriage();
  }
  if (kind === 'index' && !m.flags.includes('unindexed')) return;
  T.picker = false; T.busy = true;
  const el = topCard();
  const fly = { trash: 'translate(-130%, 30px) rotate(-14deg)', keep: 'translate(130%, 30px) rotate(14deg)', move: 'translate(0, -120%)', index: 'translate(0, -120%)', skip: 'translate(0, 40px) scale(.94)' }[kind];
  if (el) { el.classList.add('fly'); el.style.transform = fly; el.style.opacity = '0'; }
  let ok = true;
  if (kind === 'skip') T.skipped.add(m.id);
  else {
    const req = kind === 'move' ? { action: 'rescue', id: m.id, project: extra } : kind === 'index' ? { action: 'index_add', id: m.id } : { action: kind, id: m.id };
    ok = await act(req);
    if (ok) T.done.add(m.id);
  }
  setTimeout(() => { T.busy = false; renderTabs(); renderTriage(); }, ok ? 180 : 0);
}
function wireDrag() {
  const card = topCard(); if (!card) return;
  const head = card.querySelector('.tc-head');
  let sx = 0, sy = 0, dx = 0, dy = 0, on = false;
  const stamps = { keep: card.querySelector('.stamp.keep'), trash: card.querySelector('.stamp.trash'), move: card.querySelector('.stamp.move') };
  const canUp = !!document.querySelector('[data-t="move"], [data-t="index"]');
  head.addEventListener('pointerdown', e => {
    if (e.button || T.busy || e.target.closest('button')) return;
    on = true; sx = e.clientX; sy = e.clientY; dx = dy = 0;
    card.classList.remove('enter', 'settle'); head.setPointerCapture(e.pointerId);
  });
  head.addEventListener('pointermove', e => {
    if (!on) return;
    dx = e.clientX - sx; dy = Math.min(0, e.clientY - sy);
    if (!canUp) dy = 0;
    card.style.transform = `translate(${dx}px, ${dy}px) rotate(${dx / 28}deg)`;
    stamps.keep.style.opacity = Math.max(0, Math.min(1, dx / 110));
    stamps.trash.style.opacity = Math.max(0, Math.min(1, -dx / 110));
    stamps.move.style.opacity = Math.abs(dx) < 60 ? Math.max(0, Math.min(1, -dy / 110)) : 0;
  });
  const end = () => {
    if (!on) return; on = false;
    if (dx > 120) return triageDo('keep');
    if (dx < -120) return triageDo('trash');
    if (dy < -120 && Math.abs(dx) < 60) return triageDo(document.querySelector('[data-t="move"]') ? 'move' : 'index');
    card.classList.add('settle'); card.style.transform = '';
    Object.values(stamps).forEach(s => { s.style.opacity = 0; });
  };
  head.addEventListener('pointerup', end);
  head.addEventListener('pointercancel', end);
}

/* ---------- GRAPH ---------- */
const G = { project: '', show: { link: true, dup: true, ticket: false, ghost: true, iso: false }, sel: null, hover: null, sim: null, raf: 0, view: { x: 0, y: 0, k: 1 }, colors: null, dirty: true, stamp: null, q: '' };
function graphCounts() {
  const g = D.graph;
  return { link: g.edges.filter(e => e.kind === 'link').length, dup: g.edges.filter(e => e.kind === 'dup').length, ticket: g.hubs.length, ghost: g.ghosts.length };
}
function buildGraph() {
  const inP = id => !G.project || byId.get(id).project === G.project;
  const nodes = new Map(), edges = [];
  const add = (id, o) => { if (!nodes.has(id)) nodes.set(id, Object.assign({ id, deg: 0 }, o)); return nodes.get(id); };
  const mem = id => { const m = byId.get(id); return add(id, { kind: 'mem', name: m.name, type: m.type, m }); };
  const link = (a, b, kind) => { a.deg++; b.deg++; edges.push({ a, b, kind }); };
  for (const e of D.graph.edges) {
    if (!G.show[e.kind]) continue;
    if (!byId.has(e.s) || !byId.has(e.t) || !(inP(e.s) || inP(e.t))) continue;
    link(mem(e.s), mem(e.t), e.kind);
  }
  if (G.show.ghost) for (const gh of D.graph.ghosts) {
    const from = gh.from.filter(id => byId.has(id) && inP(id));
    if (!from.length) continue;
    const n = add('ghost:' + gh.name, { kind: 'ghost', name: gh.name, from });
    from.forEach(id => link(mem(id), n, 'ghost'));
  }
  if (G.show.ticket) for (const h of D.graph.hubs) {
    const mem2 = h.members.filter(id => byId.has(id) && inP(id));
    if (mem2.length < 2) continue;
    const n = add(h.id, { kind: 'hub', name: h.name, members: mem2 });
    mem2.forEach(id => link(mem(id), n, 'ticket'));
  }
  if (G.show.iso) for (const m of D.memories) if (inP(m.id)) mem(m.id);
  const list = Array.from(nodes.values());
  const old = G.sim ? new Map(G.sim.nodes.map(n => [n.id, n])) : new Map();
  const R = 60 + Math.sqrt(list.length) * 26;
  const anchor = new Map(); // a new node starts beside a neighbour that already has a place
  for (const e of edges) { if (old.has(e.a.id) && !old.has(e.b.id)) anchor.set(e.b.id, old.get(e.a.id)); if (old.has(e.b.id) && !old.has(e.a.id)) anchor.set(e.a.id, old.get(e.b.id)); }
  list.forEach((n, i) => {
    const o = old.get(n.id), a = i * 2.39996, near = anchor.get(n.id);
    n.x = o ? o.x : near ? near.x + Math.cos(a) * 40 : Math.cos(a) * R * Math.sqrt((i + 1) / list.length);
    n.y = o ? o.y : near ? near.y + Math.sin(a) * 40 : Math.sin(a) * R * Math.sqrt((i + 1) / list.length);
    n.vx = n.vy = 0;
    n.r = n.kind === 'hub' ? 5 : n.kind === 'ghost' ? 4.5 : 5 + Math.sqrt(n.deg) * 2.2;
  });
  G.sim = { nodes: list, edges, alpha: old.size ? .55 : 1, fit: true };
}
function tick() {
  const s = G.sim, ns = s.nodes, a = s.alpha;
  for (let i = 0; i < ns.length; i++) {
    const p = ns[i];
    for (let j = i + 1; j < ns.length; j++) {
      const q = ns[j];
      let dx = p.x - q.x, dy = p.y - q.y, d2 = dx * dx + dy * dy;
      if (d2 > 640000) continue;
      if (d2 < 0.01) { const t = Math.random() * 6.2832; dx = Math.cos(t); dy = Math.sin(t); d2 = 1; }
      // floor the distance: two nodes on the same spot must nudge apart, not launch each other off the sheet
      const d = Math.sqrt(d2), f = 5200 / Math.max(d2, 144) * a;
      dx = dx / d * f; dy = dy / d * f;
      p.vx += dx; p.vy += dy; q.vx -= dx; q.vy -= dy;
    }
    p.vx -= p.x * 0.014 * a; p.vy -= p.y * 0.014 * a;
  }
  for (const e of s.edges) {
    const dx = e.b.x - e.a.x, dy = e.b.y - e.a.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
    const want = e.kind === 'dup' ? 80 : e.kind === 'ticket' ? 150 : 135;
    const f = (d - want) / d * 0.06 * a;
    e.a.vx += dx * f; e.a.vy += dy * f; e.b.vx -= dx * f; e.b.vy -= dy * f;
  }
  for (const n of ns) {
    if (n.fixed) { n.vx = n.vy = 0; continue; }
    n.vx *= 0.82; n.vy *= 0.82;
    const sp = Math.hypot(n.vx, n.vy);
    if (sp > 28) { n.vx *= 28 / sp; n.vy *= 28 / sp; }
    n.x += n.vx; n.y += n.vy;
    if (!isFinite(n.x) || !isFinite(n.y)) { n.x = n.y = n.vx = n.vy = 0; }
    n.x = Math.max(-5000, Math.min(5000, n.x)); n.y = Math.max(-5000, Math.min(5000, n.y));
  }
  s.alpha = Math.max(0, a * 0.985 - 0.0008);
}
function graphColors() {
  const cs = getComputedStyle(root), v = k => cs.getPropertyValue(k).trim();
  return { ink: v('--ink'), line2: v('--line2'), faint: v('--faint'), ground: v('--ground'), paper: v('--paper'), alert: v('--alert'), mono: v('--mono') };
}
function drawGraph() {
  const cv = $('gcv'); if (!cv) return;
  const dpr = window.devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight;
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  const c = cv.getContext('2d'), col = G.colors || (G.colors = graphColors()), s = G.sim, vw = G.view;
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
  c.translate(w / 2 + vw.x, h / 2 + vw.y); c.scale(vw.k, vw.k);
  const focus = G.hover || G.sel, near = new Set();
  if (focus) { near.add(focus); for (const e of s.edges) { if (e.a.id === focus) near.add(e.b.id); if (e.b.id === focus) near.add(e.a.id); } }
  const q = G.q.trim().toLowerCase();
  const dim = n => (focus && !near.has(n.id)) || (q && !n.name.toLowerCase().includes(q));
  for (const e of s.edges) {
    const hot = focus && (e.a.id === focus || e.b.id === focus);
    c.globalAlpha = focus ? (hot ? 1 : .12) : (q ? .2 : 1);
    c.strokeStyle = hot ? col.ink : col.line2;
    c.lineWidth = (hot ? 1.4 : 1) / vw.k;
    c.setLineDash(e.kind === 'dup' ? [6 / vw.k, 3 / vw.k] : e.kind === 'ghost' ? [1.5 / vw.k, 4 / vw.k] : e.kind === 'ticket' ? [3 / vw.k, 3 / vw.k] : []);
    c.beginPath(); c.moveTo(e.a.x, e.a.y); c.lineTo(e.b.x, e.b.y); c.stroke();
    if (e.kind === 'link' && (hot || vw.k > 1.1)) { // arrow head
      const dx = e.b.x - e.a.x, dy = e.b.y - e.a.y, d = Math.sqrt(dx * dx + dy * dy) || 1, ux = dx / d, uy = dy / d;
      const tx = e.b.x - ux * (e.b.r + 3), ty = e.b.y - uy * (e.b.r + 3), sz = 5 / Math.max(.8, vw.k);
      c.setLineDash([]); c.fillStyle = col.ink; c.beginPath();
      c.moveTo(tx, ty); c.lineTo(tx - ux * sz - uy * sz * .6, ty - uy * sz + ux * sz * .6); c.lineTo(tx - ux * sz + uy * sz * .6, ty - uy * sz - ux * sz * .6); c.fill();
    }
  }
  c.setLineDash([]);
  const shape = n => { // one ink, so type is told by shape: circle, square, diamond, triangle
    const r = n.r, t = n.type;
    c.beginPath();
    if (t === 'project') c.rect(n.x - r * .88, n.y - r * .88, r * 1.76, r * 1.76);
    else if (t === 'reference') { c.moveTo(n.x, n.y - r * 1.15); c.lineTo(n.x + r * 1.15, n.y); c.lineTo(n.x, n.y + r * 1.15); c.lineTo(n.x - r * 1.15, n.y); c.closePath(); }
    else if (t === 'user') { c.moveTo(n.x, n.y - r * 1.2); c.lineTo(n.x + r * 1.1, n.y + r * .85); c.lineTo(n.x - r * 1.1, n.y + r * .85); c.closePath(); }
    else c.arc(n.x, n.y, r, 0, 6.2832);
  };
  for (const n of s.nodes) {
    c.globalAlpha = dim(n) ? .16 : 1;
    if (n.kind === 'hub') { c.strokeStyle = col.ink; c.lineWidth = 1.4 / vw.k; c.beginPath(); c.moveTo(n.x - n.r, n.y); c.lineTo(n.x + n.r, n.y); c.moveTo(n.x, n.y - n.r); c.lineTo(n.x, n.y + n.r); c.stroke(); }
    else if (n.kind === 'ghost') { c.beginPath(); c.arc(n.x, n.y, n.r, 0, 6.2832); c.fillStyle = col.ground; c.fill(); c.setLineDash([2 / vw.k, 2 / vw.k]); c.strokeStyle = col.ink; c.lineWidth = 1.2 / vw.k; c.stroke(); c.setLineDash([]); }
    else {
      const lost = n.m.flags.includes('stranded');
      shape(n); const hollow = n.type === 'project' || n.type === 'other';
      c.fillStyle = hollow ? col.paper : (lost ? col.alert : col.ink); c.fill();
      c.strokeStyle = lost ? col.alert : col.ink; c.lineWidth = (hollow ? 1.6 : 1) / vw.k; c.stroke();
      if (lost) { c.beginPath(); c.arc(n.x, n.y, n.r + 4 / vw.k, 0, 6.2832); c.setLineDash([3 / vw.k, 3 / vw.k]); c.stroke(); c.setLineDash([]); }
    }
  }
  const font = px => `500 ${px / vw.k}px ${col.mono}`;
  c.textAlign = 'center'; c.textBaseline = 'top';
  for (const n of s.nodes) {
    if (n.id === G.sel) continue;
    const show = near.has(n.id) || (q && n.name.toLowerCase().includes(q)) || (!focus && !q && (n.deg >= (s.nodes.length > 150 ? 8 : s.nodes.length > 60 ? 6 : 4) || vw.k > 1.7 || s.nodes.length <= 28));
    if (!show) continue;
    const label = n.name.length > 34 ? n.name.slice(0, 32) + '…' : n.name, y = n.y + n.r + 5 / vw.k;
    c.globalAlpha = 1; c.font = font(10.5); c.lineWidth = 3.5 / vw.k; c.strokeStyle = col.ground; c.lineJoin = 'round'; c.strokeText(label, n.x, y);
    c.fillStyle = n.kind === 'ghost' ? col.faint : col.ink; c.fillText(label, n.x, y);
  }
  const sel = s.nodes.find(n => n.id === G.sel);
  if (sel) { // selection frame with handles and a name tag, like a selected object on a design board
    const pad = sel.r + 7 / vw.k, hs = 3.5 / vw.k, x0 = sel.x - pad, y0 = sel.y - pad, w2 = pad * 2;
    c.globalAlpha = 1; c.strokeStyle = col.ink; c.lineWidth = 1 / vw.k; c.strokeRect(x0, y0, w2, w2);
    for (const [hx, hy] of [[x0, y0], [x0 + w2, y0], [x0, y0 + w2], [x0 + w2, y0 + w2]]) { c.fillStyle = col.paper; c.fillRect(hx - hs, hy - hs, hs * 2, hs * 2); c.strokeRect(hx - hs, hy - hs, hs * 2, hs * 2); }
    c.font = font(10); c.textAlign = 'left'; c.textBaseline = 'middle';
    const label = sel.kind === 'mem' ? sel.m.file : sel.name, tw = c.measureText(label).width, th = 18 / vw.k, tx = x0 - hs, ty = y0 - th - 6 / vw.k;
    c.fillStyle = col.ink; c.fillRect(tx, ty, tw + 12 / vw.k, th);
    c.fillStyle = col.ground; c.fillText(label, tx + 6 / vw.k, ty + th / 2);
  }
  c.globalAlpha = 1;
}
function loopGraph() {
  cancelAnimationFrame(G.raf);
  const step = () => {
    if (route !== 'graph' || !G.sim) return;
    if (G.sim.alpha > 0.01) { tick(); if (G.sim.alpha > .5) { tick(); tick(); } if (G.sim.fit) fitGraph(); G.dirty = true; }
    else if (G.sim.fit) { // the layout has settled; finish easing the view onto it, then stop
      const k = G.view.k, x = G.view.x, y = G.view.y;
      fitGraph(); G.dirty = true;
      if (Math.abs(G.view.k - k) < 0.002 && Math.abs(G.view.x - x) < 0.5 && Math.abs(G.view.y - y) < 0.5) G.sim.fit = false;
    }
    if (G.dirty) { drawGraph(); G.dirty = false; }
    G.raf = requestAnimationFrame(step);
  };
  G.raf = requestAnimationFrame(step);
}
function stopGraph() { cancelAnimationFrame(G.raf); }
function fitGraph() {
  const cv = $('gcv'), ns = G.sim.nodes; if (!cv || !ns.length) return;
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const n of ns) { x0 = Math.min(x0, n.x); x1 = Math.max(x1, n.x); y0 = Math.min(y0, n.y); y1 = Math.max(y1, n.y); }
  const left = narrow() ? 0 : 276, w = cv.clientWidth - left - 60, h = cv.clientHeight - 110;
  const k = Math.max(.3, Math.min(1.6, w / (x1 - x0 + 260), h / (y1 - y0 + 120)));
  if (!isFinite(k) || w <= 0 || h <= 0) return;
  G.view.k += (k - G.view.k) * .2;
  G.view.x += (left / 2 - (x0 + x1) / 2 * G.view.k - G.view.x) * .2;
  G.view.y += (-(y0 + y1) / 2 * G.view.k - G.view.y) * .2;
}
function graphSide() {
  const el = $('gside'); if (!el) return;
  const n = G.sim.nodes.find(x => x.id === G.sel);
  el.hidden = !n; if (!n) return;
  const others = G.sim.edges.filter(e => e.a === n || e.b === n).map(e => ({ o: e.a === n ? e.b : e.a, kind: e.kind, out: e.a === n }));
  const li = x => `<li><button class="linkbtn" data-gsel="${esc(x.o.id)}">${esc(x.o.name)}</button> <span>${x.kind === 'dup' ? 'duplicate' : x.kind === 'ticket' ? 'shares a ticket' : x.kind === 'ghost' ? 'not written yet' : x.out ? 'links to' : 'linked from'}</span></li>`;
  const close = `<button class="iconbtn" data-gsel="" aria-label="Close" style="justify-self:end;margin:-6px -6px -14px 0">${ic('x')}</button>`;
  if (n.kind === 'mem') {
    const m = n.m;
    el.innerHTML = `${close}<div class="rd-top"><span class="tag ${m.type}">${TYPE[m.type][0]}</span>${m.flags.map(f => `<span class="flag ${f}">${FLAG[f].label}</span>`).join('')}</div>
      <h3>${esc(m.name)}</h3><p class="mt">${esc(pname(projById.get(m.project)))} · ${ago(m.mtime)}</p>
      ${m.description ? `<p class="ds" dir="auto">${esc(m.description)}</p>` : ''}
      ${others.length ? `<ul>${others.map(li).join('')}</ul>` : ''}
      <div><button class="btn sm" data-open="${esc(m.id)}">${ic('browse')}Open in Browse</button></div>`;
  } else if (n.kind === 'ghost') {
    el.innerHTML = `${close}<div class="rd-top"><span class="flag stale">Not written yet</span></div><h3>${esc(n.name)}</h3>
      <p class="mt">Other memories link to this name, but no memory has it. That's fine: it marks something worth writing down later.</p><ul>${others.map(li).join('')}</ul>`;
  } else {
    el.innerHTML = `${close}<div class="rd-top"><span class="flag unindexed">Ticket</span></div><h3>${esc(n.name)}</h3>
      <p class="mt">${plural(others.length, 'memory', 'memories')} mention this ticket.</p><ul>${others.map(li).join('')}</ul>`;
  }
}
function renderGraph() {
  const n = graphCounts();
  const stamp = JSON.stringify([G.project, G.show, D.generated, D.memories.length]);
  if (stamp !== G.stamp || !G.sim) { buildGraph(); G.stamp = stamp; }
  const ck = (k, cls, label, count) => `<label class="ck"><input type="checkbox" data-gshow="${k}" ${G.show[k] ? 'checked' : ''}><i class="${cls}"></i>${label}${count != null ? `<span>${count}</span>` : ''}</label>`;
  $('view').innerHTML = `<div class="graph sheet">
    <canvas id="gcv" aria-label="Graph of links between memories"></canvas>
    <div class="card g-panel">
      <div style="display:grid;gap:8px"><input class="inp" id="g-q" type="search" placeholder="Find a memory" value="${esc(G.q)}" autocomplete="off">
        <select class="sel" id="g-proj" aria-label="Project"><option value="">All projects</option>${D.projects.slice().sort((a, b) => b.count - a.count).map(p => `<option value="${esc(p.id)}"${G.project === p.id ? ' selected' : ''}>${esc(pname(p))}</option>`).join('')}</select></div>
      <div style="display:grid;gap:7px">
        ${ck('link', '', 'Links', n.link)}${ck('dup', 'dup', 'Duplicates', n.dup)}${ck('ghost', 'gho', 'Not written yet', n.ghost)}${ck('ticket', 'tic', 'Shared tickets', n.ticket)}${ck('iso', 'iso', 'Unlinked memories')}
      </div>
      <div class="legend">${['feedback', 'project', 'reference', 'user'].map(t => `<span class="tag ${t}">${TYPE[t][0]}</span>`).join('')}</div>
      <div style="display:grid;gap:6px"><span class="h2">Export</span>
        <div style="display:flex;gap:6px;flex-wrap:wrap">${['json', 'dot', 'mermaid'].map(f => `<button class="btn sm" data-gexport="${f}">${f === 'json' ? 'JSON' : f === 'dot' ? 'DOT' : 'Mermaid'}</button>`).join('')}</div>
        <code class="path">run.py graph --format dot</code></div>
    </div>
    <div class="card g-side" id="gside" hidden></div>
    ${G.sim.nodes.length ? `<div class="g-hint">${plural(G.sim.nodes.length, 'node')} · drag to move · scroll to zoom · click a node</div>` : `<div class="empty" style="position:absolute;inset:0;align-content:center"><strong>No links to draw</strong><span>Memories link to each other with [[name]]. Turn on “Unlinked memories” to see them all.</span></div>`}
  </div>`;
  wireGraph(); graphSide(); G.dirty = true; loopGraph();
}
function wireGraph() {
  const cv = $('gcv'), vw = G.view;
  const world = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left - r.width / 2 - vw.x) / vw.k, y: (e.clientY - r.top - r.height / 2 - vw.y) / vw.k }; };
  const hit = p => { let best = null, bd = 1e9; for (const n of G.sim.nodes) { const d = Math.hypot(n.x - p.x, n.y - p.y) - n.r; if (d < 6 / vw.k && d < bd) { bd = d; best = n; } } return best; };
  let drag = null, moved = 0;
  cv.addEventListener('pointerdown', e => {
    const p = world(e), n = hit(p); moved = 0; G.sim.fit = false;
    drag = n ? { n, ox: n.x - p.x, oy: n.y - p.y } : { pan: true, sx: e.clientX, sy: e.clientY, vx: vw.x, vy: vw.y };
    if (n) n.fixed = true;
    cv.setPointerCapture(e.pointerId); cv.classList.add('drag');
  });
  cv.addEventListener('pointermove', e => {
    const p = world(e);
    if (drag) {
      moved += Math.abs(e.movementX) + Math.abs(e.movementY);
      if (drag.pan) { vw.x = drag.vx + e.clientX - drag.sx; vw.y = drag.vy + e.clientY - drag.sy; }
      else { drag.n.x = p.x + drag.ox; drag.n.y = p.y + drag.oy; G.sim.alpha = Math.max(G.sim.alpha, .25); }
      G.dirty = true; return;
    }
    const n = hit(p), id = n ? n.id : null;
    if (id !== G.hover) { G.hover = id; cv.classList.toggle('hot', !!n); G.dirty = true; }
  });
  const up = () => {
    cv.classList.remove('drag');
    if (!drag) return;
    if (drag.n) { drag.n.fixed = false; if (moved < 5) { G.sel = drag.n.id; graphSide(); } }
    else if (moved < 5 && G.sel) { G.sel = null; graphSide(); }
    drag = null; G.dirty = true;
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('pointerleave', () => { if (G.hover) { G.hover = null; G.dirty = true; } });
  cv.addEventListener('wheel', e => {
    e.preventDefault(); G.sim.fit = false;
    const r = cv.getBoundingClientRect(), mx = e.clientX - r.left - r.width / 2, my = e.clientY - r.top - r.height / 2;
    const k = Math.max(.25, Math.min(4, vw.k * Math.exp(-e.deltaY * 0.0015)));
    vw.x = mx - (mx - vw.x) * k / vw.k; vw.y = my - (my - vw.y) * k / vw.k; vw.k = k; G.dirty = true;
  }, { passive: false });
  if (G.ro) G.ro.disconnect();
  G.ro = new ResizeObserver(() => { G.dirty = true; }); G.ro.observe(cv);
}
function graphText(fmt) {
  const g = D.graph, name = id => byId.get(id) ? byId.get(id).name : id, clean = s => s.replace(/["\[\]{}|<>]/g, ' ');
  if (fmt === 'json') return JSON.stringify({ nodes: D.memories.map(m => ({ id: m.id, name: m.name, type: m.type, project: m.project, path: m.path, flags: m.flags })), edges: g.edges, unwritten: g.ghosts, tickets: g.hubs }, null, 2);
  const ids = new Map(), nid = k => { if (!ids.has(k)) ids.set(k, 'n' + ids.size); return ids.get(k); };
  const out = [];
  if (fmt === 'dot') {
    out.push('digraph memories {', '  rankdir=LR; node [shape=box, style=rounded, fontname="Helvetica"];');
    const decl = k => { if (!ids.has(k)) out.push(`  ${nid(k)} [label="${clean(name(k))}"];`); return nid(k); };
    g.edges.forEach(e => { const a = decl(e.s), b = decl(e.t); out.push(`  ${a} -> ${b}${e.kind === 'dup' ? ' [style=dashed, dir=none, label="duplicate"]' : ''};`); });
    g.ghosts.forEach(gh => { const k = nid('ghost:' + gh.name); out.push(`  ${k} [label="${clean(gh.name)}", style="rounded,dotted"];`); gh.from.forEach(s => out.push(`  ${decl(s)} -> ${k} [style=dotted];`)); });
    out.push('}');
  } else {
    out.push('graph LR');
    g.edges.forEach(e => out.push(`  ${nid(e.s)}["${clean(name(e.s))}"] ${e.kind === 'dup' ? '-.-' : '-->'} ${nid(e.t)}["${clean(name(e.t))}"]`));
    g.ghosts.forEach(gh => gh.from.forEach(s => out.push(`  ${nid(s)}["${clean(name(s))}"] -.-> ${nid('ghost:' + gh.name)}(["${clean(gh.name)} (not written)"])`)));
  }
  return out.join('\n') + '\n';
}

/* ---------- events ---------- */
document.addEventListener('click', async e => {
  const t = e.target.closest('[data-open],[data-triage],[data-act],[data-undo],[data-proj],[data-bflag],[data-pf],[data-psort],[data-pinstr],[data-pbrowse],[data-copy],[data-do],[data-t],[data-tfilter],[data-moveto],[data-gsel],[data-gexport]');
  if (T.picker && !e.target.closest('#pop,[data-t="move"]')) { T.picker = false; if (route === 'triage' && !t) renderTriage(); }
  if (!t) return;
  const d = t.dataset;
  if (d.open !== undefined) { e.preventDefault(); return openInBrowse(d.open); }
  if (d.triage) { T.filter = d.triage; T.skipped.clear(); return go('triage'); }
  if (d.tfilter) { T.filter = d.tfilter; T.skipped.clear(); return renderTriage(); }
  if (d.t) return triageDo(d.t);
  if (d.moveto) return triageDo('move', d.moveto);
  if (d.undo) { await act({ action: 'undo', journal: d.undo }); return render(); }
  if (d.proj !== undefined && t.matches('tr')) { Object.assign(B, { project: d.proj, flag: 'all', type: 'all', q: '', sel: narrow() ? null : 'index:' + d.proj }); return go('browse'); }
  if (d.bflag) { B.flag = d.bflag; return renderBrowse(); }
  if (d.copy) return copyText(d.copy, 'Path copied');
  if (d.do) {
    const ok = await act(d.do === 'index_prune' ? { action: 'index_prune', project: d.project } : { action: d.do, id: d.id });
    if (ok && (d.do === 'trash') && B.sel === d.id) B.sel = null;
    return render();
  }
  if (d.gsel !== undefined) { G.sel = d.gsel || null; graphSide(); G.dirty = true; return; }
  if (d.gexport) return copyText(graphText(d.gexport), `Graph copied as ${d.gexport === 'json' ? 'JSON' : d.gexport === 'dot' ? 'Graphviz DOT' : 'Mermaid'}`);
  if (d.act === 'b-close') { B.sel = null; return renderReader(); }
  if (d.act === 'b-reset') { Object.assign(B, { q: '', flag: 'all', type: 'all', project: '' }); return renderBrowse(); }
  if (d.act === 't-skipped') { T.skipped.clear(); return renderTriage(); }
  if (d.pf) return togglePf(d.pf);
  if (d.psort) { PJ.sort = d.psort; return renderProjects(); }
  if (d.pbrowse !== undefined) { Object.assign(B, { project: d.pbrowse, flag: 'all', type: 'all', q: '', sel: narrow() ? null : 'index:' + d.pbrowse }); return go('browse'); }
  if (d.pinstr !== undefined) { Object.assign(B, { project: d.pid, flag: 'all', type: 'all', q: '' }); return openInBrowse('instr:' + d.pinstr); }
  if (d.act === 'open-fix') return openFix();
  if (d.act === 'close-fix') return $('fixdlg').close();
  if (d.act === 'copy-health') { await copyText(healthPrompt().text, 'Prompt copied. Paste it into Claude Code'); return $('fixdlg').close(); }
  if (d.act === 'clear-pending') return dropPending(true);
  if (d.act === 'undo-pending') return dropPending(false);
  if (d.act === 'copy-pending') return copyText(pendingText(), 'Request copied. Paste it into Claude Code');
  if (d.act === 'prune-all') {
    let n = 0;
    for (const p of D.projects.filter(x => x.broken.length)) { const k = p.broken.length; if (await act({ action: 'index_prune', project: p.id }, { quiet: true })) n += k; }
    if (n && !RO) toast(`Removed ${plural(n, 'broken line')}. Undo from Recent changes.`);
    return render();
  }
});
document.addEventListener('change', async e => {
  const t = e.target, d = t.dataset;
  if (t.id === 'b-proj') { B.project = t.value; B.sel = null; return renderBrowse(); }
  if (t.id === 'b-type') { B.type = t.value; return renderList(); }
  if (t.id === 'b-sort') { B.sort = t.value; return renderList(); }
  if (d.rescue && t.value) { if (await act({ action: 'rescue', id: d.rescue, project: t.value })) B.sel = null; return render(); }
  if (t.id === 'g-proj') { G.project = t.value; G.sel = null; return renderGraph(); }
  if (d.gshow) { G.show[d.gshow] = t.checked; G.sel = null; return renderGraph(); }
});
let qTimer;
document.addEventListener('input', e => {
  if (e.target.id === 'q') { clearTimeout(qTimer); qTimer = setTimeout(() => { B.q = e.target.value; renderList(); }, 80); }
  if (e.target.id === 'g-q') { G.q = e.target.value; G.dirty = true; }
});
document.addEventListener('keydown', e => {
  const typing = !!(e.target && e.target.matches && e.target.matches('input, select, textarea'));
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === 'Escape') {
    if (T.picker) { T.picker = false; return renderTriage(); }
    if (typing) return e.target.blur();
    if (route === 'browse' && B.sel && narrow()) { B.sel = null; return renderReader(); }
    if (route === 'graph' && G.sel) { G.sel = null; graphSide(); G.dirty = true; }
    return;
  }
  if (route === 'browse' && (e.key === 'ArrowDown' || e.key === 'ArrowUp') && (!typing || e.target.id === 'q')) {
    const items = Array.from(document.querySelectorAll('.item')); if (!items.length) return;
    e.preventDefault();
    let i = items.findIndex(n => n.dataset.open === B.sel);
    i = e.key === 'ArrowDown' ? Math.min(items.length - 1, i + 1) : Math.max(0, i - 1);
    B.sel = items[i].dataset.open;
    items.forEach((n, j) => n.setAttribute('aria-selected', j === i));
    items[i].scrollIntoView({ block: 'nearest' }); return renderReader();
  }
  if (typing) return;
  if (e.key >= '1' && e.key <= String(VIEWS.length)) return go(VIEWS[+e.key - 1][0]);
  if (e.key === '/' && route === 'browse') { e.preventDefault(); const q = $('q'); q.focus(); q.select(); return; }
  if (route === 'triage' && !T.picker) {
    const k = { ArrowLeft: 'trash', ArrowRight: 'keep', ArrowDown: 'skip', ' ': 'skip' }[e.key];
    if (k) { e.preventDefault(); return triageDo(k); }
    if (e.key === 'ArrowUp') { e.preventDefault(); const b = document.querySelector('[data-t="move"], [data-t="index"]'); if (b) triageDo(b.dataset.t); return; }
    if (e.key === 'z') { const last = D.journal.slice().reverse().find(x => !x.undone); if (last && !RO) act({ action: 'undo', journal: last.id }).then(render); }
  }
});
$('theme').addEventListener('click', () => {
  const next = theme() === 'dark' ? 'light' : 'dark';
  root.setAttribute('data-theme', next);
  try { localStorage.setItem('memory-doctor-theme', next); } catch (e) {}
  paintTheme();
});
window.addEventListener('hashchange', () => {
  if (/^#t=/.test(location.hash)) return boot(); // a fresh link from the terminal, opened in this tab
  readRoute(); render(); $('view').scrollTop = 0;
});

/* ---------- chip explanations ---------- */
const TIP = {
  stranded: ['Stranded', 'Saved in a session with no project folder, or in a project whose folder is gone. No new session will load it.', 'Move it to a real project, or trash it.'],
  dup: ['Duplicate', 'The same memory, or nearly the same, is saved in more than one place.', 'Keep one copy where it loads and trash the others.'],
  unindexed: ['Not in index', "MEMORY.md does not list this file. Claude uses that index to know what is stored, so it may never read it.", 'Add it to the index, or trash it.'],
  overflow: ['Past the limit', 'Its MEMORY.md line sits after the first 200 lines or 25KB. Claude only loads that first part.', 'Trash or merge older memories so the index fits.'],
  stale: ['Stale', () => `Unchanged for ${D.staleDays}+ days. It may still be true; it is worth a look.`, 'Keep it if it is still true, trash it if not.'],
  broken: ['Broken index line', 'A MEMORY.md line points to a file that no longer exists.', 'Remove the line.'],
  ok: ['Clean', 'Nothing here needs a decision.', ''],
};
const tipEl = document.createElement('div');
tipEl.className = 'tip'; tipEl.setAttribute('role', 'tooltip'); tipEl.hidden = true;
document.body.appendChild(tipEl);
let tipFor = null;
function tipContent(el) {
  if (el.dataset.tip) return `<span>${esc(el.dataset.tip)}</span>`;
  if (el.classList.contains('flag')) {
    const k = Object.keys(TIP).find(x => el.classList.contains(x));
    if (!k) return null;
    const [t, why, fix] = TIP[k];
    return `<b>${t}</b><span>${esc(typeof why === 'function' ? why() : why)}</span>${fix ? `<span class="fx">${esc(fix)}</span>` : ''}`;
  }
  const t = Object.keys(TYPE).find(x => x !== 'other' && el.classList.contains(x));
  return t ? `<b>${TYPE[t][0]} memory</b><span>${esc(TYPE[t][1])}.</span>` : null;
}
function showTip(el) {
  const html = tipContent(el);
  if (!html) return;
  tipFor = el; tipEl.innerHTML = html; tipEl.hidden = false;
  const r = el.getBoundingClientRect(), w = tipEl.offsetWidth, h = tipEl.offsetHeight;
  const above = r.top - h - 9 >= 6;
  tipEl.classList.toggle('below', !above);
  tipEl.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left)) + 'px';
  tipEl.style.top = (above ? r.top - h - 9 : r.bottom + 9) + 'px';
}
function hideTip() { tipFor = null; tipEl.hidden = true; }
document.addEventListener('mouseover', e => {
  const el = e.target.closest && e.target.closest('.flag, .tag');
  if (el === tipFor) return;
  el ? showTip(el) : hideTip();
});
document.addEventListener('scroll', hideTip, true);
document.addEventListener('pointerdown', hideTip, true);

/* ---------- boot ---------- */
async function boot() {
  paintTheme();
  const m = location.hash.match(/^#t=([\w-]+)/);
  try {
    if (m) { token = m[1]; sessionStorage.setItem('memory-doctor-token', token); history.replaceState(null, '', location.pathname + '#home'); }
    else token = sessionStorage.getItem('memory-doctor-token') || '';
  } catch (e) {}
  readRoute();
  try {
    setData(window.MEMDOCTOR_DATA || await api('/api/data'));
    if (RO && !pending.length) restorePending();
    render();
  } catch (err) {
    $('view').innerHTML = `<div class="empty" style="padding-top:20vh"><strong>Couldn't load your memories</strong><span>${esc(err.message)}</span><span>Start Memory Doctor again and use the link it prints.</span></div>`;
  }
}
boot();
})();
