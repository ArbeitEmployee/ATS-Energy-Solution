'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Sun } from 'lucide-react';
import { getSetting } from '@/lib/api';
import { SolarProject } from '@/types';

function getProjectImages(project: SolarProject): string[] {
  const list = Array.isArray(project.images) ? project.images.filter(Boolean) : [];
  if (list.length > 0) return list.slice(0, 3);
  return project.image ? [project.image] : [];
}

export default function SolarProjectsPage() {
  const [projects, setProjects] = useState<SolarProject[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadProjects = () => {
      getSetting<SolarProject[]>('solar_projects')
        .then((data) => {
          if (Array.isArray(data)) {
            setProjects(data);
          }
        })
        .finally(() => setLoading(false));
    };

    loadProjects();
    const onVisible = () => {
      if (document.visibilityState === 'visible') loadProjects();
    };
    window.addEventListener('focus', onVisible);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.removeEventListener('focus', onVisible);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  return (
    <div className="bg-[#FAF9F6] min-h-screen text-slate-900">
      {/* Corporate Hero Header (Matching About Us & Services) */}
      <section className="relative bg-[#053F33] overflow-hidden">
        <div className="absolute top-0 right-1/4 w-[420px] h-[420px] bg-emerald-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 right-10 w-80 h-80 bg-[#86B817]/15 rounded-full blur-3xl pointer-events-none" />
        <div
          className="absolute inset-0 opacity-[0.035] pointer-events-none"
          style={{
            backgroundImage: 'radial-gradient(circle at 1px 1px, #ffffff 1px, transparent 0)',
            backgroundSize: '28px 28px',
          }}
        />

        <div className="max-w-7xl mx-auto px-4 sm:px-8 relative z-10 py-8 sm:py-10">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="text-left space-y-3 max-w-2xl">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-300">
                <Link href="/" className="hover:text-emerald-300 transition">Home</Link>
                <span className="text-emerald-200/50">/</span>
                <span className="text-[#86B817] font-semibold">Solar Projects</span>
              </div>

              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-950/70 border border-emerald-400/30 text-emerald-300 text-xs font-semibold">
                <Sun className="w-3.5 h-3.5 text-[#86B817]" />
                <span>Renewable Energy Portfolio</span>
              </span>

              <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-white tracking-tight leading-tight">
                Solar Projects &amp; Installations
              </h1>

              <p className="text-xs sm:text-sm text-slate-200/90 leading-relaxed max-w-xl font-normal">
                Completed and ongoing solar energy installations across residential, commercial, and industrial sectors in Bangladesh.
              </p>
            </div>

            <div className="shrink-0 w-full max-w-[150px] sm:max-w-[180px] md:max-w-[200px] flex justify-center md:justify-end">
              <img
                src="/assets/images/intro/breadcrumb-thumb.png"
                alt="ATS Solar Projects"
                className="w-full h-auto drop-shadow-xl select-none pointer-events-none"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Editorial Showcase List */}
      <section className="py-10 sm:py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-8">
          {loading ? (
            <div className="space-y-16 animate-pulse">
              {Array.from({ length: 2 }).map((_, idx) => (
                <div key={idx} className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
                  <div className="lg:col-span-6 space-y-4">
                    <div className="h-8 w-3/4 bg-slate-200 rounded" />
                    <div className="h-4 w-full bg-slate-200 rounded" />
                    <div className="h-4 w-5/6 bg-slate-200 rounded" />
                  </div>
                  <div className="lg:col-span-6 h-80 bg-slate-200 rounded-sm" />
                </div>
              ))}
            </div>
          ) : projects.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-12 text-center max-w-lg mx-auto">
              <Sun className="w-10 h-10 text-emerald-600 mx-auto mb-3" />
              <h2 className="text-lg font-bold text-slate-900">No Solar Projects Added Yet</h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                Solar projects added from the Admin Dashboard will appear here automatically.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-200/80">
              {projects.map((project, idx) => {
                const imgs = getProjectImages(project);

                return (
                  <article
                    key={project.id || idx}
                    className="py-10 sm:py-14 first:pt-2 last:pb-4 space-y-6 sm:space-y-8"
                  >
                    {/* Title on Top, Description Directly Below */}
                    <div className="max-w-3xl space-y-3">
                      <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 leading-snug tracking-tight">
                        {project.title}
                      </h2>

                      <p className="text-sm sm:text-[15px] text-slate-600 leading-7 whitespace-pre-line">
                        {project.description}
                      </p>
                    </div>

                    {/* Zero-Padding Portfolio Image Gallery (Max 3 Images) */}
                    {imgs.length === 0 && (
                      <div className="aspect-[21/9] w-full bg-white border border-slate-200 rounded-2xl flex items-center justify-center text-slate-400">
                        <Sun className="w-10 h-10" />
                      </div>
                    )}

                    {imgs.length === 1 && (
                      <div className="aspect-[16/9] sm:aspect-[21/9] w-full rounded-2xl overflow-hidden border border-slate-200/90 shadow-sm group bg-white">
                        <img
                          src={imgs[0]}
                          alt={project.title}
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                          loading="lazy"
                        />
                      </div>
                    )}

                    {imgs.length === 2 && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
                        {imgs.map((imgUrl, imgIdx) => (
                          <div
                            key={imgIdx}
                            className="aspect-[16/10] w-full rounded-2xl overflow-hidden border border-slate-200/90 shadow-sm hover:shadow-md transition-shadow duration-300 group bg-white"
                          >
                            <img
                              src={imgUrl}
                              alt={`${project.title} view ${imgIdx + 1}`}
                              className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                              loading="lazy"
                            />
                          </div>
                        ))}
                      </div>
                    )}

                    {imgs.length >= 3 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
                        {imgs.slice(0, 3).map((imgUrl, imgIdx) => (
                          <div
                            key={imgIdx}
                            className="aspect-[4/3] w-full rounded-2xl overflow-hidden border border-slate-200/90 shadow-sm hover:shadow-md transition-shadow duration-300 group bg-white"
                          >
                            <img
                              src={imgUrl}
                              alt={`${project.title} view ${imgIdx + 1}`}
                              className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                              loading="lazy"
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
