import { useCallback, useEffect, useState } from 'react';
import Swal from 'sweetalert2';
import Icon from '../components/Icon.jsx';
import PageHeading from '../components/PageHeading.jsx';
import { deleteFeedback, getFeedback, submitFeedback } from '../services/feedback.js';

const emptyForm = { category: 'suggestion', subject: '', message: '' };

const categoryLabel = { suggestion: 'Suggestion', bug: 'Bug report' };

export default function FeedbackPage() {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    try {
      setItems(await getFeedback());
    } catch (error) {
      Swal.fire({ icon: 'error', title: 'Could not load feedback', text: error.message });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (form.subject.trim().length < 3) {
      Swal.fire({ icon: 'error', title: 'Subject too short', text: 'Use at least 3 characters.' });
      return;
    }
    if (form.message.trim().length < 10) {
      Swal.fire({ icon: 'error', title: 'Message too short', text: 'Use at least 10 characters.' });
      return;
    }
    setSaving(true);
    try {
      const created = await submitFeedback({
        category: form.category,
        subject: form.subject.trim(),
        message: form.message.trim(),
      });
      setItems((current) => [created, ...current]);
      setForm(emptyForm);
      Swal.fire({ icon: 'success', title: 'Feedback sent', timer: 1600, showConfirmButton: false });
    } catch (error) {
      Swal.fire({ icon: 'error', title: 'Could not send feedback', text: error.message });
    } finally {
      setSaving(false);
    }
  };

  const removeItem = async (item) => {
    const result = await Swal.fire({
      icon: 'warning',
      title: 'Delete this feedback?',
      text: 'Your submission will be permanently removed.',
      showCancelButton: true,
      confirmButtonText: 'Delete',
    });
    if (!result.isConfirmed) return;
    setBusyId(item.id);
    try {
      await deleteFeedback(item.id);
      setItems((current) => current.filter((entry) => entry.id !== item.id));
    } catch (error) {
      Swal.fire({ icon: 'error', title: 'Could not delete feedback', text: error.message });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-8">
      <PageHeading
        eyebrow="Help us improve"
        title="Feedback"
        description="Report a bug or share an idea. Administrators review every submission."
      />

      <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl border border-white/10 bg-white/5 p-5">
          <div>
            <p className="text-xs uppercase tracking-wider text-slate-400">Type</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {Object.entries(categoryLabel).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setForm({ ...form, category: value })}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                    form.category === value
                      ? 'bg-egyptian-600 text-white'
                      : 'border border-white/15 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label htmlFor="feedback-subject" className="text-xs uppercase tracking-wider text-slate-400">Subject</label>
            <input
              id="feedback-subject"
              value={form.subject}
              onChange={(event) => setForm({ ...form, subject: event.target.value })}
              maxLength={120}
              placeholder="A short summary"
              className="mt-1 w-full rounded-lg border border-white/15 bg-slate-900 px-3 py-2 text-sm text-white outline-none focus:border-egyptian-400"
            />
          </div>
          <div>
            <label htmlFor="feedback-message" className="text-xs uppercase tracking-wider text-slate-400">Message</label>
            <textarea
              id="feedback-message"
              rows={6}
              value={form.message}
              onChange={(event) => setForm({ ...form, message: event.target.value })}
              maxLength={2000}
              placeholder="What happened, or what would you like to see?"
              className="mt-1 w-full rounded-lg border border-white/15 bg-slate-900 px-3 py-2 text-sm text-white outline-none focus:border-egyptian-400"
            />
            <p className="mt-1 text-right text-[11px] text-slate-500">{form.message.length}/2000</p>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-scarlet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-scarlet-500 disabled:opacity-60"
          >
            {saving ? 'Sending…' : 'Send feedback'}
          </button>
        </form>

        <section className="rounded-2xl border border-white/10 bg-white/5 p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs uppercase tracking-wider text-slate-400">Your history</p>
              <h2 className="mt-1 text-lg font-semibold text-white">Submitted feedback</h2>
            </div>
            <span className="rounded-full bg-white/10 px-3 py-1 text-xs text-slate-200">{items.length}</span>
          </div>

          {loading ? (
            <p className="mt-5 text-sm text-slate-300">Loading feedback…</p>
          ) : items.length === 0 ? (
            <div className="mt-5 flex flex-col items-center gap-2 py-10 text-center">
              <Icon name="message" size={26} className="text-slate-500" />
              <p className="text-sm text-slate-300">No feedback yet. Your submissions will appear here.</p>
            </div>
          ) : (
            <div className="mt-5 max-h-[620px] space-y-3 overflow-auto pr-1">
              {items.map((item) => (
                <article key={item.id} className="rounded-xl border border-white/10 bg-slate-900/60 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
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
                      </div>
                      <h3 className="mt-2 truncate text-sm font-semibold text-white">{item.subject}</h3>
                      <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed text-slate-300">{item.message}</p>
                      <p className="mt-2 text-[11px] text-slate-500">
                        {new Date(item.created_at).toLocaleString()}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(item)}
                      disabled={busyId === item.id}
                      aria-label="Delete feedback"
                      className="shrink-0 rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-scarlet-200 disabled:opacity-60"
                    >
                      <Icon name="trash" size={15} />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
