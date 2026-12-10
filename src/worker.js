const json = (data, status = 200, extraHeaders = {}) =>
  Response.json(data, {
    status,
    headers: {
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
      ...extraHeaders,
    },
  });

function rateLimitKey(request) {
  return request.headers.get('cf-connecting-ip') || 'unknown-client';
}

async function enforceRateLimit(request, env) {
  if (!env.LIMIT) return false;
  const result = await env.LIMIT.limit({ key: rateLimitKey(request) });
  return !result.success;
}

function youtubeVideoId(raw) {
  let url;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }

  const host = url.hostname.toLowerCase().replace(/^www\./, '');
  let id = '';

  if (host === 'youtu.be') {
    id = url.pathname.split('/').filter(Boolean)[0] || '';
  } else if (host === 'youtube.com' || host === 'youtube-nocookie.com' || host.endsWith('.youtube.com') || host.endsWith('.youtube-nocookie.com')) {
    if (url.pathname === '/watch') {
      id = url.searchParams.get('v') || '';
    } else {
      const match = url.pathname.match(/^\/(?:shorts|live|embed)\/([A-Za-z0-9_-]{11})(?:\/|$)/);
      if (match) id = match[1];
    }
  }

  return /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
}

function allowedDestination(raw, allowedHosts) {
  let url;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }

  const host = url.hostname.toLowerCase();
  const isIpLiteral = host.startsWith('[') || /^(?:\d{1,3}\.){3}\d{1,3}$/.test(host);
  const isLocalName = host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local') || host.endsWith('.internal');

  if (
    url.protocol !== 'https:' ||
    url.port !== '' ||
    url.username ||
    url.password ||
    isIpLiteral ||
    isLocalName
  ) {
    return null;
  }

  return allowedHosts.has(host) ? url : null;
}

async function youtubeOembed(request, env) {
  if (await enforceRateLimit(request, env)) {
    return json({ error: 'Rate limit reached. Try again shortly.' }, 429);
  }

  const requestUrl = new URL(request.url);
  const suppliedUrl = requestUrl.searchParams.get('url');
  if (!suppliedUrl) return json({ error: 'Missing url parameter.' }, 400);

  const videoId = youtubeVideoId(suppliedUrl);
  if (!videoId) {
    return json({ error: 'Provide a valid YouTube video, Shorts, live, or youtu.be URL.' }, 400);
  }

  const canonicalUrl = `https://www.youtube.com/watch?v=${videoId}`;
  const endpoint = new URL('https://www.youtube.com/oembed');
  endpoint.searchParams.set('url', canonicalUrl);
  endpoint.searchParams.set('format', 'json');

  try {
    const upstream = await fetch(endpoint, {
      method: 'GET',
      headers: { accept: 'application/json' },
      redirect: 'error',
      cf: { cacheTtl: 3600, cacheEverything: true },
    });

    if (!upstream.ok) {
      return json(
        { error: 'YouTube did not return embed metadata for this video.', upstreamStatus: upstream.status },
        upstream.status === 404 ? 404 : 502,
      );
    }

    const data = await upstream.json();
    const thumbnailUrl = typeof data.thumbnail_url === 'string' && data.thumbnail_url.startsWith('https://i.ytimg.com/')
      ? data.thumbnail_url
      : null;

    return json({
      provider: 'YouTube',
      videoId,
      title: String(data.title || '').slice(0, 300),
      authorName: String(data.author_name || '').slice(0, 160),
      thumbnailUrl,
      embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}`,
    }, 200, { 'cache-control': 'public, max-age=300, s-maxage=3600' });
  } catch {
    return json({ error: 'Could not retrieve YouTube metadata.' }, 502);
  }
}

async function restrictedFetch(request, env) {
  if (request.method !== 'GET') return json({ error: 'GET only.' }, 405);
  if (!env.ACCESS_KEY || !env.LIMIT) {
    return json({ error: 'Restricted fetch is not configured. Set ACCESS_KEY and the LIMIT binding.' }, 503);
  }
  if (await enforceRateLimit(request, env)) {
    return json({ error: 'Rate limit reached. Try again shortly.' }, 429);
  }
  if (request.headers.get('authorization') !== `Bearer ${env.ACCESS_KEY}`) {
    return json({ error: 'Unauthorized.' }, 401);
  }

  const requestUrl = new URL(request.url);
  const allowedHosts = new Set(
    String(env.ALLOWED_HOSTS || '')
      .split(',')
      .map((host) => host.trim().toLowerCase())
      .filter(Boolean),
  );
  let destination = allowedDestination(requestUrl.searchParams.get('url') || '', allowedHosts);
  if (!destination) return json({ error: 'Destination is not on the exact-host allowlist.' }, 403);

  try {
    for (let redirectCount = 0; redirectCount < 4; redirectCount += 1) {
      const upstream = await fetch(destination, {
        method: 'GET',
        headers: { accept: 'text/html, text/plain, application/json;q=0.9' },
        redirect: 'manual',
        signal: AbortSignal.timeout(10000),
      });

      if (upstream.status >= 300 && upstream.status < 400) {
        const location = upstream.headers.get('location');
        if (!location) return json({ error: 'Upstream redirect did not include a location.' }, 502);
        destination = allowedDestination(new URL(location, destination).href, allowedHosts);
        if (!destination) return json({ error: 'Redirect destination is not on the exact-host allowlist.' }, 403);
        continue;
      }

      const contentType = upstream.headers.get('content-type') || 'application/octet-stream';
      if (!/^(text\/html|text\/plain|application\/json|application\/xhtml\+xml)(?:\s*;|$)/i.test(contentType)) {
        return json({ error: 'This restricted endpoint only serves HTML, plain text, or JSON.' }, 415);
      }

      // Read-only sandbox: scripts, forms, and top-level navigation remain disabled.
      return new Response(upstream.body, {
        status: upstream.status,
        headers: {
          'content-type': contentType,
          'content-security-policy': 'sandbox',
          'x-content-type-options': 'nosniff',
          'cache-control': 'no-store',
          'referrer-policy': 'no-referrer',
        },
      });
    }
    return json({ error: 'Too many redirects.' }, 502);
  } catch {
    return json({ error: 'The upstream site could not be fetched.' }, 502);
  }
}


const PUBLIC_DOMAIN_PATTERNS = [
  '*.com', '*.org', '*.net', '*.edu', '*.gov', '*.io', '*.co', '*.uk', '*.ca',
  '*.us', '*.de', '*.fr', '*.jp', '*.ru', '*.gg', '*.tv', '*.me', '*.info',
  '*.app', '*.dev', '*.ai', '*.xyz', '*.site', '*.online', '*.games', '*.tech',
  '*.cloud', '*.store', '*.blog', '*.news', '*.live', '*.club', '*.world', '*.pro',
  '*.agency', '*.media', '*.life', '*.space', '*.today', '*.digital', '*.fun',
  '*.biz', '*.au', '*.nz', '*.br', '*.es', '*.it', '*.nl', '*.zone',
];

function validateBrowserUrl(raw) {
  let url;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  const host = url.hostname.toLowerCase();
  const isIpLiteral = host.startsWith('[') || /^(?:\d{1,3}\.){3}\d{1,3}$/.test(host);
  const isLocalName = host === 'localhost' || host.endsWith('.localhost') ||
    host.endsWith('.local') || host.endsWith('.internal') || host.endsWith('.test') ||
    host.endsWith('.invalid') || !host.includes('.');
  if (url.protocol !== 'https:' || url.port || url.username || url.password || isIpLiteral || isLocalName) {
    return null;
  }
  url.hash = '';
  return url;
}


function base64url(bytes) {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64url(value) {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - value.length % 4) % 4);
  const binary = atob(padded);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

async function sessionSigningKey(env) {
  if (!env.UNRESTRICTED_BROWSER_PASSWORD) return null;
  return crypto.subtle.importKey(
    'raw', new TextEncoder().encode(env.UNRESTRICTED_BROWSER_PASSWORD),
    { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify'],
  );
}

async function makeUnrestrictedToken(env) {
  const key = await sessionSigningKey(env);
  if (!key) return null;
  const payload = base64url(new TextEncoder().encode(JSON.stringify({ exp: Date.now() + 8 * 60 * 60 * 1000 })));
  const signature = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload)));
  return `${payload}.${base64url(signature)}`;
}

async function hasUnrestrictedSession(request, env) {
  const key = await sessionSigningKey(env);
  if (!key) return false;
  const cookie = request.headers.get('cookie') || '';
  const token = cookie.split(';').map((part) => part.trim()).find((part) => part.startsWith('yaqub_unrestricted='))?.slice('yaqub_unrestricted='.length) || '';
  const [payload, signature, extra] = token.split('.');
  if (!payload || !signature || extra) return false;
  try {
    const valid = await crypto.subtle.verify('HMAC', key, fromBase64url(signature), new TextEncoder().encode(payload));
    if (!valid) return false;
    const data = JSON.parse(new TextDecoder().decode(fromBase64url(payload)));
    return Number.isFinite(data.exp) && data.exp > Date.now();
  } catch {
    return false;
  }
}

async function unrestrictedLogin(request, env) {
  if (request.method !== 'POST') return json({ error: 'POST only.' }, 405);
  if (!env.UNRESTRICTED_BROWSER_PASSWORD) return json({ error: 'Set the UNRESTRICTED_BROWSER_PASSWORD Worker secret first.' }, 503);
  if (await enforceRateLimit(request, env)) return json({ error: 'Too many attempts. Wait a minute and try again.' }, 429);
  let body;
  try { body = await request.json(); } catch { return json({ error: 'Invalid JSON body.' }, 400); }
  const supplied = typeof body?.password === 'string' ? body.password : '';
  if (supplied.length > 256 || supplied !== env.UNRESTRICTED_BROWSER_PASSWORD) {
    return json({ error: 'Incorrect password.' }, 401);
  }
  const token = await makeUnrestrictedToken(env);
  if (!token) return json({ error: 'Could not create a secure session.' }, 500);
  return json({ ok: true, expiresInSeconds: 28800 }, 200, {
    'set-cookie': `yaqub_unrestricted=${token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=28800`,
  });
}

async function unrestrictedStatus(request, env) {
  if (request.method !== 'GET') return json({ error: 'GET only.' }, 405);
  return json({ authenticated: await hasUnrestrictedSession(request, env) });
}

async function unrestrictedLogout() {
  return json({ ok: true }, 200, {
    'set-cookie': 'yaqub_unrestricted=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0',
  });
}

async function createRemoteBrowser(request, env) {
  if (!env.BROWSER) return json({ error: 'Cloudflare Browser Run is not configured on this Worker.' }, 503);
  if (!await hasUnrestrictedSession(request, env)) return json({ error: 'Sign in to the Unrestricted Browser tab first.' }, 401);
  if (!env.BROWSER_LIMIT) return json({ error: 'Add the BROWSER_LIMIT rate-limit binding in wrangler.jsonc.' }, 503);
  const limited = await env.BROWSER_LIMIT.limit({ key: rateLimitKey(request) });
  if (!limited.success) return json({ error: 'A cloud browser was launched recently. Wait a minute before starting another.' }, 429);

  if (request.method !== 'POST') return json({ error: 'POST only.' }, 405);
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Send a JSON body containing a url.' }, 400);
  }
  const destination = validateBrowserUrl(body?.url || '');
  if (!destination) return json({ error: 'Enter a valid public HTTPS website address.' }, 400);

  let session;
  try {
    session = await env.BROWSER.acquire({
      keepAlive: 300000,
      targets: true,
      liveViewUrlExpiresInMs: 300000,
      guardrails: {
        allowedDomains: PUBLIC_DOMAIN_PATTERNS,
        allowedDomainSets: ['common-cdns'],
      },
    });

    // Remove the unused blank page so the remote browser opens directly on the requested site.
    for (const target of session.targets || []) {
      if (target.type === 'page' && target.url === 'about:blank') {
        await env.BROWSER.devtools.closeTarget(session.sessionId, target.id);
      }
    }

    const target = await env.BROWSER.devtools.newTarget(session.sessionId, destination.href);
    if (!target?.id) throw new Error('Browser Run did not return a page target.');
    const liveView = await env.BROWSER.getLiveView(session.sessionId, {
      targetId: target.id,
      mode: 'full',
    });
    if (!liveView?.devtoolsFrontendUrl) throw new Error('Browser Run did not return a Live View URL.');

    return json({
      ok: true,
      sessionId: session.sessionId,
      targetId: target.id,
      liveViewUrl: liveView.devtoolsFrontendUrl,
      initialUrl: destination.href,
      keepAliveSeconds: 300,
      note: 'The Live View URL is a temporary access credential. Do not share it.'
    }, 200, { 'cache-control': 'no-store' });
  } catch (error) {
    if (session?.sessionId) {
      try { await env.BROWSER.closeSession(session.sessionId); } catch {}
    }
    const message = String(error?.message || 'Browser Run could not start.');
    return json({ error: message.slice(0, 240) }, 502);
  }
}

async function closeRemoteBrowser(request, env) {
  if (!env.BROWSER) return json({ error: 'Cloudflare Browser Run is not configured.' }, 503);
  if (!await hasUnrestrictedSession(request, env)) return json({ error: 'Sign in to the Unrestricted Browser tab first.' }, 401);
  if (request.method !== 'POST') return json({ error: 'POST only.' }, 405);
  let body;
  try { body = await request.json(); } catch { return json({ error: 'Invalid JSON body.' }, 400); }
  const sessionId = String(body?.sessionId || '');
  if (!/^[a-zA-Z0-9-]{16,80}$/.test(sessionId)) return json({ error: 'Invalid session ID.' }, 400);
  try {
    const result = await env.BROWSER.closeSession(sessionId);
    return json({ ok: true, result });
  } catch {
    return json({ error: 'Could not close the remote browser session.' }, 502);
  }
}

export default {
  async fetch(request, env) {
    const requestUrl = new URL(request.url);

    if (requestUrl.pathname === '/api/health') {
      return json({ ok: true, service: 'YAQUB Worker', proxyMode: 'restricted', youtubeMetadata: true });
    }

    if (requestUrl.pathname === '/api/youtube/oembed') {
      if (request.method !== 'GET') return json({ error: 'GET only.' }, 405);
      return youtubeOembed(request, env);
    }

    if (requestUrl.pathname === '/api/fetch') {
      return restrictedFetch(request, env);
    }

    if (requestUrl.pathname === '/api/unrestricted/login') {
      return unrestrictedLogin(request, env);
    }

    if (requestUrl.pathname === '/api/unrestricted/status') {
      return unrestrictedStatus(request, env);
    }

    if (requestUrl.pathname === '/api/unrestricted/logout') {
      if (request.method !== 'POST') return json({ error: 'POST only.' }, 405);
      return unrestrictedLogout();
    }

    if (requestUrl.pathname === '/api/browser/session') {
      return createRemoteBrowser(request, env);
    }

    if (requestUrl.pathname === '/api/browser/close') {
      return closeRemoteBrowser(request, env);
    }

    if (requestUrl.pathname.startsWith('/api/')) {
      return json({ error: 'API route not found.' }, 404);
    }

    return env.ASSETS.fetch(request);
  },
};
