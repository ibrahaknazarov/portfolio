// Open the ElevenLabs widget: prefer its text "Chat" button, else "Talk".
// If the widget hasn't loaded yet, just bring it into view. Never throws.
export function openAssistant() {
  try {
    const doc = globalThis.document;
    const w = doc && doc.querySelector('elevenlabs-convai');
    const r = w && w.shadowRoot;
    const bs = r ? [...r.querySelectorAll('button')] : [];
    const lab = b => b.getAttribute('aria-label') || '';
    const btn = bs.find(b => lab(b) === 'Chat') || bs.find(b => lab(b) === 'Talk');
    if (btn) btn.click(); else if (w) w.scrollIntoView({ behavior: 'smooth', block: 'end' });
  } catch (e) { /* the page must keep working even if the widget changes */ }
}
