'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Category } from '@/types';
import { getCategories } from '@/lib/api';
import { resolveCategoryImage } from '@/lib/categoryAssets';

interface HomeCategoriesSectionProps {
  initialCategories: Category[];
}

export default function HomeCategoriesSection({ initialCategories }: HomeCategoriesSectionProps) {
  const [categories, setCategories] = useState<Category[]>(initialCategories);

  useEffect(() => {
    setCategories(initialCategories);
  }, [initialCategories]);

  useEffect(() => {
    const syncLatest = () => {
      if (document.visibilityState === 'visible') {
        getCategories().then((latest) => {
          if (Array.isArray(latest) && latest.length > 0) setCategories(latest);
        });
      }
    };
    window.addEventListener('focus', syncLatest);
    document.addEventListener('visibilitychange', syncLatest);
    return () => {
      window.removeEventListener('focus', syncLatest);
      document.removeEventListener('visibilitychange', syncLatest);
    };
  }, []);

  // Show only 5 categories in a single clean row
  const displayCategories = categories.slice(0, 5);

  return (
    <section className="py-8 sm:py-14 bg-white border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        
        {/* Section Heading (View All Products removed as requested) */}
        <div className="mb-8">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Our Main Categories
          </h2>
        </div>

        {/* 1 Serial Row - Exactly 5 Categories (Seamless & Clean) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4 lg:gap-6">
          {displayCategories.map((cat, idx) => {
            const targetUrl = `/products?category=${encodeURIComponent(cat.slug || cat.name)}`;
            const imageSrc = resolveCategoryImage(cat);

            return (
              <Link
                key={cat.id || cat.slug || idx}
                href={targetUrl}
                className="group flex flex-col items-center text-center cursor-pointer p-1"
              >
                {/* Seamless Container: completely blends with the background */}
                <div className="w-full max-w-[144px] aspect-square sm:w-40 sm:h-40 sm:max-w-none lg:w-44 lg:h-44 flex items-center justify-center p-2 mb-3 bg-transparent">
                  <img
                    src={imageSrc}
                    alt={cat.name}
                    className="max-w-full max-h-full object-contain group-hover:scale-105 transition-transform duration-300"
                    loading="lazy"
                  />
                </div>

                {/* Category Title Only */}
                <h3 className="text-xs sm:text-sm font-bold text-slate-900 group-hover:text-emerald-600 transition tracking-tight line-clamp-2">
                  {cat.name}
                </h3>
              </Link>
            );
          })}
        </div>

      </div>
    </section>
  );
}
