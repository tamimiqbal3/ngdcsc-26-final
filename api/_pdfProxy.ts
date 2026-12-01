import net from 'node:net';

export interface ProxyRequestLike {
  method?: string;
  url?: string;
  query?: Record<string, string | string[] | undefined>;
}

export interface ProxyResponseLike {
  setHeader: (name: string, value: string) => void;
  status: (code: number) => ProxyResponseLike;
  send?: (body: any) => void;
  end?: (body?: any) => void;
  json?: (body: any) => void;
}

const MAX_PDF_BYTES = 20 * 1024 * 1024; // 20 MB upper guard

function sendJson(res: ProxyResponseLike, statusCode: number, payload: Record<string, any>) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  const target = res.status(statusCode);
  if (typeof target.json === 'function') {
    target.json(payload);
  } else if (typeof target.send === 'function') {
    target.send(JSON.stringify(payload));
  } else if (typeof target.end === 'function') {
    target.end(JSON.stringify(payload));
  }
}

function sendBinary(res: ProxyResponseLike, statusCode: number, buf: Buffer) {
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Length', String(buf.length));
  res.setHeader('Cache-Control', 'public, max-age=1800, s-maxage=3600');
  const target = res.status(statusCode);
  if (typeof target.send === 'function') {
    target.send(buf);
  } else if (typeof target.end === 'function') {
    target.end(buf);
  }
}

function isPrivateOrBlockedHost(hostname: string): boolean {
  const lower = hostname.toLowerCase().trim();
  if (!lower) return true;
  if (
    lower === 'localhost' ||
    lower === '0.0.0.0' ||
    lower === '::1' ||
    lower === '[::1]' ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal') ||
    lower.endsWith('.localhost')
  ) {
    return true;
  }

  const stripped = lower.replace(/^\[|\]$/g, '');
  const ipVer = net.isIP(stripped);
  if (ipVer === 4) {
    const parts = stripped.split('.').map(Number);
    if (parts[0] === 10) return true;
    if (parts[0] === 127) return true;
    if (parts[0] === 0) return true;
    if (parts[0] === 169 && parts[1] === 254) return true;
    if (parts[0] === 192 && parts[1] === 168) return true;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
    if (parts[0] === 100 && parts[1] >= 64 && parts[1] <= 127) return true;
  } else if (ipVer === 6) {
    if (
      stripped === '::1' ||
      stripped.startsWith('fc') ||
      stripped.startsWith('fd') ||
      stripped.startsWith('fe80')
    ) {
      return true;
    }
  }
  return false;
}

export function extractGoogleDriveFileId(rawUrl: string): string | null {
  try {
    const u = new URL(rawUrl);
    if (!u.hostname.toLowerCase().includes('drive.google.com')) return null;

    const pathMatch = u.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
    if (pathMatch?.[1]) return pathMatch[1];

    const idParam = u.searchParams.get('id');
    if (idParam && /^[a-zA-Z0-9_-]{10,}$/.test(idParam)) return idParam;
  } catch {
    return null;
  }
  return null;
}

function normalizeRemotePdfUrl(rawUrl: string): {
  fetchUrl: string;
  fallbackPreviewUrl: string;
} {
  const driveId = extractGoogleDriveFileId(rawUrl);
  if (driveId) {
    return {
      fetchUrl: `https://drive.google.com/uc?export=download&id=${encodeURIComponent(driveId)}`,
      fallbackPreviewUrl: `https://drive.google.com/file/d/${encodeURIComponent(driveId)}/preview`
    };
  }

  try {
    const u = new URL(rawUrl);
    if (u.hostname.toLowerCase().includes('dropbox.com')) {
      u.searchParams.set('dl', '1');
      return {
        fetchUrl: u.toString(),
        fallbackPreviewUrl: `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(rawUrl)}`
      };
    }
  } catch {
    // ignore
  }

  return {
    fetchUrl: rawUrl,
    fallbackPreviewUrl: `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(rawUrl)}`
  };
}

function getQueryUrl(req: ProxyRequestLike): string {
  const qVal = req.query?.url;
  if (typeof qVal === 'string') return qVal.trim();
  if (Array.isArray(qVal) && qVal[0]) return String(qVal[0]).trim();
  if (req.url) {
    try {
      const parsed = new URL(req.url, 'http://localhost');
      return (parsed.searchParams.get('url') || '').trim();
    } catch {
      return '';
    }
  }
  return '';
}

function looksLikePdfBytes(buf: Buffer, contentType: string): boolean {
  const ct = contentType.toLowerCase();
  if (buf.length >= 5 && buf.subarray(0, 5).toString('ascii') === '%PDF-') {
    return true;
  }
  // Sometimes leading whitespace or BOM precedes %PDF-
  const head = buf.subarray(0, 64).toString('latin1');
  if (head.includes('%PDF-')) return true;
  if (ct.includes('application/pdf')) return !head.toLowerCase().includes('<html');
  return false;
}

export async function handlePdfProxy(req: ProxyRequestLike, res: ProxyResponseLike) {
  if (req.method && req.method !== 'GET') {
    return sendJson(res, 405, { error: 'Method not allowed' });
  }

  const rawUrl = getQueryUrl(req);
  if (!rawUrl) {
    return sendJson(res, 400, { error: 'Missing url query parameter' });
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return sendJson(res, 400, { error: 'Invalid URL' });
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return sendJson(res, 400, { error: 'Only HTTP/HTTPS URLs are supported' });
  }

  if (isPrivateOrBlockedHost(parsed.hostname)) {
    return sendJson(res, 403, { error: 'Blocked host' });
  }

  const { fetchUrl, fallbackPreviewUrl } = normalizeRemotePdfUrl(rawUrl);

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 12000);

  try {
    const upstream = await fetch(fetchUrl, {
      method: 'GET',
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        Accept: 'application/pdf,application/octet-stream,*/*;q=0.8',
        'User-Agent': 'NGDC-Science-Club-Reader/1.0'
      }
    });

    // Re-check final redirected URL hostname against SSRF rules
    if (upstream.url) {
      try {
        const finalUrl = new URL(upstream.url);
        if (
          (finalUrl.protocol !== 'http:' && finalUrl.protocol !== 'https:') ||
          isPrivateOrBlockedHost(finalUrl.hostname)
        ) {
          return sendJson(res, 403, { error: 'Blocked redirect destination' });
        }
      } catch {
        // ignore parse failure
      }
    }

    if (!upstream.ok) {
      return sendJson(res, 200, {
        fallbackPreviewUrl,
        originalUrl: rawUrl
      });
    }

    const contentLength = Number(upstream.headers.get('content-length') || 0);
    if (contentLength > MAX_PDF_BYTES) {
      return sendJson(res, 200, {
        fallbackPreviewUrl,
        originalUrl: rawUrl
      });
    }

    const arrBuf = await upstream.arrayBuffer();
    if (arrBuf.byteLength === 0 || arrBuf.byteLength > MAX_PDF_BYTES) {
      return sendJson(res, 200, {
        fallbackPreviewUrl,
        originalUrl: rawUrl
      });
    }

    const buffer = Buffer.from(arrBuf);
    const contentType = upstream.headers.get('content-type') || '';

    if (looksLikePdfBytes(buffer, contentType)) {
      return sendBinary(res, 200, buffer);
    }

    // HTML wrapper (e.g. Google Drive large-file interstitial or external viewer page)
    return sendJson(res, 200, {
      fallbackPreviewUrl,
      originalUrl: rawUrl
    });
  } catch {
    return sendJson(res, 200, {
      fallbackPreviewUrl,
      originalUrl: rawUrl
    });
  } finally {
    clearTimeout(timeoutId);
  }
}
