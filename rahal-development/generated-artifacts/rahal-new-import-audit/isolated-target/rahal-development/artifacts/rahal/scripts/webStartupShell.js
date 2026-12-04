const STARTUP_MARKER = 'data-rahal-startup-shell';

const STARTUP_COPY = {
  en: { label: 'Preparing RAHAL', message: 'This should only take a moment.' },
  ar: { label: 'جارٍ تجهيز RAHAL', message: 'لن يستغرق هذا سوى لحظات.' },
  tr: { label: 'RAHAL hazırlanıyor', message: 'Bu yalnızca kısa bir süre alır.' },
};

function normalizeStartupLocale(locale) {
  return ['en', 'ar', 'tr'].includes(locale) ? locale : 'en';
}

function startupShell(locale = 'en') {
  const copy = STARTUP_COPY[normalizeStartupLocale(locale)];
  const direction = normalizeStartupLocale(locale) === 'ar' ? 'rtl' : 'ltr';
  return `
      <div ${STARTUP_MARKER} role="progressbar" aria-label="${copy.label}" lang="${normalizeStartupLocale(locale)}" dir="${direction}" style="align-items:center;background:#f8fafc;display:flex;flex:1;flex-direction:column;justify-content:center;min-height:100%;padding:28px">
        <style>
          @keyframes rahal-startup-spin { to { transform: rotate(360deg); } }
          [${STARTUP_MARKER}] .rahal-startup-spinner {
            animation: rahal-startup-spin .8s linear infinite;
            border: 4px solid #cfe0fb;
            border-radius: 50%;
            border-top-color: #2563eb;
            height: 28px;
            width: 28px;
          }
        </style>
        <div class="rahal-startup-spinner" aria-hidden="true"></div>
        <strong lang="${normalizeStartupLocale(locale)}" dir="${direction}" style="color:#111827;font:700 18px/1.4 system-ui,sans-serif;margin-top:16px;text-align:center">${copy.label}</strong>
        <span lang="${normalizeStartupLocale(locale)}" dir="${direction}" style="color:#4b5563;font:400 14px/1.5 system-ui,sans-serif;margin-top:10px;text-align:center">${copy.message}</span>
      </div>`;
}

function injectWebStartupShell(html, locale = 'en') {
  if (html.includes(STARTUP_MARKER)) return html;
  if (!html.includes('<div id="root"></div>')) {
    throw new Error('Expo web export is missing the expected empty root element.');
  }
  return html.replace('<div id="root"></div>', `<div id="root">${startupShell(locale)}\n    </div>`);
}

module.exports = { STARTUP_MARKER, STARTUP_COPY, injectWebStartupShell, normalizeStartupLocale, startupShell };