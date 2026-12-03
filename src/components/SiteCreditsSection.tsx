import React from 'react';
import { Code2, ExternalLink, Palette } from 'lucide-react';
import { SiteCreditsSetting } from '../types';

interface SiteCreditsSectionProps {
  credits: SiteCreditsSetting;
  generalSecretaryPhoto?: string | null;
}

export default function SiteCreditsSection({
  credits,
  generalSecretaryPhoto
}: SiteCreditsSectionProps) {
  const developerPhotoSrc =
    credits.developerPhoto ||
    `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(
      credits.developerName || 'Tamim Iqbal'
    )}&backgroundColor=047857,0f172a`;

  const resolvedDesignerPhoto =
    credits.logoDesignerPhoto || generalSecretaryPhoto || null;
  const logoDesignerImageSrc = resolvedDesignerPhoto || '/assets/club-logo.png';
  const hasDesignerPortrait = Boolean(resolvedDesignerPhoto);

  return (
    <section
      aria-labelledby="site-credits-heading"
      className="w-full bg-white border border-slate-200/90 rounded-2xl shadow-xs divide-y divide-slate-100 text-left"
    >
      {/* Section Header */}
      <div className="px-6 py-5 sm:px-8 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2
            id="site-credits-heading"
            className="text-base sm:text-lg font-bold text-slate-900 tracking-tight"
          >
            {credits.sectionTitle || 'Platform & Visual Identity'}
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Official web development and club crest design credits for NGDC Science Club.
          </p>
        </div>
        <span className="text-xs font-medium text-emerald-700 shrink-0">
          NGDC Science Club
        </span>
      </div>

      {/* Two-Column Formal Credits Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-100">
        {/* Website Developer (Tamim Iqbal) */}
        <div className="p-6 sm:p-8 flex items-start gap-4 sm:gap-5">
          <div className="w-24 h-28 sm:w-28 sm:h-32 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
            <img
              src={developerPhotoSrc}
              alt={credits.developerName}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-top"
              onError={(e) => {
                const img = e.currentTarget;
                if (!img.dataset.fallbackApplied) {
                  img.dataset.fallbackApplied = '1';
                  img.src = `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(
                    credits.developerName || 'TI'
                  )}&backgroundColor=047857,0f172a`;
                }
              }}
            />
          </div>

          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700">
              <Code2 className="w-3.5 h-3.5 shrink-0" />
              <span>{credits.developerRole || 'Website Built By'}</span>
            </div>

            <h3 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight leading-snug break-words">
              {credits.developerName}
            </h3>

            {credits.developerSubtitle && (
              <p className="text-xs text-slate-600 leading-relaxed break-words">
                {credits.developerSubtitle}
              </p>
            )}

            {credits.developerPortfolioUrl && (
              <div className="pt-1">
                <a
                  href={credits.developerPortfolioUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:text-emerald-800 hover:underline transition-colors"
                >
                  <span>Visit Developer Portfolio</span>
                  <ExternalLink className="w-3 h-3 shrink-0" />
                </a>
              </div>
            )}
          </div>
        </div>

        {/* Club Logo Designer (Ahmed Al Alahi Shoccho - synced with General Secretary portrait) */}
        <div className="p-6 sm:p-8 flex items-start gap-4 sm:gap-5">
          <div
            className={`w-24 h-28 sm:w-28 sm:h-32 rounded-xl overflow-hidden border border-slate-200 shrink-0 flex items-center justify-center ${
              hasDesignerPortrait ? 'bg-slate-100' : 'bg-slate-50/90 p-2.5'
            }`}
          >
            <img
              src={logoDesignerImageSrc}
              alt={credits.logoDesignerName}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              className={
                hasDesignerPortrait
                  ? 'w-full h-full object-cover object-top'
                  : 'w-full h-full object-contain'
              }
              onError={(e) => {
                const img = e.currentTarget;
                if (!img.dataset.fallbackApplied) {
                  img.dataset.fallbackApplied = '1';
                  img.src = `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(
                    credits.logoDesignerName || 'AS'
                  )}&backgroundColor=047857,0f172a`;
                }
              }}
            />
          </div>

          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700">
              <Palette className="w-3.5 h-3.5 shrink-0" />
              <span>{credits.logoDesignerRole || 'Club Logo Designed By'}</span>
            </div>

            <h3 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight leading-snug break-words">
              {credits.logoDesignerName}
            </h3>

            {credits.logoDesignerSubtitle && (
              <p className="text-xs text-slate-600 leading-relaxed break-words">
                {credits.logoDesignerSubtitle}
              </p>
            )}

            <div className="pt-1 flex items-center gap-2 text-[11px] font-medium text-slate-600">
              <img
                src="/assets/club-logo.png"
                alt="Official NGDC Science Club Crest"
                className="w-5 h-5 object-contain shrink-0"
              />
              <span>Official NGDC Science Club Crest</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
