// src/Utils/notify.js
// Non-blocking in-page notification (a "toast") — a drop-in, nicer replacement for the browser's alert().
//   notify('Saved!')                      -> type guessed from the text (success / error / info)
//   notify('Something failed', 'error')   -> or say the type yourself: 'success' | 'error' | 'info'
// Needs no provider or setup; it builds its own container on first use. Text is inserted as plain text (safe).

const STYLES = {
  success: { bar: 'bg-emerald-500', icon: '✓', iconBg: 'bg-emerald-50 text-emerald-600' },
  error: { bar: 'bg-brand', icon: '!', iconBg: 'bg-brand-50 text-brand' },
  info: { bar: 'bg-navy', icon: 'i', iconBg: 'bg-navy-50 text-navy' },
};

const guessType = (text) => {
  if (/(success|saved|updated|deleted|created|sent|approved|confirmed|submitted|changed|added|removed|welcome|thank)/i.test(text)) return 'success';
  if (/(fail|error|invalid|cannot|can't|could not|couldn't|unable|wrong|not match|must|required|denied|please|incorrect|expired|no )/i.test(text)) return 'error';
  return 'info';
};

const getContainer = () => {
  let c = document.getElementById('emran-toasts');
  if (!c) {
    c = document.createElement('div');
    c.id = 'emran-toasts';
    c.setAttribute('aria-live', 'polite');
    c.className = 'pointer-events-none fixed inset-x-0 top-4 z-[10000] flex flex-col items-center gap-3 px-4 sm:items-end sm:px-6';
    document.body.appendChild(c);
  }
  return c;
};

export const notify = (message, type) => {
  if (typeof document === 'undefined') return; // e.g. during tests / server rendering
  const text = message === undefined || message === null ? '' : String(message);
  if (!text) return;
  const style = STYLES[type] || STYLES[guessType(text)];

  const toast = document.createElement('div');
  toast.setAttribute('role', type === 'error' || (!type && style === STYLES.error) ? 'alert' : 'status');
  toast.className =
    'pointer-events-auto relative flex w-full max-w-sm cursor-pointer items-start gap-3 overflow-hidden rounded-xl bg-white py-3.5 pl-5 pr-4 text-left shadow-lift ring-1 ring-slate-200 transition-all duration-300';
  toast.style.opacity = '0';
  toast.style.transform = 'translateY(-8px)';

  const bar = document.createElement('span');
  bar.className = `absolute inset-y-0 left-0 w-1.5 ${style.bar}`;
  const icon = document.createElement('span');
  icon.className = `mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-sm font-bold ${style.iconBg}`;
  icon.textContent = style.icon;
  const body = document.createElement('p');
  body.className = 'flex-1 text-sm font-medium leading-snug text-slate-800';
  body.textContent = text;

  toast.append(bar, icon, body);
  getContainer().appendChild(toast);
  requestAnimationFrame(() => { toast.style.opacity = '1'; toast.style.transform = 'translateY(0)'; });

  const remove = () => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(-8px)';
    setTimeout(() => toast.remove(), 300);
  };
  toast.addEventListener('click', remove);
  setTimeout(remove, style === STYLES.error ? 7000 : 5000);
};

export default notify;
