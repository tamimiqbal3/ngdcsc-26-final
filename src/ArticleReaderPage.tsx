import React, { useEffect, useState } from 'react';
import { ArrowLeft, AlertCircle } from 'lucide-react';
import { ClubArticle } from './types';
import { fetchArticlePdfSource } from './services/firebase';
import PdfInlineViewer from './components/PdfInlineViewer';
import DotLoader from './components/DotLoader';

interface ArticleReaderPageProps {
  article: ClubArticle | null;
  loading?: boolean;
  onBack: () => void;
}

export default function ArticleReaderPage({
  article,
  loading = false,
  onBack
}: ArticleReaderPageProps) {
  const [pdfSource, setPdfSource] = useState<string | null>(null);
  const [resolving, setResolving] = useState<boolean>(false);
  const [resolveFailed, setResolveFailed] = useState<boolean>(false);

  useEffect(() => {
    let cancelled = false;

    if (!article) {
      setPdfSource(null);
      setResolving(false);
      setResolveFailed(false);
      return;
    }

    const resolvePdf = async () => {
      setResolving(true);
      setResolveFailed(false);
      setPdfSource(null);
      try {
        const src = await fetchArticlePdfSource(article);
        if (!cancelled) {
          setPdfSource(src);
        }
      } catch {
        if (!cancelled) {
          setResolveFailed(true);
        }
      } finally {
        if (!cancelled) {
          setResolving(false);
        }
      }
    };

    resolvePdf();

    return () => {
      cancelled = true;
    };
  }, [article?.id, article?.sourceType, article?.fileUrl, article?.chunkCount]);

  return (
    <div className="w-full max-w-4xl mx-auto px-3 sm:px-6 pt-22 sm:pt-26 pb-10 relative z-10 formal-page-enter">
      <div className="mb-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900 text-xs font-medium border border-slate-200 shadow-2xs transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-emerald-600" />
          <span>Back</span>
        </button>
      </div>

      {loading || resolving ? (
        <div className="py-24 flex items-center justify-center">
          <DotLoader size="lg" color="emerald" />
        </div>
      ) : !article || resolveFailed || !pdfSource ? (
        <div className="py-20 flex items-center justify-center">
          <AlertCircle className="w-7 h-7 text-slate-400" />
        </div>
      ) : (
        <PdfInlineViewer fileUrl={pdfSource} bare={true} />
      )}
    </div>
  );
}
