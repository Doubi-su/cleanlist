// CleanList — all processing runs locally in the browser. No network calls.

const $ = (id) => document.getElementById(id);
const fileInput = $('fileInput');
const pasteArea = $('pasteArea');
const dedupeCol = $('dedupeCol');

let headers = [];
let bodyRows = [];
let cleaned = null;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/i;

function parseCSV(text) {
  const rows = [];
  let row = [], field = '', inQ = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQ) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; }
        else inQ = false;
      } else field += c;
    } else {
      if (c === '"') inQ = true;
      else if (c === ',') { row.push(field); field = ''; }
      else if (c === '\n') { row.push(field); rows.push(row); row = []; field = ''; }
      else if (c !== '\r') field += c;
    }
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  return rows.filter(r => r.some(x => String(x).trim() !== ''));
}

function escapeCSV(v) {
  v = v == null ? '' : String(v);
  if (/[",\n]/.test(v)) return '"' + v.replace(/"/g, '""') + '"';
  return v;
}

function serializeCSV(heads, rows) {
  const lines = [heads, ...rows].map(r => r.map(escapeCSV).join(','));
  return lines.join('\r\n');
}

function cleanCell(value, opts) {
  let v = String(value);
  if (opts.trim) v = v.trim();
  if (opts.collapse) v = v.replace(/\s+/g, ' ');
  if (opts.email && EMAIL_RE.test(v.trim())) v = v.trim().toLowerCase();
  return v;
}

function loadText(text) {
  const rows = parseCSV(text);
  if (!rows.length) { resetAll(); return; }
  headers = rows[0].map(h => h.trim());
  bodyRows = rows.slice(1).map(r => r.slice());
  fillDedupeCols();
  cleaned = null;
  $('downloadBtn').disabled = true;
  renderPreview(headers, bodyRows, { rowsIn: bodyRows.length, note: 'Loaded. Choose options and press “Clean my list”.' });
}

function fillDedupeCols() {
  dedupeCol.innerHTML = '<option value="">Whole row</option>' +
    headers.map((h, i) => `<option value="${i}">${escapeHTML(h || 'Column ' + (i + 1))}</option>`).join('');
}

function escapeHTML(s) {
  return String(s).replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
}

function clean() {
  const opts = {
    trim: $('optTrim').checked,
    collapse: $('optCollapse').checked,
    email: $('optEmail').checked,
    blankRows: $('optBlankRows').checked,
    blankCols: $('optBlankCols').checked,
    dedupe: $('optDedupe').checked
  };

  let rows = bodyRows.map(r => r.map(c => cleanCell(c, opts)));
  const rowsIn = rows.length;

  // Normalize row length to header width
  rows = rows.map(r => {
    while (r.length < headers.length) r.push('');
    return r;
  });

  let blankRowsRemoved = 0;
  if (opts.blankRows) {
    const before = rows.length;
    rows = rows.filter(r => r.some(c => c.trim() !== ''));
    blankRowsRemoved = before - rows.length;
  }

  // Identify empty columns (header empty and every body cell empty)
  let emptyCols = [];
  if (opts.blankCols) {
    for (let i = 0; i < headers.length; i++) {
      const headerEmpty = headers[i].trim() === '';
      const colEmpty = rows.every(r => (r[i] || '').trim() === '');
      if (headerEmpty && colEmpty) emptyCols.push(i);
    }
  }

  let duplicatesRemoved = 0;
  if (opts.dedupe) {
    const seen = new Set();
    const dedupeIdx = dedupeCol.value === '' ? null : Number(dedupeCol.value);
    const before = rows.length;
    rows = rows.filter(r => {
      const key = dedupeIdx == null ? r.join('||') : (r[dedupeIdx] || '');
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    duplicatesRemoved = before - rows.length;
  }

  // Drop empty columns from headers and rows
  let outHeaders = headers.slice();
  if (emptyCols.length) {
    const keep = headers.map((_, i) => !emptyCols.includes(i));
    outHeaders = headers.filter((_, i) => keep[i]);
    rows = rows.map(r => r.filter((_, i) => keep[i]));
  }

  cleaned = { headers: outHeaders, rows };
  $('downloadBtn').disabled = false;

  renderPreview(outHeaders, rows, {
    rowsIn,
    rowsOut: rows.length,
    duplicatesRemoved,
    blankRowsRemoved,
    blankColsRemoved: emptyCols.length
  });
}

function renderPreview(heads, rows, stats) {
  const thead = document.querySelector('#preview thead');
  const tbody = document.querySelector('#preview tbody');
  thead.innerHTML = '<tr>' + heads.map(h => `<th>${escapeHTML(h)}</th>`).join('') + '</tr>';
  const shown = rows.slice(0, 200);
  tbody.innerHTML = shown.map(r =>
    '<tr>' + heads.map((_, i) => `<td>${escapeHTML(r[i] || '')}</td>`).join('') + '</tr>'
  ).join('');

  const s = $('stats');
  if (stats.note) { s.innerHTML = `<strong>${rows.length}</strong> rows loaded. ${stats.note}`; return; }
  s.innerHTML =
    `<strong>${stats.rowsIn}</strong> in → <strong>${stats.rowsOut}</strong> out · ` +
    `${stats.duplicatesRemoved} duplicates removed · ${stats.blankRowsRemoved} blank rows removed · ` +
    `${stats.blankColsRemoved} blank columns removed · ${heads.length} columns.`;
}

function download() {
  if (!cleaned) return;
  const csv = '\ufeff' + serializeCSV(cleaned.headers, cleaned.rows);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'cleaned-list.csv';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function resetAll() {
  headers = []; bodyRows = []; cleaned = null;
  pasteArea.value = '';
  $('downloadBtn').disabled = true;
  document.querySelector('#preview thead').innerHTML = '';
  document.querySelector('#preview tbody').innerHTML = '';
  $('stats').textContent = 'No list loaded yet.';
}

function loadSample() {
  pasteArea.value = [
    'Name,Email,Phone,Note',
    'John Doe ,John@Example.com,+49 152 000 0000,',
    'jane  smith,JANE@Example.com,+44 20 0000 0000,Repeat',
    'John Doe ,John@Example.com,+49 152 000 0000,',
    '',
    'Ali Benali,ali@test.org,+33 6 00 00 00 00,',
    '   ,,,',
    'Maria  Garcia,maria@Test.COM, +39 02 000 0000 ,Repeat'
  ].join('\n');
  loadText(pasteArea.value);
}

fileInput.addEventListener('change', (e) => {
  const f = e.target.files[0];
  if (!f) return;
  const reader = new FileReader();
  reader.onload = () => { pasteArea.value = String(reader.result); loadText(pasteArea.value); };
  reader.readAsText(f, 'UTF-8');
});

$('cleanBtn').addEventListener('click', clean);
$('resetBtn').addEventListener('click', resetAll);
$('sampleBtn').addEventListener('click', loadSample);
$('downloadBtn').addEventListener('click', download);
pasteArea.addEventListener('input', () => { if (pasteArea.value.trim()) loadText(pasteArea.value); });
