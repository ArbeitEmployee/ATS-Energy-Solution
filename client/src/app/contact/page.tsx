'use client';

import { useState, useEffect } from 'react';
import { MapPin, Phone, Mail, Clock, Send, CheckCircle2, ExternalLink } from 'lucide-react';
import { submitInquiry, getSetting } from '@/lib/api';

const DEFAULT_CONTACT_INFO = {
  address: 'Sonali Neer, Holding-615/9/1, Bosila Road, Mohammadpur, Dhaka-1207, Bangladesh',
  phone: '+880 1848-160565 / +880 1711-703541',
  hotline: '+880 1848 160565',
  email: 'info@atsenergybd.com',
  hours: 'Saturday - Thursday: 9:00 AM – 7:00 PM',
  mapUrl: 'https://maps.app.goo.gl/dC2Uj7MDrC3J3BtXA?g_st=aw',
  mapEmbedUrl: 'https://maps.google.com/maps?q=ATS+Energy+solutions,+Sonali+Neer,+Bosila+Rd,+Dhaka&t=&z=16&ie=UTF8&iwloc=&output=embed'
};

export default function ContactPage() {
  const [contactInfo, setContactInfo] = useState(DEFAULT_CONTACT_INFO);

  useEffect(() => {
    getSetting<typeof DEFAULT_CONTACT_INFO>('contact_info').then((data) => {
      if (data) {
        setContactInfo({ ...DEFAULT_CONTACT_INFO, ...data });
      }
    });
  }, []);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    company: '',
    productOfInterest: '',
    message: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await submitInquiry(formData);
      setSubmitted(true);
      setFormData({
        name: '',
        email: '',
        phone: '',
        company: '',
        productOfInterest: '',
        message: ''
      });
    } catch {
      alert('Failed to submit inquiry. Please try again or call our hotline.');
    } finally {
      setSubmitting(false);
    }
  };

  const encodedMapAddress = encodeURIComponent(contactInfo.address);

  return (
    <div className="bg-slate-50 min-h-screen text-slate-800">
      {/* Page Header */}
      <section className="bg-gradient-to-b from-slate-100/80 to-white border-b border-slate-200 py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-8">
          <div className="max-w-2xl mx-auto text-center">
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-slate-900 tracking-tight">
              Contact Us
            </h1>
            <div className="w-12 h-1 bg-emerald-700 mx-auto my-4 rounded-full" />
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Reach out for institutional quotations, dealer partnerships, and certified electrical &amp; solar engineering support.
            </p>
          </div>
        </div>
      </section>

      {/* Main Content: Contact Details + Inquiry Form */}
      <section className="py-10 sm:py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            {/* Left Column: Corporate Contact Directory */}
            <div className="lg:col-span-5 space-y-6">
              <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
                <div className="p-5 sm:p-6 flex items-start gap-4">
                  <div className="w-10 h-10 rounded-lg bg-slate-100 text-emerald-700 flex items-center justify-center shrink-0">
                    <Phone className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Hotline &amp; Phone
                    </p>
                    <a
                      href={`tel:${contactInfo.hotline.replace(/\s+/g, '')}`}
                      className="mt-1 block text-base font-bold text-slate-900 hover:text-emerald-700 transition"
                    >
                      {contactInfo.hotline}
                    </a>
                    {contactInfo.phone && contactInfo.phone !== contactInfo.hotline && (
                      <p className="mt-0.5 text-xs text-slate-600">
                        {contactInfo.phone}
                      </p>
                    )}
                  </div>
                </div>

                <div className="p-5 sm:p-6 flex items-start gap-4">
                  <div className="w-10 h-10 rounded-lg bg-slate-100 text-emerald-700 flex items-center justify-center shrink-0">
                    <Mail className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Email
                    </p>
                    <a
                      href={`mailto:${contactInfo.email}`}
                      className="mt-1 block text-base font-bold text-slate-900 hover:text-emerald-700 transition truncate"
                    >
                      {contactInfo.email}
                    </a>
                  </div>
                </div>

                <div className="p-5 sm:p-6 flex items-start gap-4">
                  <div className="w-10 h-10 rounded-lg bg-slate-100 text-emerald-700 flex items-center justify-center shrink-0">
                    <MapPin className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Office Address
                    </p>
                    <p className="mt-1 text-sm font-semibold text-slate-900 leading-relaxed">
                      {contactInfo.address}
                    </p>
                  </div>
                </div>

                <div className="p-5 sm:p-6 flex items-start gap-4">
                  <div className="w-10 h-10 rounded-lg bg-slate-100 text-emerald-700 flex items-center justify-center shrink-0">
                    <Clock className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Business Hours
                    </p>
                    <p className="mt-1 text-sm font-semibold text-slate-900">
                      {contactInfo.hours}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Corporate Inquiry Form */}
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 lg:p-10">
              <div className="pb-5 mb-6 border-b border-slate-200">
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                  Send an Inquiry
                </h2>
                <p className="mt-1 text-xs sm:text-sm text-slate-500">
                  Fill out the form below and our team will respond within one business day.
                </p>
              </div>

              {submitted ? (
                <div className="py-10 text-center space-y-4">
                  <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
                  <h3 className="text-xl font-bold text-slate-900">Thank You</h3>
                  <p className="text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
                    Your inquiry has been received. Our team will get back to you shortly.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubmitted(false)}
                    className="mt-2 px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-semibold transition cursor-pointer"
                  >
                    Send Another Message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Full Name <span className="text-rose-600">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Enter your name"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm placeholder:text-slate-400 focus:outline-none focus:border-emerald-700 focus:ring-1 focus:ring-emerald-700 transition"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Email Address <span className="text-rose-600">*</span>
                      </label>
                      <input
                        type="email"
                        required
                        placeholder="you@company.com"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm placeholder:text-slate-400 focus:outline-none focus:border-emerald-700 focus:ring-1 focus:ring-emerald-700 transition"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Phone Number <span className="text-rose-600">*</span>
                      </label>
                      <input
                        type="tel"
                        required
                        placeholder="+880 1XXX-XXXXXX"
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm placeholder:text-slate-400 focus:outline-none focus:border-emerald-700 focus:ring-1 focus:ring-emerald-700 transition"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Company / Organization
                      </label>
                      <input
                        type="text"
                        placeholder="Optional"
                        value={formData.company}
                        onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm placeholder:text-slate-400 focus:outline-none focus:border-emerald-700 focus:ring-1 focus:ring-emerald-700 transition"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Product or Service of Interest
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Solar System, LED Lights, Cables, Dealership"
                      value={formData.productOfInterest}
                      onChange={(e) => setFormData({ ...formData, productOfInterest: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm placeholder:text-slate-400 focus:outline-none focus:border-emerald-700 focus:ring-1 focus:ring-emerald-700 transition"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Message <span className="text-rose-600">*</span>
                    </label>
                    <textarea
                      required
                      rows={4}
                      placeholder="Write your requirements or inquiry details..."
                      value={formData.message}
                      onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm placeholder:text-slate-400 focus:outline-none focus:border-emerald-700 focus:ring-1 focus:ring-emerald-700 transition resize-none"
                    />
                  </div>

                  <div className="pt-1">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex items-center justify-center gap-2 px-7 py-3 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-sm font-semibold transition cursor-pointer"
                    >
                      <Send className="w-4 h-4" />
                      <span>{submitting ? 'Sending...' : 'Send Message'}</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Location Map */}
      <section className="pb-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              Our Office Location
            </h2>
            {contactInfo.mapUrl && (
              <a
                href={contactInfo.mapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:text-emerald-800 hover:underline"
              >
                <span>Open in Google Maps</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden h-[300px] sm:h-[400px] lg:h-[440px]">
            <iframe
              title="ATS Energy Official Location Map"
              width="100%"
              height="100%"
              style={{ border: 0 }}
              loading="lazy"
              allowFullScreen
              referrerPolicy="no-referrer-when-downgrade"
              src={contactInfo.mapEmbedUrl || `https://maps.google.com/maps?q=${encodedMapAddress}&t=&z=16&ie=UTF8&iwloc=&output=embed`}
            />
          </div>
        </div>
      </section>
    </div>
  );
}
