export default function ProductsLoading() {
  return (
    <div className="min-h-screen bg-slate-50 animate-pulse">
      <div className="h-1 w-full bg-emerald-500/80" />
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <aside className="lg:col-span-3 space-y-4">
          <div className="h-10 bg-slate-200 rounded-xl" />
          <div className="h-72 bg-slate-200 rounded-2xl" />
        </aside>
        <main className="lg:col-span-9 space-y-6">
          <div className="h-44 bg-slate-200 rounded-2xl" />
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-5">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-64 bg-slate-200 rounded-2xl" />
            ))}
          </div>
        </main>
      </div>
    </div>
  );
}
