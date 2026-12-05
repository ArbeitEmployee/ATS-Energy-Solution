'use client';

import { useState, useEffect } from 'react';
import { Quote } from 'lucide-react';
import { fallbackPartnerReviews, fallbackKeyClients } from '@/lib/data';
import { getAllSettings } from '@/lib/api';
import { PartnerReview, KeyClient } from '@/types';

interface PartnerReviewsAndClientsProps {
  initialReviews?: PartnerReview[];
  initialClients?: KeyClient[];
}

export default function PartnerReviewsAndClients({
  initialReviews,
  initialClients,
}: PartnerReviewsAndClientsProps) {
  const [reviews, setReviews] = useState<PartnerReview[]>(
    initialReviews && initialReviews.length > 0 ? initialReviews : fallbackPartnerReviews
  );
  const [clients, setClients] = useState<KeyClient[]>(
    initialClients && initialClients.length > 0 ? initialClients : fallbackKeyClients
  );
  const [reviewPage, setReviewPage] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [failedClientLogos, setFailedClientLogos] = useState<Record<string, boolean>>({});

  const isValidImageSrc = (src?: string) =>
    Boolean(src && (src.startsWith('http://') || src.startsWith('https://') || src.startsWith('/') || src.startsWith('data:image/')));

  const REVIEWS_PER_PAGE = 8;
  const totalReviewPages = Math.max(1, Math.ceil(reviews.length / REVIEWS_PER_PAGE));

  useEffect(() => {
    if (reviewPage >= totalReviewPages) {
      setReviewPage(0);
    }
  }, [reviewPage, totalReviewPages]);

  useEffect(() => {
    if (totalReviewPages <= 1 || isPaused) return;
    const timer = setInterval(() => {
      setReviewPage((prev) => (prev + 1) % totalReviewPages);
    }, 5000);
    return () => clearInterval(timer);
  }, [totalReviewPages, isPaused]);

  const startIndex = (reviewPage % totalReviewPages) * REVIEWS_PER_PAGE;
  const visibleReviews = reviews.slice(startIndex, startIndex + REVIEWS_PER_PAGE);

  useEffect(() => {
    const fetchLatest = () => {
      getAllSettings().then((settings) => {
        if (Array.isArray(settings.partner_reviews) && settings.partner_reviews.length > 0) {
          setReviews(settings.partner_reviews);
        }
        if (Array.isArray(settings.key_clients) && settings.key_clients.length > 0) {
          setClients(settings.key_clients);
        }
      });
    };
    if (initialReviews && initialReviews.length > 0) setReviews(initialReviews);
    if (initialClients && initialClients.length > 0) setClients(initialClients);
    if (!initialReviews && !initialClients) fetchLatest();

    const onVisible = () => {
      if (document.visibilityState === 'visible') fetchLatest();
    };
    window.addEventListener('focus', onVisible);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.removeEventListener('focus', onVisible);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [initialReviews, initialClients]);

  // Duplicate logos for seamless infinite smooth scrolling
  const marqueeClients = [...clients, ...clients];

  return (
    <section className="py-20 bg-slate-50 border-b border-slate-200 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        
        {/* ========================================================
            PART 1: WHAT OUR PARTNERS SAY (TESTIMONIALS)
           ======================================================== */}
        <div className="text-center max-w-2xl mx-auto mb-14">
          <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            What Our Partners Say
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-2">
            Feedback from our valued distributors, project developers, and long-standing corporate partners.
          </p>
        </div>

        {/* Reviews Grid (8 cards per page, auto-rotates every 5s) */}
        <div
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          className="mb-20"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {visibleReviews.map((rev, idx) => {
              const imgKey = String(rev.id || rev._id || `${startIndex + idx}`);
              const showImage = isValidImageSrc(rev.image) && !failedImages[imgKey];

              return (
                <div
                  key={imgKey}
                  className="bg-white rounded-3xl border border-slate-200/90 p-7 min-h-[240px] flex flex-col justify-between shadow-sm hover:shadow-lg transition duration-300 relative group"
                >
                  <div className="absolute top-5 right-5 text-emerald-500/20 group-hover:text-emerald-500/40 transition">
                    <Quote className="w-8 h-8" />
                  </div>

                  <div>
                    {/* 5-Star Rating */}
                    <div className="flex items-center gap-1 text-amber-500 mb-4 text-xs">
                      {[...Array(rev.rating || 5)].map((_, i) => (
                        <span key={i}>★</span>
                      ))}
                    </div>

                    {/* Quote */}
                    <p className="text-xs sm:text-sm text-slate-700 leading-relaxed italic mb-6">
                      {rev.quote}
                    </p>
                  </div>

                  {/* Author Profile */}
                  <div className="flex items-center gap-3.5 pt-4 border-t border-slate-100 mt-auto">
                    <div className="w-14 h-14 rounded-full bg-slate-100 border-2 border-emerald-500/20 shadow-sm overflow-hidden flex items-center justify-center shrink-0 ring-2 ring-slate-100">
                      {showImage ? (
                        <img
                          src={rev.image}
                          alt={rev.author}
                          onError={() =>
                            setFailedImages((prev) => ({ ...prev, [imgKey]: true }))
                          }
                          className="w-full h-full object-cover object-center"
                        />
                      ) : (
                        <span className="font-extrabold text-base text-emerald-600 bg-emerald-50 w-full h-full flex items-center justify-center">
                          {rev.author.charAt(0).toUpperCase()}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-col min-w-0">
                      <span className="font-extrabold text-slate-900 text-sm sm:text-base leading-snug truncate" title={rev.author}>
                        {rev.author}
                      </span>
                      <span className="text-xs text-slate-500 font-medium truncate" title={rev.designation || 'Dealer / Partner'}>
                        {rev.designation || 'Dealer / Partner'}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {totalReviewPages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-8">
              {Array.from({ length: totalReviewPages }).map((_, pageIdx) => (
                <button
                  key={pageIdx}
                  type="button"
                  onClick={() => setReviewPage(pageIdx)}
                  aria-label={`Show partner reviews page ${pageIdx + 1}`}
                  className={`h-2.5 rounded-full transition-all duration-300 cursor-pointer ${
                    pageIdx === reviewPage
                      ? 'w-8 bg-emerald-600'
                      : 'w-2.5 bg-slate-300 hover:bg-slate-400'
                  }`}
                />
              ))}
            </div>
          )}
        </div>

        {/* ========================================================
            PART 2: OUR KEY CLIENTS (CONTINUOUS ULTRA-SMOOTH SLIDER)
           ======================================================== */}
        <div className="pt-10 border-t border-slate-200/80">
          <div className="text-center mb-10">
            <h3 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight uppercase">
              OUR KEY CLIENTS
            </h3>
          </div>

          {/* Smooth Continuous Marquee Container */}
          <div className="relative w-full overflow-hidden [mask-image:_linear-gradient(to_right,transparent_0,_black_64px,_black_calc(100%-64px),transparent_100%)]">
            <div className="animate-client-marquee flex items-center gap-6 sm:gap-8 py-2">
              {marqueeClients.map((cli, idx) => {
                const cliKey = String(cli.id || cli.name || idx);
                const showLogo = isValidImageSrc(cli.logo) && !failedClientLogos[cliKey];

                return (
                  <div
                    key={`${cli.id || cli.name}-${idx}`}
                    className="w-[18vw] min-w-[160px] max-w-[210px] h-20 shrink-0 flex items-center justify-center p-1 transition-transform duration-300 hover:scale-105 cursor-pointer"
                    title={cli.name}
                  >
                    {showLogo ? (
                      <img
                        src={cli.logo}
                        alt={cli.name}
                        onError={() =>
                          setFailedClientLogos((prev) => ({ ...prev, [cliKey]: true }))
                        }
                        className="max-h-14 sm:max-h-16 max-w-full object-contain filter drop-shadow-sm select-none"
                        loading="lazy"
                      />
                    ) : (
                      <div className="w-full h-14 rounded-xl border border-slate-200 bg-white px-3 flex items-center justify-center shadow-xs">
                        <span className="text-xs sm:text-sm font-bold text-slate-600 tracking-tight truncate">
                          {cli.name}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

      </div>
    </section>
  );
}
