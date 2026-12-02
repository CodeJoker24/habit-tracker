import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Swal from 'sweetalert2';
import Icon from '../../components/Icon.jsx';
import LoadingScreen from '../../components/LoadingScreen.jsx';
import PageHeading from '../../components/PageHeading.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import {
  deleteUserAccount,
  getAdminSummary,
  getDeletionRequests,
  promoteUserToAdmin,
  searchAdminUsers,
} from '../../services/admin.js';

export default function AdminDashboardPage({ embedded = false }) {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [requests, setRequests] = useState([]);
  const [error, setError] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [promoteSearch, setPromoteSearch] = useState('');
  const [promoteUsers, setPromoteUsers] = useState([]);
  const [searching, setSearching] = useState(false);
  const [promotingId, setPromotingId] = useState(null);

  const load = useCallback(async () => {
    try {
      const [nextSummary, nextRequests] = await Promise.all([getAdminSummary(), getDeletionRequests()]);
      setSummary(nextSummary);
      setRequests(nextRequests);
      setError(null);
    } catch (requestError) {
      setError(requestError.message);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const query = promoteSearch.trim();
    if (!query) {
      setPromoteUsers([]);
      setSearching(false);
      return undefined;
    }

    setSearching(true);
    const timer = setTimeout(async () => {
      try {
        setPromoteUsers(await searchAdminUsers(query));
      } catch {
        setPromoteUsers([]);
      } finally {
        setSearching(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [promoteSearch]);

  const handlePromote = async (account) => {
    const result = await Swal.fire({
      icon: 'question',
      title: 'Promote to administrator?',
      text: `${account.full_name || account.email} will be able to manage accounts, feedback, badges and retention.`,
      showCancelButton: true,
      confirmButtonText: 'Promote',
    });
    if (!result.isConfirmed) return;

    setPromotingId(account.id);
    try {
      await promoteUserToAdmin(account.id);
      setPromoteSearch('');
      setPromoteUsers([]);
      await load();
      Swal.fire({ icon: 'success', title: 'Administrator promoted', timer: 1500, showConfirmButton: false });
    } catch (requestError) {
      Swal.fire({ icon: 'error', title: 'Could not promote account', text: requestError.message });
    } finally {
      setPromotingId(null);
    }
  };

  const handleDelete = async (request) => {
    const result = await Swal.fire({
      icon: 'warning',
      title: 'Delete this account?',
      text: `${request.full_name || request.email} and all of their data will be permanently removed.`,
      showCancelButton: true,
      confirmButtonText: 'Delete permanently',
      confirmButtonColor: '#c62f3c',
    });
    if (!result.isConfirmed) return;

    setBusyId(request.id);
    try {
      await deleteUserAccount(request.id);
      await load();
      Swal.fire({ icon: 'success', title: 'Account deleted', timer: 1500, showConfirmButton: false });
    } catch (requestError) {
      Swal.fire({ icon: 'error', title: 'Could not delete account', text: requestError.message });
    } finally {
      setBusyId(null);
    }
  };

  if (!summary && !error) return <LoadingScreen />;

  const cards = summary
    ? [
        { label: 'Total users', value: summary.totalUsers, icon: 'user' },
        { label: 'Active users', value: summary.activeUsers, icon: 'spark' },
        { label: 'Administrators', value: summary.admins, icon: 'shield' },
      ]
    : [];

  return (
    <div className="space-y-8">
      {!embedded ? (
        <PageHeading
          eyebrow="Administration"
          title="Platform overview"
          description="Server-side counts from the protected admin RPC."
        />
      ) : null}

      {error ? (
        <div className="rounded-xl border border-scarlet-600/40 bg-scarlet-600/10 p-5 text-sm text-scarlet-200">
          {error}. Apply the database migrations in <code>backend/supabase/migrations</code> to enable admin data.
        </div>
      ) : (
        <section className="grid gap-4 sm:grid-cols-3">
          {cards.map((card) => (
            <div key={card.label} className="rounded-2xl border border-egyptian-400/30 bg-gradient-to-br from-egyptian-600/40 to-slate-900 p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs uppercase tracking-wider text-slate-300">{card.label}</p>
                <Icon name={card.icon} size={18} className="text-slate-300" />
              </div>
              <p className="mt-3 text-3xl font-semibold text-white">{card.value ?? 0}</p>
            </div>
          ))}
        </section>
      )}

      <section className="rounded-2xl border border-white/10 bg-white/5 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-wider text-slate-400">Access control</p>
            <h2 className="mt-1 text-lg font-semibold text-white">Promote an administrator</h2>
          </div>
          <span className="rounded-full bg-white/10 px-3 py-1 text-xs text-slate-200">Search users</span>
        </div>

        <label htmlFor="promote-user" className="mt-5 block text-xs text-slate-300">
          Name or email
        </label>
        <input
          id="promote-user"
          value={promoteSearch}
          onChange={(event) => setPromoteSearch(event.target.value)}
          placeholder="Search for an account to promote"
          className="mt-1 w-full max-w-xl rounded-lg border border-white/15 bg-slate-900 px-3 py-2 text-sm text-white outline-none focus:border-egyptian-400"
        />

        {searching ? <p className="mt-3 text-xs text-slate-400">Searching…</p> : null}
        {!searching && promoteSearch.trim() && promoteUsers.length === 0 ? (
          <p className="mt-3 text-xs text-slate-400">No matching accounts.</p>
        ) : null}

        {promoteUsers.length ? (
          <div className="mt-3 max-w-2xl space-y-2">
            {promoteUsers.map((account) => {
              const isAdmin = account.role === 'admin';
              const isSelf = account.id === user?.id;
              return (
                <div
                  key={account.id}
                  className="flex flex-wrap items-center gap-3 rounded-xl border border-white/10 bg-slate-900/70 p-3"
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-egyptian-600/25 text-egyptian-200">
                    <Icon name={isAdmin ? 'shield' : 'user'} size={18} />
                  </span>
                  <div className="min-w-[180px] flex-1">
                    <p className="text-sm font-medium text-white">
                      {account.full_name || account.email}
                      {isSelf ? <span className="ml-2 text-[11px] text-slate-400">You</span> : null}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {account.email} · {isAdmin ? 'Administrator' : 'Member'}
                      {!account.is_active ? ' · Suspended' : ''}
                    </p>
                  </div>
                  {isAdmin ? (
                    <span className="rounded-full bg-white/10 px-3 py-1 text-xs text-slate-200">Administrator</span>
                  ) : !account.is_active ? (
                    <span className="rounded-full bg-scarlet-600/20 px-3 py-1 text-xs text-scarlet-200">Suspended</span>
                  ) : (
                    <button
                      type="button"
                      disabled={promotingId === account.id}
                      onClick={() => handlePromote(account)}
                      className="rounded-lg bg-egyptian-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-egyptian-500 disabled:opacity-60"
                    >
                      {promotingId === account.id ? 'Promoting…' : 'Promote to admin'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        ) : null}

        <p className="mt-4 text-xs text-slate-500">
          Promotions are recorded in the audit trail. Any pending deletion request is withdrawn when an account is promoted.
        </p>
      </section>

      <section className="rounded-2xl border border-white/10 bg-white/5 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-wider text-slate-400">Account deletion</p>
            <h2 className="mt-1 text-lg font-semibold text-white">Deletion requests</h2>
          </div>
          <span className="rounded-full bg-white/10 px-3 py-1 text-xs text-slate-200">{requests.length} pending</span>
        </div>

        <p className="mt-3 text-xs text-slate-500">
          Administrator accounts are protected and cannot be deleted from this panel.
        </p>

        {requests.length === 0 ? (
          <p className="mt-5 text-sm text-slate-400">No accounts have requested deletion.</p>
        ) : (
          <div className="mt-5 space-y-2">
            {requests.map((request) => {
              const isAdmin = request.role === 'admin';
              const isSelf = request.id === user?.id;
              return (
                <div
                  key={request.id}
                  className="flex flex-wrap items-center gap-3 rounded-xl border border-white/10 bg-slate-900/70 p-3"
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-scarlet-600/20 text-scarlet-200">
                    <Icon name={isAdmin ? 'shield' : 'user'} size={18} />
                  </span>
                  <div className="min-w-[180px] flex-1">
                    <p className="text-sm font-medium text-white">
                      {request.full_name || request.email}
                      {isSelf ? <span className="ml-2 text-[11px] text-slate-400">You</span> : null}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {request.email} · requested {new Date(request.account_deletion_requested_at).toLocaleDateString()}
                    </p>
                  </div>
                  {isAdmin ? (
                    <span className="rounded-full bg-white/10 px-3 py-1 text-xs text-slate-200">Protected</span>
                  ) : (
                    <button
                      type="button"
                      disabled={busyId === request.id}
                      onClick={() => handleDelete(request)}
                      className="rounded-lg bg-scarlet-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-scarlet-500 disabled:opacity-60"
                    >
                      {busyId === request.id ? 'Deleting…' : 'Delete account'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {!embedded ? <Link to="/dashboard" className="inline-flex text-sm text-slate-300 hover:text-white">← Back to dashboard</Link> : null}
    </div>
  );
}
