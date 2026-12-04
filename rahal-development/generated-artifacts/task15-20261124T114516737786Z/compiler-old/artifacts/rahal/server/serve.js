/**
 * Standalone production server for Expo static builds.
 *
 * Serves the output of build.js (static-build/) with two special routes:
 * - GET / or /manifest with expo-platform header → platform manifest JSON
 * - GET / without expo-platform → exported web application
 * - GET /install → native Expo installation landing page
 * Everything else falls through to static web files with an SPA fallback.
 *
 * Zero external dependencies — uses only Node.js built-ins (http, fs, path).
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const { injectWebStartupShell, normalizeStartupLocale } = require('../scripts/webStartupShell');

// Keep the output directory independent of every request.  In particular, do
// not use a request path to construct the root used by the file resolver.
const STATIC_ROOT = path.resolve(__dirname, '..', 'static-build');
const TEMPLATE_PATH = path.resolve(__dirname, 'templates', 'landing-page.html');
const BASE_PATH = (process.env.BASE_PATH || '/').replace(/\/+$/, '');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.map': 'application/json',
};

function getAppName() {
  try {
    const appJsonPath = path.resolve(__dirname, '..', 'app.json');
    const appJson = JSON.parse(fs.readFileSync(appJsonPath, 'utf-8'));
    return typeof appJson.expo?.name === 'string'
      ? appJson.expo.name
      : 'App Landing Page';
  } catch {
    return 'App Landing Page';
  }
}

function escapeHtml(value) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function toScriptString(value) {
  return JSON.stringify(value)
    .replaceAll('<', '\\u003c')
    .replaceAll('>', '\\u003e')
    .replaceAll('&', '\\u0026');
}

const LOCALES = new Set(['en', 'ar', 'tr']);

function localeFromValue(value) {
  const candidate = String(value || '').trim().toLowerCase().split(/[-_]/)[0];
  return LOCALES.has(candidate) ? candidate : null;
}

function parseCookie(header) {
  return String(header || '').split(';').reduce((cookies, part) => {
    const separator = part.indexOf('=');
    if (separator > 0) cookies[part.slice(0, separator).trim()] = part.slice(separator + 1).trim();
    return cookies;
  }, {});
}

function negotiateLocale(req, url) {
  const requested = localeFromValue(url?.searchParams.get('lang')) ||
    localeFromValue(url?.searchParams.get('locale'));
  const persisted = localeFromValue(parseCookie(req.headers.cookie).rahal_locale);
  if (requested) return { locale: requested, persist: requested !== persisted };
  if (persisted) return { locale: persisted, persist: false };
  const accepted = String(req.headers['accept-language'] || '')
    .split(',')
    .map((part) => ({ tag: part.split(';')[0], quality: Number((part.match(/q=([0-9.]+)/) || [])[1] || 1) }))
    .sort((a, b) => b.quality - a.quality);
  for (const item of accepted) {
    const locale = localeFromValue(item.tag);
    if (locale) return { locale, persist: true };
  }
  return { locale: 'en', persist: false };
}

const LANDING_COPY = {
  en: { subtitle: 'Preview this app on your phone', loading: 'Opening in Expo Go...', download: 'Download Expo Go', downloadDescription: 'Install Expo Go on your phone to preview the app.', scan: 'Scan QR Code', scanDescription: "Use your phone's camera or Expo Go", open: 'Open in Expo Go' },
  ar: { subtitle: 'عاين هذا التطبيق على هاتفك', loading: 'جارٍ الفتح في Expo Go...', download: 'نزّل Expo Go', downloadDescription: 'ثبّت Expo Go على هاتفك لمعاينة التطبيق.', scan: 'امسح رمز QR', scanDescription: 'استخدم كاميرا هاتفك أو Expo Go', open: 'فتح في Expo Go' },
  tr: { subtitle: 'Bu uygulamayı telefonunuzda önizleyin', loading: 'Expo Go açılıyor...', download: 'Expo Go uygulamasını indirin', downloadDescription: 'Uygulamayı önizlemek için telefonunuza Expo Go yükleyin.', scan: 'QR Kodunu Tarayın', scanDescription: 'Telefonunuzun kamerasını veya Expo Go uygulamasını kullanın', open: 'Expo Go ile Aç' },
};

function isContained(root, candidate) {
  const relative = path.relative(root, candidate);
  return (
    relative === '' ||
    (relative !== '..' &&
      !relative.startsWith(`..${path.sep}`) &&
      !path.isAbsolute(relative))
  );
}

/**
 * Decode a URL pathname completely before it is used as a filesystem path.
 * Repeated decoding prevents encoded traversal such as %252e%252e from being
 * treated differently by a later path normalization step.
 */
function canonicalizeUrlPath(urlPath) {
  let decoded = urlPath;

  if (typeof decoded !== 'string' || decoded.includes('\0')) {
    return { ok: false, status: 400, reason: 'invalid URL path' };
  }

  // A URL can contain more than one encoded layer.  The limit prevents an
  // untrusted value from causing unbounded work, while still handling normal
  // nested encoding.
  for (let attempts = 0; attempts < 8; attempts += 1) {
    let next;
    try {
      next = decodeURIComponent(decoded);
    } catch {
      return { ok: false, status: 400, reason: 'malformed URL encoding' };
    }

    if (next === decoded) {
      break;
    }
    decoded = next;
  }

  if (decoded.includes('\0')) {
    return { ok: false, status: 400, reason: 'invalid URL path' };
  }

  // Treat both slash styles as separators.  This keeps the check correct on
  // Windows as well as on POSIX and rejects traversal before path resolution.
  const segments = decoded.split(/[\\/]/);
  if (segments.some((segment) => segment === '..')) {
    return { ok: false, status: 403, reason: 'path traversal' };
  }

  return { ok: true, path: decoded.replaceAll('\\', '/') };
}

function createStaticResolver(staticRoot) {
  // Resolve the configured root once at startup.  All request paths are
  // resolved relative to this immutable canonical directory.
  const root = fs.realpathSync(path.resolve(staticRoot));
  const canonicalRoot = root;

  return {
    root,
    canonicalRoot,
    resolve(urlPath) {
      const canonical = canonicalizeUrlPath(urlPath);
      if (!canonical.ok) {
        return canonical;
      }

      // Prefixing with "." prevents a leading slash in the URL from causing
      // path.resolve to discard the immutable output root.
      const candidate = path.resolve(root, `.${canonical.path}`);
      if (!isContained(root, candidate)) {
        return { ok: false, status: 403, reason: 'path traversal' };
      }

      // Resolve symlinks before any stat/read.  A symlink in the build output
      // must not turn a lexically-contained path into an outside file.
      try {
        const realPath = fs.realpathSync(candidate);
        if (!isContained(canonicalRoot, realPath)) {
          return { ok: false, status: 403, reason: 'path traversal' };
        }
        return { ok: true, path: realPath };
      } catch (error) {
        if (error.code === 'ENOENT' || error.code === 'ENOTDIR') {
          // Keep the lexically checked path so callers can use the SPA
          // fallback for a missing route.
          return { ok: true, path: candidate };
        }
        return { ok: false, status: 404, reason: 'file unavailable' };
      }
    },
  };
}

function getContainedFile(resolver, resolution) {
  if (!resolution.ok || !isContained(resolver.canonicalRoot, resolution.path)) {
    return { ok: false, status: 403 };
  }

  let stat;
  try {
    stat = fs.statSync(resolution.path);
  } catch (error) {
    if (error.code === 'ENOENT' || error.code === 'ENOTDIR') {
      return { ok: false, missing: true };
    }
    return { ok: false, status: 404 };
  }

  if (!stat.isFile()) {
    return { ok: false, missing: true };
  }

  // Check again immediately before reading.  This also makes the containment
  // invariant explicit for static-analysis tools.
  if (!isContained(resolver.canonicalRoot, resolution.path)) {
    return { ok: false, status: 403 };
  }

  return { ok: true, path: resolution.path };
}

function readContainedFile(resolver, filePath, encoding) {
  if (!isContained(resolver.canonicalRoot, filePath)) {
    return null;
  }

  let descriptor;
  try {
    // Containment is checked above and the descriptor is used only after it.
    descriptor = fs.openSync(filePath, 'r'); // nosemgrep: javascript.express.file.fs-express.fs-express
    const descriptorStat = fs.fstatSync(descriptor);
    if (!descriptorStat.isFile()) {
      return null;
    }
    // Read from the already-open descriptor, never from the request-derived
    // string path. This prevents a second path resolution after containment.
    // nosemgrep: javascript.express.file.fs-express.fs-express
    const content = fs.readFileSync(descriptor);
    return encoding ? content.toString(encoding) : content;
  } catch {
    return null;
  } finally {
    if (descriptor !== undefined) {
      fs.closeSync(descriptor);
    }
  }
}

function serveManifest(platform, res, resolver) {
  const resolution = resolver.resolve(`/${platform}/manifest.json`);
  const file = resolution.ok ? getContainedFile(resolver, resolution) : resolution;

  if (!file.ok) {
    res.writeHead(file.status || 404, { 'content-type': 'application/json' });
    res.end(
      JSON.stringify({ error: `Manifest not found for platform: ${platform}` }),
    );
    return;
  }

  if (!isContained(resolver.canonicalRoot, file.path)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  const manifest = readContainedFile(resolver, file.path, 'utf-8');
  if (manifest === null) {
    res.writeHead(404, { 'content-type': 'application/json' });
    res.end(
      JSON.stringify({ error: `Manifest not found for platform: ${platform}` }),
    );
    return;
  }
  res.writeHead(200, {
    'content-type': 'application/json',
    'expo-protocol-version': '1',
    'expo-sfv-version': '0',
  });
  res.end(manifest);
}

function serveLandingPage(
  req,
  res,
  landingPageTemplate,
  appName,
  configuredBasePath,
  locale = 'en',
  persistLocale = false,
) {
  const forwardedProto = req.headers['x-forwarded-proto'];
  const protocol = forwardedProto || 'https';
  const host = req.headers['x-forwarded-host'] || req.headers['host'];
  const baseUrl = `${protocol}://${host}`;
  const expsUrl = `exps://${host}${configuredBasePath}`;

  const copy = LANDING_COPY[normalizeStartupLocale(locale)];
  const html = landingPageTemplate
    .replace('<html>', `<html lang="${locale}" dir="${locale === 'ar' ? 'rtl' : 'ltr'}">`)
    .replace(/BASE_URL_PLACEHOLDER/g, baseUrl)
    .replace(/EXPS_URL_ATTRIBUTE_PLACEHOLDER/g, escapeHtml(expsUrl))
    .replace(/EXPS_URL_JSON_PLACEHOLDER/g, toScriptString(expsUrl))
    .replace(/APP_NAME_PLACEHOLDER/g, escapeHtml(appName));
  const localized = html
    .replaceAll('LANDING_SUBTITLE_PLACEHOLDER', copy.subtitle)
    .replaceAll('LANDING_LOADING_PLACEHOLDER', copy.loading)
    .replaceAll('LANDING_DOWNLOAD_PLACEHOLDER', copy.download)
    .replaceAll('LANDING_DOWNLOAD_DESCRIPTION_PLACEHOLDER', copy.downloadDescription)
    .replaceAll('LANDING_SCAN_PLACEHOLDER', copy.scan)
    .replaceAll('LANDING_SCAN_DESCRIPTION_PLACEHOLDER', copy.scanDescription)
    .replaceAll('LANDING_OPEN_PLACEHOLDER', copy.open);

  const headers = { 'content-type': 'text/html; charset=utf-8', 'content-language': locale, vary: 'Accept-Language, Cookie' };
  if (persistLocale) headers['set-cookie'] = [`rahal_locale=${locale}; Path=/; Max-Age=31536000; SameSite=Lax`];
  res.writeHead(200, headers);
  res.end(localized);
}

function serveStaticFile(urlPath, res, resolver, locale = 'en', persistLocale = false) {
  const resolution = resolver.resolve(urlPath);
  if (!resolution.ok) {
    res.writeHead(resolution.status);
    res.end(resolution.status === 403 ? 'Forbidden' : 'Bad Request');
    return;
  }

  let file = getContainedFile(resolver, resolution);
  if (!file.ok && file.missing) {
    // SPA fallback is deliberately a fixed, known file.  Never append a
    // request-controlled path or use a directory supplied by the request.
    const fallback = resolver.resolve('/index.html');
    if (fallback.ok) {
      file = getContainedFile(resolver, fallback);
    }
  }

  if (!file.ok) {
    res.writeHead(file.status || 404);
    res.end(file.status === 403 ? 'Forbidden' : 'Not Found');
    return;
  }

  if (!isContained(resolver.canonicalRoot, file.path)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  const ext = path.extname(file.path).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  let content = readContainedFile(resolver, file.path);
  if (content === null) {
    res.writeHead(404);
    res.end('Not Found');
    return;
  }
  if (ext === '.html' && path.basename(file.path) === 'index.html') {
    let html = content.toString('utf8');
    html = html.replace(/<html(?![^>]*\blang=)/i, `<html lang="${locale}" dir="${locale === 'ar' ? 'rtl' : 'ltr'}"`);
    content = Buffer.from(injectWebStartupShell(html, locale));
  }
  const headers = { 'content-type': contentType, ...(ext === '.html' ? { 'content-language': locale } : {}) };
  if (persistLocale && ext === '.html') {
    headers['set-cookie'] = [`rahal_locale=${locale}; Path=/; Max-Age=31536000; SameSite=Lax`];
  }
  res.writeHead(200, headers);
  res.end(content);
}

function redirectPublicCredential(urlPath, res) {
  // Keep links issued by older app builds working after the app moved to the
  // root artifact path. Public HTML is owned by the API so it can apply the
  // same privacy and expiry checks as direct API requests.
  const passport = urlPath.match(/^\/passport\/(RAHAL-PASSPORT-[A-Za-z0-9_-]{43})$/);
  if (passport) {
    res.writeHead(302, { Location: `/api/passport/${passport[1]}/page` });
    res.end();
    return true;
  }
  const sale = urlPath.match(/^\/(?:sale|sale-listings)\/(RAHAL-SALE-[A-Za-z0-9_-]{43})$/);
  if (sale) {
    res.writeHead(302, { Location: `/api/sale/${sale[1]}/page` });
    res.end();
    return true;
  }
  return false;
}

function createServer(options = {}) {
  const resolver = createStaticResolver(STATIC_ROOT);
  const landingPageTemplate =
    options.landingPageTemplate || fs.readFileSync(TEMPLATE_PATH, 'utf-8');
  const appName = options.appName || getAppName();
  const configuredBasePath = options.basePath ?? BASE_PATH;

  return http.createServer((req, res) => {
    let url;
    try {
      url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    } catch {
      res.writeHead(400);
      res.end('Bad Request');
      return;
    }

    // URL normalizes literal dot segments.  Validate the raw request path
    // first so /../secret is rejected rather than silently becoming /secret.
    const rawPath = (req.url || '/').startsWith('/')
      ? (req.url || '/').split('?')[0]
      : url.pathname;
    const decodedPath = canonicalizeUrlPath(rawPath);
    if (!decodedPath.ok) {
      res.writeHead(decodedPath.status);
      res.end(decodedPath.status === 403 ? 'Forbidden' : 'Bad Request');
      return;
    }

    let pathname = decodedPath.path;
    if (
      configuredBasePath &&
      (pathname === configuredBasePath ||
        pathname.startsWith(`${configuredBasePath}/`))
    ) {
      pathname = pathname.slice(configuredBasePath.length) || '/';
    }

    if (redirectPublicCredential(pathname, res)) {
      return;
    }

    if (pathname === '/status') {
      res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
      res.end('{"status":"ok"}');
      return;
    }

    if (pathname === '/' || pathname === '/manifest') {
      const platform = req.headers['expo-platform'];
      if (platform === 'ios' || platform === 'android') {
        return serveManifest(platform, res, resolver);
      }
    }

    if (pathname === '/install') {
      const negotiated = negotiateLocale(req, url);
      return serveLandingPage(
        req,
        res,
        landingPageTemplate,
        appName,
        configuredBasePath,
        negotiated.locale,
        negotiated.persist,
      );
    }

    const negotiated = negotiateLocale(req, url);
    serveStaticFile(
      pathname === '/' ? '/index.html' : pathname,
      res,
      resolver,
      negotiated.locale,
      negotiated.persist,
    );
  });
}

if (require.main === module) {
  const port = parseInt(process.env.PORT || '3000', 10);
  const server = createServer();
  server.listen(port, '0.0.0.0', () => {
    console.log(`Serving static Expo build on port ${port}`);
  });
}

module.exports = {
  BASE_PATH,
  STATIC_ROOT,
  canonicalizeUrlPath,
  createServer,
  createStaticResolver,
  isContained,
  negotiateLocale,
  localeFromValue,
  serveStaticFile,
};
