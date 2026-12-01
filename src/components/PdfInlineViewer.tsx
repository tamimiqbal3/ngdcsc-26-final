import React, { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  FileText,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  AlertCircle,
  BookOpen
} from 'lucide-react';
import DotLoader from './DotLoader';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface PdfInlineViewerProps {
  fileUrl: string;
  fileName?: string | null;
  bare?: boolean;
}

async function dataUrlToUint8ArrayAsync(dataUrl: string): Promise<Uint8Array> {
  try {
    const resp = await fetch(dataUrl);
    const buf = await resp.arrayBuffer();
    return new Uint8Array(buf);
  } catch {
    const commaIndex = dataUrl.indexOf(',');
    if (commaIndex === -1) {
      throw new Error('Invalid PDF data URL');
    }
    const meta = dataUrl.slice(0, commaIndex);
    const rawBody = dataUrl.slice(commaIndex + 1);
    if (meta.includes(';base64')) {
      const binaryStr = window.atob(rawBody.replace(/\s/g, ''));
      const len = binaryStr.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = binaryStr.charCodeAt(i);
      }
      return bytes;
    }
    const decoded = decodeURIComponent(rawBody);
    const bytes = new Uint8Array(decoded.length);
    for (let i = 0; i < decoded.length; i++) {
      bytes[i] = decoded.charCodeAt(i);
    }
    return bytes;
  }
}

function extractGoogleDriveId(rawUrl: string): string | null {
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

function buildClientFallbackPreviewUrl(rawUrl: string): string {
  const driveId = extractGoogleDriveId(rawUrl);
  if (driveId) {
    return `https://drive.google.com/file/d/${encodeURIComponent(driveId)}/preview`;
  }
  return `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(rawUrl)}`;
}

export default function PdfInlineViewer({ fileUrl, fileName, bare = false }: PdfInlineViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const pagesHostRef = useRef<HTMLDivElement>(null);

  const [numPages, setNumPages] = useState<number>(0);
  const [renderedCount, setRenderedCount] = useState<number>(0);
  const [zoom, setZoom] = useState<number>(1);
  const [loadingDoc, setLoadingDoc] = useState<boolean>(true);
  const [renderingPages, setRenderingPages] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [iframeFallbackUrl, setIframeFallbackUrl] = useState<string | null>(null);
  const [containerWidth, setContainerWidth] = useState<number>(720);

  const pdfDocRef = useRef<pdfjsLib.PDFDocumentProxy | null>(null);

  // Track responsive container width cleanly
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateWidth = () => {
      const padding = bare ? 0 : 24;
      const next = Math.max(260, Math.floor(el.clientWidth - padding));
      setContainerWidth((prev) => (Math.abs(prev - next) > 8 ? next : prev));
    };

    updateWidth();

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(() => updateWidth());
      observer.observe(el);
      return () => observer.disconnect();
    }

    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, [bare]);

  // Load PDF document cleanly with instant Google Drive preview & async non-blocking decoding
  useEffect(() => {
    let cancelled = false;
    let loadingTask: pdfjsLib.PDFDocumentLoadingTask | null = null;

    const loadPdf = async () => {
      setLoadingDoc(true);
      setErrorMsg(null);
      setIframeFallbackUrl(null);
      setNumPages(0);
      setRenderedCount(0);

      if (pdfDocRef.current) {
        try {
          await pdfDocRef.current.cleanup();
        } catch {
          // ignore
        }
        pdfDocRef.current = null;
      }

      try {
        let sourceData: Uint8Array | null = null;

        if (fileUrl.startsWith('data:')) {
          sourceData = await dataUrlToUint8ArrayAsync(fileUrl);
        } else if (fileUrl.startsWith('http://') || fileUrl.startsWith('https://')) {
          // Google Drive links stream fastest directly via /preview without downloading the full PDF first
          const driveId = extractGoogleDriveId(fileUrl);
          if (driveId) {
            if (!cancelled) {
              setIframeFallbackUrl(
                `https://drive.google.com/file/d/${encodeURIComponent(driveId)}/preview`
              );
            }
            return;
          }

          try {
            const proxyResp = await fetch(`/api/pdf-proxy?url=${encodeURIComponent(fileUrl)}`);
            const ct = (proxyResp.headers.get('content-type') || '').toLowerCase();

            if (ct.includes('application/json')) {
              const jsonData: any = await proxyResp.json();
              if (!cancelled && jsonData?.fallbackPreviewUrl) {
                setIframeFallbackUrl(jsonData.fallbackPreviewUrl);
                return;
              }
            } else if (proxyResp.ok) {
              const buf = await proxyResp.arrayBuffer();
              sourceData = new Uint8Array(buf);
            }
          } catch {
            // Fall through to embedded preview fallback
          }

          if (!sourceData) {
            if (!cancelled) {
              setIframeFallbackUrl(buildClientFallbackPreviewUrl(fileUrl));
            }
            return;
          }
        } else {
          const resp = await fetch(fileUrl);
          if (!resp.ok) {
            throw new Error(`HTTP ${resp.status}`);
          }
          const buf = await resp.arrayBuffer();
          sourceData = new Uint8Array(buf);
        }

        if (cancelled || !sourceData) return;

        loadingTask = pdfjsLib.getDocument({ data: sourceData });
        const doc = await loadingTask.promise;
        if (cancelled) {
          await doc.cleanup();
          return;
        }
        pdfDocRef.current = doc;
        setNumPages(doc.numPages);
      } catch (err) {
        console.error('PDF inline load error:', err);
        if (!cancelled) {
          if (fileUrl.startsWith('http://') || fileUrl.startsWith('https://')) {
            setIframeFallbackUrl(buildClientFallbackPreviewUrl(fileUrl));
          } else {
            setErrorMsg('Unable to render this PDF directly on this browser.');
          }
        }
      } finally {
        if (!cancelled) {
          setLoadingDoc(false);
        }
      }
    };

    loadPdf();

    return () => {
      cancelled = true;
      if (loadingTask) {
        loadingTask.destroy().catch(() => {});
      }
      if (pdfDocRef.current) {
        pdfDocRef.current.cleanup().catch(() => {});
        pdfDocRef.current = null;
      }
    };
  }, [fileUrl]);

  // Progressive lazy page renderer: Pages 1-2 render immediately, rest render on scroll via IntersectionObserver
  useEffect(() => {
    const doc = pdfDocRef.current;
    const host = pagesHostRef.current;
    if (!doc || !host || numPages === 0) return;

    let cancelled = false;
    const activeTasks: Array<{ cancel: () => void }> = [];
    const renderedSet = new Set<number>();
    const renderingSet = new Set<number>();
    let observer: IntersectionObserver | null = null;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetWidth = Math.max(260, containerWidth);

    const renderPageIntoSlot = async (pageNum: number, canvas: HTMLCanvasElement) => {
      if (cancelled || renderedSet.has(pageNum) || renderingSet.has(pageNum)) return;
      renderingSet.add(pageNum);
      try {
        const page = await doc.getPage(pageNum);
        if (cancelled) return;

        const baseViewport = page.getViewport({ scale: 1 });
        const fitScale = (targetWidth / baseViewport.width) * zoom;
        const renderViewport = page.getViewport({ scale: fitScale * dpr });

        canvas.width = Math.floor(renderViewport.width);
        canvas.height = Math.floor(renderViewport.height);
        canvas.style.width = '100%';
        canvas.style.height = 'auto';
        canvas.style.display = 'block';

        const ctx = canvas.getContext('2d');
        if (ctx) {
          const task = page.render({
            canvasContext: ctx,
            viewport: renderViewport,
            canvas
          });
          activeTasks.push(task);
          await task.promise;
        }

        if (!cancelled) {
          renderedSet.add(pageNum);
          setRenderedCount((prev) => prev + 1);
        }
      } catch (renderErr: any) {
        if (renderErr?.name !== 'RenderingCancelledException') {
          console.warn(`Error rendering PDF page ${pageNum}:`, renderErr);
        }
      } finally {
        renderingSet.delete(pageNum);
      }
    };

    const initPages = async () => {
      setRenderingPages(true);
      setRenderedCount(0);
      host.innerHTML = '';

      // Estimate page height using Page 1 so placeholder skeletons prevent layout jumps
      let defaultAspect = 1.414;
      let defaultWidth = targetWidth * zoom;
      try {
        const firstPage = await doc.getPage(1);
        if (cancelled) return;
        const vp = firstPage.getViewport({ scale: 1 });
        defaultWidth = Math.floor(targetWidth * zoom);
        defaultAspect = vp.height / Math.max(1, vp.width);
      } catch {
        // fallback A4 ratio
      }

      const canvasList: Array<{ pageNum: number; card: HTMLDivElement; canvas: HTMLCanvasElement }> = [];

      for (let pageNum = 1; pageNum <= doc.numPages; pageNum++) {
        const pageCard = document.createElement('div');
        pageCard.className = bare
          ? 'bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden mx-auto'
          : 'bg-white rounded-xl border border-slate-200/90 shadow-sm overflow-hidden mx-auto transition-all';
        pageCard.style.width = `${defaultWidth}px`;
        pageCard.style.maxWidth = '100%';
        pageCard.dataset.pageNum = String(pageNum);

        if (!bare) {
          const pageHeader = document.createElement('div');
          pageHeader.className =
            'px-3 py-1.5 bg-slate-50 border-b border-slate-100 flex items-center justify-between text-[10px] font-bold text-slate-500 uppercase tracking-wider';
          pageHeader.textContent = `Page ${pageNum} of ${doc.numPages}`;
          pageCard.appendChild(pageHeader);
        }

        const canvas = document.createElement('canvas');
        canvas.style.width = '100%';
        canvas.style.display = 'block';
        canvas.style.aspectRatio = `1 / ${defaultAspect.toFixed(4)}`;
        canvas.className = 'bg-slate-50';
        pageCard.appendChild(canvas);

        host.appendChild(pageCard);
        canvasList.push({ pageNum, card: pageCard, canvas });
      }

      // Immediately render first 2 pages for fast initial reading
      const eagerCount = Math.min(2, canvasList.length);
      for (let i = 0; i < eagerCount; i++) {
        if (cancelled) break;
        await renderPageIntoSlot(canvasList[i].pageNum, canvasList[i].canvas);
      }

      if (!cancelled) {
        setRenderingPages(false);
      }

      if (cancelled || canvasList.length <= eagerCount) return;

      if (typeof IntersectionObserver !== 'undefined') {
        const slotMap = new Map<Element, { pageNum: number; canvas: HTMLCanvasElement }>();
        observer = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting && !cancelled) {
                const slot = slotMap.get(entry.target);
                if (slot) {
                  observer?.unobserve(entry.target);
                  void renderPageIntoSlot(slot.pageNum, slot.canvas);
                }
              }
            });
          },
          { rootMargin: '700px 0px' }
        );

        for (let i = eagerCount; i < canvasList.length; i++) {
          const item = canvasList[i];
          slotMap.set(item.card, { pageNum: item.pageNum, canvas: item.canvas });
          observer.observe(item.card);
        }
      } else {
        for (let i = eagerCount; i < canvasList.length; i++) {
          if (cancelled) break;
          await renderPageIntoSlot(canvasList[i].pageNum, canvasList[i].canvas);
        }
      }
    };

    initPages();

    return () => {
      cancelled = true;
      if (observer) observer.disconnect();
      activeTasks.forEach((t) => {
        try {
          t.cancel();
        } catch {
          // ignore
        }
      });
    };
  }, [numPages, containerWidth, zoom, bare]);

  if (bare) {
    return (
      <div ref={containerRef} className="w-full space-y-4">
        {(loadingDoc || (!iframeFallbackUrl && !errorMsg && renderingPages && renderedCount === 0)) && (
          <div className="py-20 flex items-center justify-center">
            <DotLoader size="md" color="emerald" />
          </div>
        )}

        {iframeFallbackUrl && !loadingDoc && (
          <iframe
            src={iframeFallbackUrl}
            title="Document"
            className="w-full h-[82vh] min-h-[540px] rounded-xl border border-slate-200 bg-white shadow-xs"
            allow="autoplay"
          />
        )}

        {errorMsg && !loadingDoc && !iframeFallbackUrl && (
          <div className="py-12 flex items-center justify-center">
            <AlertCircle className="w-6 h-6 text-rose-500" />
          </div>
        )}

        {!loadingDoc && !errorMsg && !iframeFallbackUrl && (
          <div ref={pagesHostRef} className="space-y-4" />
        )}
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="rounded-2xl border border-slate-200 bg-slate-100/80 overflow-hidden shadow-inner"
    >
      {/* Clean Reader Control Bar */}
      <div className="px-3.5 sm:px-4 py-2.5 bg-white border-b border-slate-200 flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 shrink-0">
            <BookOpen className="w-3.5 h-3.5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-slate-900 truncate flex items-center gap-1.5">
              <span>{fileName || 'Attached Notice PDF'}</span>
            </p>
            <p className="text-[10px] font-semibold text-emerald-700">
              {loadingDoc
                ? 'Preparing document reader...'
                : numPages > 0
                ? `${numPages} ${numPages === 1 ? 'Page' : 'Pages'} • Reading directly on page`
                : 'Inline PDF Reader'}
            </p>
          </div>
        </div>

        {/* Zoom Controls */}
        {numPages > 0 && !errorMsg && !iframeFallbackUrl && (
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200/80 shrink-0">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.75, +(z - 0.15).toFixed(2)))}
              disabled={zoom <= 0.75}
              title="Zoom out"
              className="p-1.5 rounded-lg hover:bg-white text-slate-700 disabled:opacity-40 transition-colors cursor-pointer"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="px-2 text-[11px] font-mono font-bold text-slate-700 min-w-[46px] text-center">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(2, +(z + 0.15).toFixed(2)))}
              disabled={zoom >= 2}
              title="Zoom in"
              className="p-1.5 rounded-lg hover:bg-white text-slate-700 disabled:opacity-40 transition-colors cursor-pointer"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            {zoom !== 1 && (
              <button
                type="button"
                onClick={() => setZoom(1)}
                title="Reset zoom"
                className="p-1.5 rounded-lg hover:bg-white text-slate-600 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Document Reading Surface */}
      <div className="p-3 sm:p-4 max-h-[75vh] overflow-y-auto overflow-x-auto space-y-4">
        {loadingDoc && (
          <div className="py-16 flex flex-col items-center justify-center text-center">
            <DotLoader size="md" color="emerald" className="mb-3" />
            <p className="text-xs font-bold text-slate-700">Loading PDF for inline reading...</p>
            <p className="text-[11px] text-slate-500 mt-0.5">No download required</p>
          </div>
        )}

        {iframeFallbackUrl && !loadingDoc && (
          <iframe
            src={iframeFallbackUrl}
            title={fileName || 'Document Viewer'}
            className="w-full h-[68vh] min-h-[460px] rounded-xl border border-slate-200 bg-white"
            allow="autoplay"
          />
        )}

        {errorMsg && !iframeFallbackUrl && (
          <div className="p-6 rounded-xl bg-white border border-rose-200 text-center space-y-2.5">
            <AlertCircle className="w-6 h-6 text-rose-500 mx-auto" />
            <p className="text-xs font-bold text-slate-800">{errorMsg}</p>
            <a
              href={fileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Open PDF in Browser Tab</span>
            </a>
          </div>
        )}

        {!loadingDoc && !errorMsg && !iframeFallbackUrl && (
          <>
            {renderingPages && renderedCount === 0 && (
              <div className="py-12 flex flex-col items-center justify-center text-center">
                <DotLoader size="md" color="emerald" className="mb-2.5" />
                <p className="text-xs font-semibold text-slate-600">Rendering PDF pages...</p>
              </div>
            )}
            <div ref={pagesHostRef} className="space-y-4" />
          </>
        )}
      </div>
    </div>
  );
}
