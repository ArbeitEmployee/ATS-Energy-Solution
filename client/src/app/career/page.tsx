'use client';

import { useState, useEffect, useRef, useMemo } from 'react';
import {
  Upload,
  FileText,
  CheckCircle2,
  AlertCircle,
  X,
  Send,
  ArrowDown,
  MapPin,
  Mail,
  Phone
} from 'lucide-react';
import { fallbackCareerContent } from '@/lib/data';
import { getSetting, getCareerJobs, submitCareerApplication } from '@/lib/api';
import { CareerCMSContent, JobPosting } from '@/types';
import CareerHero3D from '@/components/career/CareerHero3D';

const ALLOWED_RESUME_EXTENSIONS = ['.pdf', '.doc', '.docx'];
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10MB

function formatFileSize(bytes: number): string {
  if (bytes >= 1048576) return `${(bytes / 1048576).toFixed(2)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function hasValidExtension(fileName: string, allowed: string[]): boolean {
  const lower = fileName.toLowerCase();
  return allowed.some((ext) => lower.endsWith(ext));
}

export default function CareerPage() {
  const [cms, setCms] = useState<CareerCMSContent>(fallbackCareerContent);
  const [jobs, setJobs] = useState<JobPosting[]>([]);

  // Application Form State
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [selectedJobId, setSelectedJobId] = useState<string>('');
  const [jobType, setJobType] = useState<string>('');
  const [coverLetter, setCoverLetter] = useState('');
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [isDraggingResume, setIsDraggingResume] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const resumeInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    getSetting<CareerCMSContent>('career').then((data) => {
      if (data && data.heroTitle) {
        setCms({ ...fallbackCareerContent, ...data });
      }
    });
    getCareerJobs(false).then((data) => {
      if (Array.isArray(data) && data.length > 0) {
        setJobs(data);
      }
    });
  }, []);

  const jobTypeOptions = useMemo(() => {
    const options: Array<{ label: string; value: string; jobId?: string }> = [];
    jobs.forEach((j) => {
      options.push({
        label: `${j.title} (${j.department})`,
        value: `${j.title} — ${j.department}`,
        jobId: j._id ? j._id : undefined
      });
    });
    (cms.jobTypes || []).forEach((t) => {
      if (!options.some((o) => o.value.toLowerCase() === t.toLowerCase())) {
        options.push({ label: t, value: t });
      }
    });
    return options;
  }, [jobs, cms.jobTypes]);

  const handleResumeSelection = (file: File | undefined) => {
    if (!file) return;
    if (!hasValidExtension(file.name, ALLOWED_RESUME_EXTENSIONS)) {
      setFeedback({ type: 'error', message: 'CV/Resume must be a PDF, DOC, or DOCX file.' });
      return;
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      setFeedback({ type: 'error', message: 'CV/Resume file size must not exceed 10MB.' });
      return;
    }
    setFeedback(null);
    setResumeFile(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!fullName.trim() || !email.trim() || !phone.trim()) {
      setFeedback({ type: 'error', message: 'Please fill in your full name, email address, and phone number.' });
      return;
    }
    if (!jobType) {
      setFeedback({ type: 'error', message: 'Please select a position or job category.' });
      return;
    }
    if (!resumeFile) {
      setFeedback({ type: 'error', message: 'Please attach your CV / Resume (PDF, DOC, or DOCX).' });
      return;
    }

    const formData = new FormData();
    formData.append('fullName', fullName.trim());
    formData.append('email', email.trim());
    formData.append('phone', phone.trim());
    formData.append('jobType', jobType);
    if (selectedJobId) formData.append('jobId', selectedJobId);
    formData.append('coverLetter', coverLetter.trim());
    formData.append('resume', resumeFile);

    try {
      setSubmitting(true);
      const res = await submitCareerApplication(formData);
      if (res?.success) {
        setFeedback({
          type: 'success',
          message: res.message || 'Your application and documents have been uploaded and submitted successfully!'
        });
        setFullName('');
        setEmail('');
        setPhone('');
        setJobType('');
        setSelectedJobId('');
        setCoverLetter('');
        setResumeFile(null);
        if (resumeInputRef.current) resumeInputRef.current.value = '';
      } else {
        setFeedback({ type: 'error', message: res?.message || 'Submission failed. Please try again.' });
      }
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: err?.response?.data?.message || 'An error occurred while uploading your documents. Please try again.'
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-slate-50 min-h-screen">
      {/* 1. HERO SECTION — ONLY TITLE, DESCRIPTION & BUTTON ON THE RIGHT SIDE */}
      <section className="relative bg-[#053F33] overflow-hidden">
        <div
          className="absolute inset-0 opacity-[0.04] pointer-events-none"
          style={{
            backgroundImage: 'radial-gradient(circle at 1px 1px, #ffffff 1px, transparent 0)',
            backgroundSize: '28px 28px'
          }}
        />
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-16 sm:py-22 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5">
              {cms.heroImage ? (
                <img
                  src={cms.heroImage}
                  alt={cms.heroTitle}
                  className="w-full h-60 sm:h-64 object-cover rounded-xl border border-white/15"
                />
              ) : (
                <CareerHero3D />
              )}
            </div>

            <div className="lg:col-span-7 lg:pl-8 space-y-4 text-left lg:text-right">
              <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold text-white tracking-tight leading-[1.16]">
                {cms.heroTitle}
              </h1>

              <p className="text-sm sm:text-base text-slate-200/90 leading-relaxed max-w-xl lg:ml-auto">
                {cms.heroSubtitle}
              </p>

              <div className="pt-2 flex lg:justify-end">
                <a
                  href="#cv-application-form"
                  className="inline-flex items-center gap-2 bg-[#86B817] hover:bg-[#76a313] text-slate-950 font-bold px-6 py-3 rounded-lg text-sm transition"
                >
                  <span>Drop Your CV</span>
                  <ArrowDown className="w-4 h-4" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. SIMPLE SPLIT HR & CULTURE SECTION (DISTINCT FROM REFERENCE) */}
      <section className="py-12 sm:py-16 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-start">
            <div className="lg:col-span-5 space-y-3">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 leading-tight">
                {cms.hrFrameworkTitle}
              </h2>
              {cms.hrFrameworkText && (
                <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                  {cms.hrFrameworkText}
                </p>
              )}
              {cms.benefitsText && (
                <p className="text-xs sm:text-sm text-emerald-800 font-medium pt-1">
                  {cms.benefitsText}
                </p>
              )}
            </div>

            <div className="lg:col-span-7 divide-y divide-slate-200 border-t border-b border-slate-200">
              {(cms.hrPillars || []).slice(0, 3).map((pillar, idx) => (
                <div key={pillar.id || idx} className="py-4 flex items-baseline gap-5">
                  <span className="text-xs font-extrabold text-emerald-700 tracking-wider shrink-0">
                    0{idx + 1}
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">{pillar.title}</h3>
                    <p className="text-xs sm:text-sm text-slate-600 mt-0.5 leading-relaxed">
                      {pillar.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 3. FLAT APPLICATION FORM SECTION (NO CARD WRAPPER) */}
      <section id="cv-application-form" className="py-12 sm:py-16 bg-slate-50 scroll-mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
            {/* Left Info Column */}
            <div className="lg:col-span-4 space-y-5">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-emerald-700 mb-1.5">
                  Online Application
                </p>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                  {cms.applicationTitle}
                </h2>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                  {cms.applicationSubtitle}
                </p>
              </div>

              <div className="border-t border-slate-200 pt-5 space-y-3 text-xs text-slate-600">
                <div className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  <span>Sonali Neer, Holding-615/9/1, Bosila Road, Mohammadpur, Dhaka-1207</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Phone className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>+880 1848-160565 / +880 1711-703541</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Mail className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>info@atsenergybd.com</span>
                </div>
              </div>
            </div>

            {/* Right Flat Form Column */}
            <div className="lg:col-span-8">
              <form onSubmit={handleSubmit} className="space-y-5">
                {feedback && (
                  <div
                    className={`p-4 rounded-lg border flex items-start gap-3 text-sm ${
                      feedback.type === 'success'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : 'bg-red-50 border-red-200 text-red-800'
                    }`}
                  >
                    {feedback.type === 'success' ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                    )}
                    <div className="font-medium">{feedback.message}</div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="fullName" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Full Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="fullName"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Md. Tariqul Islam"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#053F33] focus:outline-none focus:ring-1 focus:ring-[#053F33]"
                    />
                  </div>

                  <div>
                    <label htmlFor="email" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Email Address <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#053F33] focus:outline-none focus:ring-1 focus:ring-[#053F33]"
                    />
                  </div>

                  <div>
                    <label htmlFor="phone" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Phone Number <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="phone"
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+880 1XXX-XXXXXX"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#053F33] focus:outline-none focus:ring-1 focus:ring-[#053F33]"
                    />
                  </div>

                  <div>
                    <label htmlFor="jobType" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Job Type / Department <span className="text-red-500">*</span>
                    </label>
                    <select
                      id="jobType"
                      required
                      value={jobType}
                      onChange={(e) => {
                        const val = e.target.value;
                        setJobType(val);
                        const matched = jobTypeOptions.find((o) => o.value === val);
                        setSelectedJobId(matched?.jobId || '');
                      }}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#053F33] focus:outline-none focus:ring-1 focus:ring-[#053F33]"
                    >
                      <option value="">Select one</option>
                      {jobTypeOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="coverLetter" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Cover Letter
                  </label>
                  <textarea
                    id="coverLetter"
                    rows={4}
                    value={coverLetter}
                    onChange={(e) => setCoverLetter(e.target.value)}
                    placeholder="Write a short note about your experience and interest..."
                    className="w-full rounded-lg border border-slate-300 bg-white p-3.5 text-sm text-slate-900 focus:border-[#053F33] focus:outline-none focus:ring-1 focus:ring-[#053F33]"
                  />
                </div>

                {/* Primary CV/Resume Upload */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Attach CV / Resume (PDF, DOC, DOCX — Max 10MB) <span className="text-red-500">*</span>
                  </label>
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDraggingResume(true);
                    }}
                    onDragLeave={() => setIsDraggingResume(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setIsDraggingResume(false);
                      handleResumeSelection(e.dataTransfer.files?.[0]);
                    }}
                    className={`flex items-center justify-between gap-3 rounded-lg border bg-white px-4 py-3 transition ${
                      isDraggingResume
                        ? 'border-[#053F33] ring-1 ring-[#053F33]'
                        : 'border-dashed border-slate-300 hover:border-emerald-500'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FileText className="w-4 h-4 text-emerald-700 shrink-0" />
                      {resumeFile ? (
                        <span className="text-sm font-medium text-slate-900 truncate">
                          {resumeFile.name} ({formatFileSize(resumeFile.size)})
                        </span>
                      ) : (
                        <span className="text-sm text-slate-500">Click or drag your CV/Resume here</span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {resumeFile && (
                        <button
                          type="button"
                          onClick={() => {
                            setResumeFile(null);
                            if (resumeInputRef.current) resumeInputRef.current.value = '';
                          }}
                          className="p-1.5 text-slate-400 hover:text-red-600 transition cursor-pointer"
                          title="Remove file"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => resumeInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 rounded-md bg-slate-100 hover:bg-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-800 transition cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>Browse</span>
                      </button>
                    </div>

                    <input
                      ref={resumeInputRef}
                      type="file"
                      accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                      onChange={(e) => handleResumeSelection(e.target.files?.[0])}
                      className="sr-only"
                    />
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center justify-center gap-2 bg-[#053F33] hover:bg-emerald-800 disabled:opacity-60 text-white font-bold px-7 py-3 rounded-lg text-sm transition cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    <span>{submitting ? 'Uploading & Submitting...' : 'Submit Application'}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
