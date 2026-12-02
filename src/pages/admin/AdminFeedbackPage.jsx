import { useCallback, useEffect, useMemo, useState } from 'react';
import Swal from 'sweetalert2';
import LoadingScreen from '../../components/LoadingScreen.jsx';
import PageHeading from '../../components/PageHeading.jsx';
import { getAdminFeedback, setFeedbackStatus } from '../../services/admin.js';

const categoryLabel = { suggestion: 'Suggestion', bug: 'Bug report' };

export default function AdminFeedbackPage({ embedded = false }) {
  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState('open');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    try {
      setItems(await getAdminFeedback());
      setError(null);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const visible = useMemo(
    () => (filter === 'all' ? items : items.filter((item) => item.status === filter)),
    [items, filter],
  );

  const openCount = items.filter((item) => item.status === 'open').length;

  const toggleStatus = async (item) => {
    const nextStatus = item.status === 'open' ? 'resolved' : 'open';
    setBusyId(item.id);
    try {
      const updated = await setFeedbackStatus(item.id, nextStatus);
      setItems((current) => current.map((entry) => (entry.id === item.id ? { ...entry, ...updated } : entry)));
    } catch (requestError) {
      Swal.fire({ icon: 'error', title: 'Could not update feedback', text: requestError.message });
    } finally {
      setBusyId(null);
    }
  };

  if (loading) return <LoadingScreen />;

  return (
    <div className="space-y-6">
      {!embedded ? (
        <PageHeading
          eyebrow="Administration"
          title="Feedback"
          description="Review suggestions and bug reports submitted by members."
        />
      ) : null}

      {error ? (
        <div className="rounded-xl border border-scarlet-600/40 bg-scarlet-600/10 p-5 text-sm text-scarlet-200">
          {error}. Apply the database migrations in <code>backend/supabase/migrations</code> to enable feedback.
        </div>
      ) : (
        <section className="rounded-2xl border border-white/10 bg-white/5 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs uppercase tracking-wider text-slate-400">User feedback</p>
              <h2 className="mt-1 text-lg font-semibold text-white">{openCount} open</h2>
            </div>
            <div className="flex flex-wrap gap-2">
              {[
                ['open', 'Open'],
                ['resolved', 'Resolved'],
                ['all', 'All'],
              ].map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setFilter(value)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                    filter === value
                      ? 'bg-egyptian-600 text-white'
                      : 'border border-white/15 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {visible.length === 0 ? (
            <p className="mt-5 text-sm text-slate-400">No feedback in this view.</p>
          ) : (
            <div className="mt-5 space-y-3">
              {visible.map((item) => (
                <article key={item.id} className="rounded-xl border border-white/10 bg-slate-900/70 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-egyptian-600/30 px-2 py-0.5 text-[10px] uppercase tracking-wider text-egyptian-300">
                          {categoryLabel[item.category] || item.category}
                        </span>
                        <span
                          className={`rounded-md px-2 py-0.5 text-[10px] uppercase tracking-wider ${
                            item.status === 'resolved'
                              ? 'bg-egyptian-600/30 text-egyptian-300'
                              : 'bg-scarlet-600/20 text-scarlet-200'
                          }`}
                        >
                          {item.status}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {item.name || item.email || item.user_id.slice(0, 8)}
                          {item.email ? ` · ${item.email}` : ''}
                        </span>
                      </div>
                      <h3 className="mt-2 text-sm font-semibold text-white">{item.subject}</h3>
                      <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed text-slate-300">{item.message}</p>
                      <p className="mt-2 text-[11px] text-slate-500">{new Date(item.created_at).toLocaleString()}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleStatus(item)}
                      disabled={busyId === item.id}
                      className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-60 ${
                        item.status === 'open'
                          ? 'bg-egyptian-600 hover:bg-egyptian-500'
                          : 'bg-slate-600 hover:bg-slate-500'
                      }`}
                    >
                      {busyId === item.id ? 'Saving…' : item.status === 'open' ? 'Mark resolved' : 'Reopen'}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {!embedded ? (
        <button type="button" onClick={load} className="text-sm text-slate-300 hover:text-white">
          Refresh
        </button>
      ) : null}
    </div>
  );
}
