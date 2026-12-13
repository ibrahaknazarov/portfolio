// Entry point: view switch, brief form, assistant button; loads the gallery on demand.
import { initBrief } from './brief.js';
import { openAssistant } from './assistant.js';
import { closePanel } from './panel.js';

const root = document.documentElement;
const toggle = document.getElementById('view-toggle');
const galleryEl = document.getElementById('gallery');

export function currentMode() {
  return root.classList.contains('mode-list') ? 'list' : 'gallery';
}

/** Switch between the gallery and the plain list, remember the choice, tell listeners. */
export function setMode(mode) {
  root.classList.toggle('mode-gallery', mode === 'gallery');
  root.classList.toggle('mode-list', mode === 'list');
  galleryEl.hidden = mode !== 'gallery';
  toggle.textContent = mode === 'gallery' ? 'List view' : 'Gallery view';
  try { localStorage.setItem('view', mode); } catch (e) {}
  document.dispatchEvent(new CustomEvent('viewchange', { detail: mode }));
}

let gallery = null;
document.addEventListener('viewchange', async e => {
  if (e.detail === 'gallery' && !gallery) {
    try {
      const { startGallery } = await import('./gallery.js');
      gallery = startGallery(galleryEl, [...document.querySelectorAll('#list .card')]);
    } catch (err) {
      console.error('Gallery failed to start, showing the list instead.', err);
      setMode('list');
    }
  } else if (e.detail === 'list' && gallery) {
    gallery.stop(); gallery = null;
    window.scrollTo(0, 0);
  }
});

initBrief(document.getElementById('contact'));
document.getElementById('ask-ai-btn')?.addEventListener('click', () => { closePanel(); openAssistant(); });   // the open panel would make the widget inert
toggle.addEventListener('click', () => setMode(currentMode() === 'gallery' ? 'list' : 'gallery'));
setMode(currentMode());
