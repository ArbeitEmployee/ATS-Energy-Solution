'use client';

import { useState, useEffect } from 'react';
import { getSetting } from '@/lib/api';
import { fallbackSocialMedia } from '@/lib/data';
import { normalizeWhatsAppUrl } from '@/lib/socialLinks';
import { SocialMediaLinks } from '@/types';
import { WhatsAppIcon } from '@/components/ui/SocialIcons';

export default function FloatingWhatsApp() {
  const [whatsappUrl, setWhatsappUrl] = useState<string>(() =>
    normalizeWhatsAppUrl(fallbackSocialMedia.whatsapp)
  );

  useEffect(() => {
    getSetting<SocialMediaLinks>('socials').then((data) => {
      if (data?.whatsapp) {
        const normalized = normalizeWhatsAppUrl(data.whatsapp);
        if (normalized) setWhatsappUrl(normalized);
      }
    });
  }, []);

  if (!whatsappUrl) return null;

  return (
    <a
      href={whatsappUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat on WhatsApp"
      title="Chat on WhatsApp"
      className="fixed bottom-5 right-5 sm:bottom-6 sm:right-6 z-40 w-13 h-13 sm:w-14 sm:h-14 rounded-full bg-[#25D366] hover:bg-[#1ebe5d] text-white shadow-lg hover:shadow-xl hover:scale-105 active:scale-95 transition-all duration-200 flex items-center justify-center"
    >
      <WhatsAppIcon className="w-6 h-6 sm:w-7 sm:h-7" />
    </a>
  );
}
