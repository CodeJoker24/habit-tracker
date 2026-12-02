import { useCallback, useEffect, useState } from 'react';
import Swal from 'sweetalert2';
import LoadingScreen from '../../components/LoadingScreen.jsx';
import PageHeading from '../../components/PageHeading.jsx';
import { getAdminAudit, pruneStaleData } from '../../services/admin.js';

const actionLabel = {
  'badge.create': 'Badge created',
  'badge.update': 'Badge updated',
  'badge.award': 'Badge awarded',
  'feedback.update': 'Feedback updated',
  'maintenance.prune': 'Retention cleanup',
  'user.delete': 'Account deleted',
  'user.promote': 'Administrator promoted',
};

const formatMetadata = (metadata) => {
  const entries = Object.entries(metadata || {});
  if (!entries.length) return null;
  return entries.map(([key, value]) => `${key}: ${typeof value === 'object' ? JSON.stringify(value) : value}`).join(' · ');
};

export default function AdminAuditPage({ embedded = false }) {
  const [items, setItems] = useState([]);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [pruning, setPruning] = useState(false);

  const load = useCallback(async () => {
    try {
      setItems(await getAdminAudit());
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

  const handlePrune = async () => {
    const result = await Swal.fire({
      icon: 'warning',
      title: 'Run retention cleanup?',
      text: 'Read notifications older than 30 days, sessions older than a year and expired operation receipts will be deleted.',
      showCancelButton: true,
      confirmButtonText: 'Run cleanup',
    });
    if (!result.isConfirmed) return;

    setPruning(true);
    try {
      const summary = await pruneStaleData();
      await load();
      Swal.fire({
        icon: 'success',
        title: 'Cleanup complete',
        text: `${summary.notifications ?? 0} notifications, ${summary.sessions ?? 0} sessions and ${summary.receipts ?? 0} receipts removed.`,
      });
    } catch (requestError) {
      Swal.fire({ icon: 'error', title: 'Could not run cleanup', text: requestError.message });
    } finally {
      setPruning(false);
    }
  };

  if (loading) return <LoadingScreen />;

  return (
    <div className="space-y-6">
      {!embedded ? (
        <PageHeading
          eyebrow="Administration"
          title="Audit trail"
          description="Every administrative action is recorded by the backend."
        />
      ) : null}

      {error ? (
        <div className="rounded-xl border border-scarlet-600/40 bg-scarlet-600/10 p-5 text-sm text-scarlet-200">
          {error}. Apply the database migrations in <code>backend/supabase/migrations</code> to enable the audit trail.
        </div>
      ) : (
        <>
          <section className="rounded-2xl border border-white/10 bg-white/5 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-wider text-slate-400">Retention</p>
                <h2 className="mt-1 text-lg font-semibold text-white">Scheduled cleanup</h2>
                <p className="mt-1 text-sm text-slate-400">
                  A daily cron job prunes stale data automatically. Run it now if you need the counts immediately.
                </p>
              </div>
              <button
                type="button"
                onClick={handlePrune}
                disabled={pruning}
                className="rounded-lg bg-egyptian-600 px-4 py-2 text-sm font-semibold text-white hover:bg-egyptian-500 disabled:opacity-60"
              >
                {pruning ? 'Running…' : 'Run cleanup now'}
              </button>
            </div>
          </section>

          <section className="rounded-2xl border border-white/10 bg-white/5 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-wider text-slate-400">Recent activity</p>
                <h2 className="mt-1 text-lg font-semibold text-white">{items.length} entries</h2>
              </div>
              <button type="button" onClick={load} className="text-sm text-slate-300 hover:text-white">
                Refresh
              </button>
            </div>

            {items.length === 0 ? (
              <p className="mt-5 text-sm text-slate-400">No administrative activity has been recorded yet.</p>
            ) : (
              <div className="mt-5 space-y-2">
                {items.map((entry) => (
                  <article key={entry.id} className="rounded-xl border border-white/10 bg-slate-900/70 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-medium text-white">
                        {actionLabel[entry.action] || entry.action}
                      </p>
                      <p className="text-[11px] text-slate-500">{new Date(entry.created_at).toLocaleString()}</p>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-400">
                      {entry.target_type}
                      {entry.target_id ? ` · ${entry.target_id}` : ''}
                      {entry.admin_id ? ` · by ${entry.admin_id.slice(0, 8)}` : ''}
                    </p>
                    {formatMetadata(entry.metadata) ? (
                      <p className="mt-1 break-words text-[11px] text-slate-500">{formatMetadata(entry.metadata)}</p>
                    ) : null}
                  </article>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
