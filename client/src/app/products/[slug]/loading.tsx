export default function ProductDetailLoading() {
  return (
    <div className="min-h-screen bg-slate-50 animate-pulse">
      <div className="h-1 w-full bg-emerald-500/80" />
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-10 grid grid-cols-1 lg:grid-cols-2 gap-10">
        <div className="aspect-square bg-slate-200 rounded-3xl" />
        <div className="space-y-4">
          <div className="h-6 w-32 bg-slate-200 rounded-md" />
          <div className="h-10 w-3/4 bg-slate-200 rounded-lg" />
          <div className="h-24 bg-slate-200 rounded-xl" />
          <div className="h-12 w-48 bg-slate-200 rounded-xl" />
        </div>
      </div>
    </div>
  );
}
