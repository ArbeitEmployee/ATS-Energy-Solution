'use client';

import { useState, useEffect, useMemo } from 'react';
import {
  Briefcase,
  FileText,
  Users,
  Plus,
  Trash2,
  Save,
  Upload,
  CheckCircle2,
  X,
  Download,
  Eye,
  Search
} from 'lucide-react';
import { CareerCMSContent, CareerApplication } from '@/types';
import { fallbackCareerContent } from '@/lib/data';
import {
  getSetting,
  updateSetting,
  uploadImage,
  getCareerApplications,
  updateCareerApplicationStatus,
  deleteCareerApplication,
  fetchCareerResumeBlob
} from '@/lib/api';

type SubTab = 'applications' | 'cms';
type StatusFilter = 'all' | CareerApplication['status'];

export default function CareerAdminTab() {
  const [subTab, setSubTab] = useState<SubTab>('applications');
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // CMS State
  const [cms, setCms] = useState<CareerCMSContent>(fallbackCareerContent);
  const [savingCms, setSavingCms] = useState(false);
  const [uploadingHero, setUploadingHero] = useState(false);
  const [newJobTypeText, setNewJobTypeText] = useState('');

  // Applications State
  const [applications, setApplications] = useState<CareerApplication[]>([]);
  const [loadingApps, setLoadingApps] = useState(false);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeDocAction, setActiveDocAction] = useState<string | null>(null);

  const notify = (type: 'success' | 'error', text: string) => {
    setStatusMsg({ type, text });
    setTimeout(() => setStatusMsg(null), 4000);
  };

  const loadAll = async () => {
    setLoadingApps(true);
    try {
      const [cmsData, appsData] = await Promise.all([
        getSetting<CareerCMSContent>('career'),
        getCareerApplications()
      ]);
      if (cmsData && cmsData.heroTitle) {
        setCms({ ...fallbackCareerContent, ...cmsData });
      }
      setApplications(Array.isArray(appsData) ? appsData : []);
    } finally {
      setLoadingApps(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const statusCounts = useMemo(() => {
    const counts = { all: applications.length, new: 0, reviewed: 0, shortlisted: 0, rejected: 0 };
    applications.forEach((a) => {
      if (a.status in counts) {
        counts[a.status]++;
      }
    });
    return counts;
  }, [applications]);

  const filteredApplications = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return applications.filter((app) => {
      const matchesStatus = statusFilter === 'all' || app.status === statusFilter;
      if (!matchesStatus) return false;
      if (!q) return true;
      return (
        app.fullName?.toLowerCase().includes(q) ||
        app.email?.toLowerCase().includes(q) ||
        app.phone?.toLowerCase().includes(q) ||
        app.jobType?.toLowerCase().includes(q)
      );
    });
  }, [applications, statusFilter, searchQuery]);

  const handleSaveCms = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSavingCms(true);
      await updateSetting('career', cms);
      notify('success', 'Career page CMS content saved!');
    } catch (err: any) {
      notify('error', err?.message || 'Failed to save Career CMS');
    } finally {
      setSavingCms(false);
    }
  };

  const handleHeroImageUpload = async (file: File | undefined) => {
    if (!file) return;
    try {
      setUploadingHero(true);
      const url = await uploadImage(file, 'atsenergybd/careers');
      setCms((prev) => ({ ...prev, heroImage: url }));
      notify('success', 'Hero image uploaded to Cloudinary!');
    } catch (err: any) {
      notify('error', err?.message || 'Image upload failed');
    } finally {
      setUploadingHero(false);
    }
  };

  const handleUpdateAppStatus = async (id: string, status: CareerApplication['status']) => {
    try {
      const res = await updateCareerApplicationStatus(id, { status });
      if (res?.success) {
        setApplications((prev) => prev.map((a) => (a._id === id ? { ...a, status } : a)));
        notify('success', `Application marked as ${status}.`);
      }
    } catch {
      notify('error', 'Failed to update status.');
    }
  };

  const handleDeleteApp = async (id: string) => {
    if (!confirm('Delete this application and its Cloudinary files?')) return;
    try {
      const res = await deleteCareerApplication(id);
      if (res?.success) {
        setApplications((prev) => prev.filter((a) => a._id !== id));
        notify('success', 'Application deleted.');
      }
    } catch {
      notify('error', 'Failed to delete application.');
    }
  };

  const handleResumeAction = async (app: CareerApplication, mode: 'view' | 'download') => {
    if (!app._id) return;
    const actionKey = `${app._id}-${mode}`;
    const originalName = app.resume?.originalName || 'resume.pdf';
    const mimeType = app.resume?.mimeType || 'application/pdf';
    const isPdfOrImage =
      mimeType === 'application/pdf' ||
      mimeType.startsWith('image/') ||
      /\.pdf$/i.test(originalName);

    // Open tab synchronously before async fetch so browser popup blockers do not block View CV
    let previewTab: Window | null = null;
    if (mode === 'view' && isPdfOrImage) {
      previewTab = window.open('', '_blank');
      if (previewTab) {
        previewTab.document.write(
          '<html><body style="font-family:sans-serif;padding:24px;color:#334155;">Loading CV preview...</body></html>'
        );
      }
    }

    try {
      setActiveDocAction(actionKey);
      const rawBlob = await fetchCareerResumeBlob(app._id, mode);
      const typedBlob = new Blob([rawBlob], { type: mimeType });
      const blobUrl = URL.createObjectURL(typedBlob);

      if (mode === 'view') {
        if (isPdfOrImage) {
          if (previewTab) {
            previewTab.location.href = blobUrl;
          } else {
            window.open(blobUrl, '_blank', 'noopener,noreferrer');
          }
          setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
        } else {
          URL.revokeObjectURL(blobUrl);
          notify('error', 'DOC/DOCX preview is not supported in browser — downloading file instead.');
          await handleResumeAction(app, 'download');
        }
      } else {
        const link = document.createElement('a');
        link.href = blobUrl;
        link.download = originalName;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(blobUrl), 10_000);
      }
    } catch {
      if (previewTab) previewTab.close();
      notify('error', `Failed to ${mode} CV. Please try again.`);
    } finally {
      setActiveDocAction(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Sub-Tabs (Job Openings removed) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
            <Briefcase className="w-5 h-5 text-emerald-600" />
            <span>Career Page CMS &amp; Applications</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Review candidate CVs (view &amp; download in original format) and manage career page content.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSubTab('applications')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              subTab === 'applications'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Applications ({applications.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('cms')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              subTab === 'cms'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Page Content CMS</span>
          </button>
        </div>
      </div>

      {statusMsg && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-bold flex items-center gap-2 ${
            statusMsg.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMsg.text}</span>
        </div>
      )}

      {/* SUB-TAB 1: APPLICATIONS WITH STATUS FILTER + VIEW/DOWNLOAD */}
      {subTab === 'applications' && (
        <div className="space-y-4">
          {/* Status Filter & Search Bar */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 shadow-xs">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { key: 'all', label: 'All' },
                  { key: 'new', label: 'New' },
                  { key: 'reviewed', label: 'Reviewed' },
                  { key: 'shortlisted', label: 'Shortlisted' },
                  { key: 'rejected', label: 'Rejected' }
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setStatusFilter(tab.key)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                    statusFilter === tab.key
                      ? 'bg-[#053F33] text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {tab.label} ({statusCounts[tab.key]})
                </button>
              ))}
            </div>

            <div className="relative w-full lg:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name, email, phone, role..."
                className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-xs text-slate-800 focus:border-emerald-600 focus:outline-none"
              />
            </div>
          </div>

          {loadingApps ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
              Loading applications...
            </div>
          ) : filteredApplications.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center">
              <Users className="w-10 h-10 text-slate-300 mx-auto mb-3" />
              <div className="text-sm font-bold text-slate-700">
                {applications.length === 0 ? 'No Career Applications Yet' : 'No Matching Applications'}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {applications.length === 0
                  ? 'Submitted CVs from /career will appear here.'
                  : 'Try selecting a different status filter or clearing the search.'}
              </p>
            </div>
          ) : (
            filteredApplications.map((app) => (
              <div
                key={app._id}
                className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4"
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-extrabold text-slate-900">{app.fullName}</h3>
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold">
                        {app.jobType}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase ${
                          app.status === 'shortlisted'
                            ? 'bg-emerald-600 text-white'
                            : app.status === 'reviewed'
                            ? 'bg-blue-100 text-blue-800'
                            : app.status === 'rejected'
                            ? 'bg-red-100 text-red-700'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {app.status}
                      </span>
                    </div>
                    <div className="text-xs text-slate-600 flex flex-wrap gap-x-4 gap-y-1">
                      <span>Email: <strong>{app.email}</strong></span>
                      <span>Phone: <strong>{app.phone}</strong></span>
                      {app.createdAt && (
                        <span>Submitted: {new Date(app.createdAt).toLocaleDateString()}</span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {(['new', 'reviewed', 'shortlisted', 'rejected'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => app._id && handleUpdateAppStatus(app._id, st)}
                        className={`px-3 py-1.5 rounded-lg text-[11px] font-bold capitalize transition cursor-pointer ${
                          app.status === st
                            ? 'bg-slate-900 text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => app._id && handleDeleteApp(app._id)}
                      className="p-2 rounded-lg text-red-500 hover:bg-red-50 transition cursor-pointer"
                      title="Delete application"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {app.coverLetter && (
                  <div className="bg-slate-50 rounded-xl p-3.5 text-xs text-slate-700 border border-slate-100 whitespace-pre-line">
                    <span className="font-bold text-slate-500 block mb-1 uppercase tracking-wider text-[10px]">
                      Cover Letter
                    </span>
                    {app.coverLetter}
                  </div>
                )}

                {/* CV View & Download Controls (Original Filename & Format Preserved) */}
                {app.resume?.url && (
                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    <div className="text-xs font-semibold text-slate-700 flex items-center gap-1.5 mr-1">
                      <FileText className="w-4 h-4 text-emerald-700" />
                      <span>{app.resume.originalName || 'Resume'}</span>
                    </div>

                    <button
                      type="button"
                      disabled={activeDocAction === `${app._id}-view`}
                      onClick={() => handleResumeAction(app, 'view')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-xs font-bold transition cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>{activeDocAction === `${app._id}-view` ? 'Opening...' : 'View CV'}</span>
                    </button>

                    <button
                      type="button"
                      disabled={activeDocAction === `${app._id}-download`}
                      onClick={() => handleResumeAction(app, 'download')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-bold transition cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{activeDocAction === `${app._id}-download` ? 'Downloading...' : 'Download CV'}</span>
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* SUB-TAB 2: PAGE CONTENT CMS */}
      {subTab === 'cms' && (
        <form onSubmit={handleSaveCms} className="space-y-6">
          {/* Hero CMS */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 shadow-xs">
            <h3 className="text-base font-extrabold text-slate-900 border-b border-slate-100 pb-3">
              1. Hero Banner Section
            </h3>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Hero Image (Optional — Leave empty for 3D Illustration)</label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={cms.heroImage || ''}
                  onChange={(e) => setCms({ ...cms, heroImage: e.target.value })}
                  placeholder="Cloudinary URL or upload"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
                <label className="px-3.5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer shrink-0 flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploadingHero ? '...' : 'Upload'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleHeroImageUpload(e.target.files?.[0])}
                    className="sr-only"
                  />
                </label>
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Hero Title</label>
              <input
                type="text"
                value={cms.heroTitle}
                onChange={(e) => setCms({ ...cms, heroTitle: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Hero Description</label>
              <textarea
                rows={2}
                value={cms.heroSubtitle}
                onChange={(e) => setCms({ ...cms, heroSubtitle: e.target.value })}
                className="w-full rounded-xl border border-slate-300 p-3 text-sm"
              />
            </div>
          </div>

          {/* HR Framework CMS */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 shadow-xs">
            <h3 className="text-base font-extrabold text-slate-900 border-b border-slate-100 pb-3">
              2. HR &amp; Culture Section
            </h3>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Section Title</label>
              <input
                type="text"
                value={cms.hrFrameworkTitle}
                onChange={(e) => setCms({ ...cms, hrFrameworkTitle: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Description</label>
              <textarea
                rows={3}
                value={cms.hrFrameworkText}
                onChange={(e) => setCms({ ...cms, hrFrameworkText: e.target.value })}
                className="w-full rounded-xl border border-slate-300 p-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Highlight Line (Benefits Summary)</label>
              <input
                type="text"
                value={cms.benefitsText}
                onChange={(e) => setCms({ ...cms, benefitsText: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          {/* Job Categories CMS */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 shadow-xs">
            <h3 className="text-base font-extrabold text-slate-900 border-b border-slate-100 pb-3">
              3. Job Type Categories (CV Form Dropdown)
            </h3>
            <div className="flex flex-wrap gap-2 mb-3">
              {(cms.jobTypes || []).map((jt, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800"
                >
                  <span>{jt}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setCms({ ...cms, jobTypes: cms.jobTypes.filter((_, i) => i !== idx) })
                    }
                    className="text-emerald-600 hover:text-red-600 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={newJobTypeText}
                onChange={(e) => setNewJobTypeText(e.target.value)}
                placeholder="Add category e.g. R&D Engineering"
                className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newJobTypeText.trim()) return;
                  setCms({ ...cms, jobTypes: [...(cms.jobTypes || []), newJobTypeText.trim()] });
                  setNewJobTypeText('');
                }}
                className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingCms}
              className="px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold shadow-md flex items-center gap-2 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{savingCms ? 'Saving CMS...' : 'Save Career Page CMS'}</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
