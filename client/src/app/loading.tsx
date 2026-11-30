export default function Loading() {
  return (
    <div className="min-h-[70vh] w-full bg-slate-50 animate-pulse">
      <div className="h-1 w-full bg-emerald-500/80" />
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-12 space-y-8">
        <div className="h-8 w-56 bg-slate-200 rounded-lg" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="h-48 bg-slate-200 rounded-2xl" />
          <div className="h-48 bg-slate-200 rounded-2xl" />
          <div className="h-48 bg-slate-200 rounded-2xl" />
        </div>
        <div className="h-64 bg-slate-200 rounded-2xl" />
      </div>
    </div>
  );
}
