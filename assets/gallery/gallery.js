// The infinite gallery: one period of tiles, moved with transforms, wrapping
// in both directions. Drag, wheel/trackpad, arrow keys; drifts when idle.
import { buildLayout, gridSize, tilePos, isDrag } from './layout.js';
import { openPanel, isPanelOpen, closePanel } from './panel.js';
import { openAssistant } from './assistant.js';

const GAP = 16, DRIFT = 14 /* px/s */, IDLE_MS = 2000, FRICTION = 0.95, MAX_FLING = 40 /* px/frame */, STILL_MS = 80;
const clamp = v => Math.max(-MAX_FLING, Math.min(MAX_FLING, v));

export function startGallery(container, cards) {
  const ac = new AbortController(), on = (t, ev, fn, o = {}) => t.addEventListener(ev, fn, { ...o, signal: ac.signal });
  const byId = new Map(cards.map(c => [c.id, c]));
  const ids = cards.map(c => c.id);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let cellW, cellH, cols, rows, tiles = [];
  let offX = 0, offY = 0, vx = 0, vy = 0, lastInput = performance.now(), hovering = false;
  let press = null, raf = 0, last = performance.now(), resizeT, justDragged = false;

  const hint = document.createElement('div');
  hint.className = 'hint'; hint.textContent = 'Drag to explore · click a tile';
  document.body.appendChild(hint);
  const touched = () => { lastInput = performance.now(); hint.classList.add('gone'); };

  function makeTile(card, first) {
    const el = document.createElement('div');
    el.className = 'tile'; el.dataset.id = card.id; el.dataset.color = card.dataset.color || 'paper';
    const img = card.tagName === 'FIGURE' && card.querySelector('img');
    let label;
    if (img) {
      const logo = card.classList.contains('fig-logo');
      el.classList.add(logo ? 'is-logo' : 'is-image');
      const i = document.createElement('img'); i.src = img.src; i.alt = ''; i.draggable = false;
      el.appendChild(i);
      label = card.querySelector('figcaption').textContent;
      if (!logo) { const cap = document.createElement('span'); cap.className = 'cap'; cap.textContent = label; el.appendChild(cap); }
    } else {
      label = card.querySelector('h2').textContent;
      const h = document.createElement('h3'); h.textContent = label;
      const p = document.createElement('p'); p.textContent = card.querySelector('.summary').textContent;
      el.append(h, p);
    }
    if (first) { el.tabIndex = 0; el.setAttribute('role', 'button'); el.setAttribute('aria-label', label); }
    else { el.tabIndex = -1; el.setAttribute('aria-hidden', 'true'); }
    return el;
  }

  function build() {
    const narrow = innerWidth < 700;
    cellW = narrow ? 220 : 300; cellH = narrow ? 200 : 260;
    ({ cols, rows } = gridSize(innerWidth, innerHeight, cellW, cellH));
    if (cols % 2) cols++;                       // keep the column stagger seamless across the wrap seam
    const grid = buildLayout(ids, cols, rows);
    const seen = new Set();
    tiles = [];
    container.replaceChildren();
    for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
      const id = grid[c][r], el = makeTile(byId.get(id), !seen.has(id));
      seen.add(id);
      el.style.width = (cellW - GAP) + 'px'; el.style.height = (cellH - GAP) + 'px';
      tiles.push({ el, c, r });
      container.appendChild(el);
    }
    render();
  }

  function render() {
    for (const t of tiles) {
      const { x, y } = tilePos(t.c, t.r, offX, offY, cellW, cellH, cols, rows);
      t.el.style.transform = `translate3d(${x + GAP / 2}px, ${y + GAP / 2}px, 0)`;
    }
  }

  function open(tile) {
    const card = byId.get(tile.dataset.id);
    const target = byId.get(card.dataset.opens) || card;
    if (target.id === 'ask-ai' && card.id === 'ask-ai') return openAssistant();
    openPanel(target, tile);
  }

  function frame(now) {
    const dt = Math.min(64, now - last); last = now;
    if (!press) {
      if (Math.abs(vx) > 0.1 || Math.abs(vy) > 0.1) { offX += vx; offY += vy; vx *= FRICTION; vy *= FRICTION; }
      else if (!reduce && !hovering && !isPanelOpen() && !document.hidden && now - lastInput > IDLE_MS) {
        offX -= DRIFT * dt / 1000; offY -= DRIFT * dt / 1000;
      }
    }
    render();
    raf = requestAnimationFrame(frame);
  }

  // Pointer: press, drag past 6 px to pan, release to fling. A short press is a click.
  on(container, 'pointerdown', e => {
    if (e.button !== 0) return;
    press = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, t: performance.now(), drag: false, tile: e.target.closest('.tile') };
    vx = vy = 0; touched();
  });
  on(container, 'pointermove', e => {
    if (!press || e.pointerId !== press.id) return;
    if (!press.drag && isDrag(e.clientX - press.x0, e.clientY - press.y0)) {
      press.drag = true; container.classList.add('dragging');
      try { container.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
    }
    if (press.drag) {
      const dx = e.clientX - press.x, dy = e.clientY - press.y;
      offX += dx; offY += dy; vx = clamp(dx); vy = clamp(dy);
    }
    press.x = e.clientX; press.y = e.clientY; press.moved = performance.now(); touched();
  });
  const release = e => {
    if (!press || e.pointerId !== press.id) return;
    const p = press; press = null; container.classList.remove('dragging');
    justDragged = p.drag;   // the tile opens on the 'click' that follows, so a tap's click can't land on the new panel
    if (!p.drag || performance.now() - (p.moved || 0) > STILL_MS) vx = vy = 0;   // no fling after a pause
  };
  on(container, 'pointerup', release);
  on(container, 'pointercancel', release);
  on(container, 'dragstart', e => e.preventDefault());
  on(container, 'click', e => {
    const tile = e.target.closest('.tile');
    if (justDragged) { justDragged = false; return; }
    if (tile) open(tile);
  });

  on(container, 'wheel', e => { e.preventDefault(); offX -= e.deltaX; offY -= e.deltaY; vx = vy = 0; touched(); }, { passive: false });

  on(container, 'pointerover', e => { if (e.pointerType === 'mouse' && e.target.closest('.tile')) hovering = true; });
  on(container, 'pointerout', e => { if (e.pointerType === 'mouse' && !e.relatedTarget?.closest?.('.tile')) hovering = false; });

  // Keyboard: arrows pan by a cell; Enter/Space open the focused tile; focus pans the tile into view.
  on(container, 'keydown', e => {
    const k = { ArrowLeft: [cellW, 0], ArrowRight: [-cellW, 0], ArrowUp: [0, cellH], ArrowDown: [0, -cellH] }[e.key];
    if (k) { e.preventDefault(); offX += k[0]; offY += k[1]; vx = vy = 0; touched(); return; }
    const tile = e.target.closest('.tile');
    if (tile && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); open(tile); }
  });
  on(container, 'focusin', e => {
    const tile = e.target.closest('.tile'); if (!tile || press) return;   // mouse/touch focus must not jump the grid
    touched(); vx = vy = 0;
    const r = tile.getBoundingClientRect(), top = 90, pad = 24;
    if (r.left < pad) offX += pad - r.left; else if (r.right > innerWidth - pad) offX -= r.right - innerWidth + pad;
    if (r.top < top) offY += top - r.top; else if (r.bottom > innerHeight - pad) offY -= r.bottom - innerHeight + pad;
  });

  // In gallery mode the menu links open the matching card instead of scrolling a hidden page.
  on(document, 'click', e => {
    const a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a || a.closest('#panel')) return;
    const id = a.getAttribute('href').slice(1);
    if (byId.has(id)) { e.preventDefault(); openPanel(byId.get(id), a); }
    else if (id === 'top') e.preventDefault();
  });

  on(window, 'resize', () => { clearTimeout(resizeT); resizeT = setTimeout(build, 150); });

  build();
  raf = requestAnimationFrame(frame);

  return {
    stop() {
      ac.abort(); cancelAnimationFrame(raf); clearTimeout(resizeT);
      closePanel(); container.replaceChildren(); hint.remove();
    },
  };
}
