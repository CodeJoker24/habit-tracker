import { useState } from 'react';
import Icon from '../../components/Icon.jsx';
import PageHeading from '../../components/PageHeading.jsx';
import AdminAuditPage from './AdminAuditPage.jsx';
import AdminBadgesPage from './AdminBadgesPage.jsx';
import AdminFeedbackPage from './AdminFeedbackPage.jsx';
import AdminDashboardPage from './AdminDashboardPage.jsx';

const tabs = [
  { id: 'overview', label: 'Overview', icon: 'shield' },
  { id: 'feedback', label: 'Feedback', icon: 'message' },
  { id: 'badges', label: 'Badge catalogue', icon: 'trophy' },
  { id: 'audit', label: 'Audit trail', icon: 'eye' },
];

export default function AdminPage() {
  const [tab, setTab] = useState('overview');

  return (
    <div className="space-y-8">
      <PageHeading
        eyebrow="Administration"
        title="Admin"
        description="Manage accounts, feedback and the badge catalogue in one place."
      />

      <div className="flex flex-wrap gap-2 rounded-xl border border-white/10 bg-white/5 p-1.5" role="tablist">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            onClick={() => setTab(item.id)}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              tab === item.id
                ? 'bg-scarlet-600 text-white shadow-lg shadow-scarlet-600/30'
                : 'text-slate-300 hover:bg-white/10 hover:text-white'
            }`}
          >
            <Icon name={item.icon} size={17} />
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'overview' ? <AdminDashboardPage embedded /> : null}
      {tab === 'feedback' ? <AdminFeedbackPage embedded /> : null}
      {tab === 'badges' ? <AdminBadgesPage embedded /> : null}
      {tab === 'audit' ? <AdminAuditPage embedded /> : null}
    </div>
  );
}
