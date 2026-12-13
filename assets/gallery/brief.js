// The "Let's talk" fill-in-the-blanks brief. Pure helpers + DOM wiring.
const EMAIL = 'iamhaknazarov@gmail.com';
const EMAIL_RE = /\S+@\S+\.\S+/;

/** Same mailto link the old site built, byte for byte. */
export function buildBriefMail({ name, company, email, services, timeline }) {
  const body = "Hi Ibra, I'm " + (name || '—') + ' from ' + (company || '—') +
    ". I'm looking for help with " + (services.join(', ') || '—') +
    " and I'd like to start " + (timeline || '—') + '. You can reach me at ' + (email || '—') + '.';
  const subject = 'Project brief — ' + (company || name || 'new');
  return { href: 'mailto:' + EMAIL + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body) };
}

/** 0–5: name, company, at least one service, timeline, a plausible email. */
export function briefProgress(b) {
  return [b.name, b.company, b.services.length, b.timeline, EMAIL_RE.test(b.email)].filter(Boolean).length;
}

/** Wire the brief form inside `root` (the #contact article). State lives in the DOM. */
export function initBrief(root) {
  if (!root) return;
  const $ = sel => root.querySelector(sel);
  const svc = [...root.querySelectorAll('.svc-chip')], time = [...root.querySelectorAll('.time-chip')];
  const read = () => ({
    name: $('#b-name').value.trim(), company: $('#b-company').value.trim(), email: $('#b-email').value.trim(),
    services: svc.filter(c => c.getAttribute('aria-pressed') === 'true').map(c => c.dataset.value),
    timeline: (time.find(c => c.getAttribute('aria-pressed') === 'true') || {}).dataset?.value || '',
  });
  const send = $('#b-send');
  const update = () => {
    const b = read(), n = briefProgress(b);
    $('#b-fill').style.width = (n / 5 * 100) + '%';
    $('#b-progress').textContent = n + ' / 5 filled';
    send.href = buildBriefMail(b).href;
    send.firstChild.textContent = n === 5 ? 'Send brief to Ibra ' : 'Send brief ';
    send.classList.toggle('ready', n === 5);
  };
  svc.forEach(c => c.addEventListener('click', () => { c.setAttribute('aria-pressed', String(c.getAttribute('aria-pressed') !== 'true')); update(); }));
  time.forEach(c => c.addEventListener('click', () => {
    const on = c.getAttribute('aria-pressed') !== 'true';
    time.forEach(t => t.setAttribute('aria-pressed', 'false'));
    c.setAttribute('aria-pressed', String(on)); update();
  }));
  ['#b-name', '#b-company', '#b-email'].forEach(s => $(s).addEventListener('input', update));
  send.addEventListener('click', () => { $('#b-progress').textContent = 'Opening your mail app…'; });

  const copy = $('#copy-email'), label = $('#copy-label');
  let t;
  copy?.addEventListener('click', () => {
    try { navigator.clipboard.writeText(EMAIL); } catch (e) {}
    label.textContent = 'Copied ✓'; clearTimeout(t); t = setTimeout(() => { label.textContent = 'Copy'; }, 1800);
  });

  const clock = $('#dushanbe-time');
  const tick = () => { clock.textContent = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Dushanbe' }); };
  if (clock) { tick(); setInterval(tick, 30000); }
  update();
}
