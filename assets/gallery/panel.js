// Detail panel: a <dialog> that temporarily holds a card's own <article>.
// The node is moved, never cloned, so form input survives open/close.
const dlg = document.getElementById('panel');
const slot = dlg.querySelector('.slot');
let card = null, home = null, opener = null;

export function isPanelOpen() { return dlg.open; }

export function openPanel(el, from) {
  closePanel();
  card = el; opener = from || document.activeElement;
  home = { parent: el.parentNode, next: el.nextSibling };
  slot.appendChild(el);
  slot.scrollTop = 0;
  dlg.showModal();
}

export function closePanel() {
  if (dlg.open) dlg.close();
  restore();          // put the card back now; the 'close' event fires later, asynchronously
}

function restore() {
  if (!card) return;
  home.parent.insertBefore(card, home.next);
  card = null;
  if (opener && opener.isConnected) opener.focus({ preventScroll: true });
  opener = null;
}

dlg.addEventListener('close', restore);                  // Escape, close button, backdrop
dlg.querySelector('.close').addEventListener('click', closePanel);
dlg.addEventListener('click', e => { if (e.target === dlg) closePanel(); });  // backdrop click
