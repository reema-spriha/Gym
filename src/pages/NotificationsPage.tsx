import { useMemo, useState } from 'react';
import { Bell, CheckCheck, MessageSquare, Trash2 } from 'lucide-react';
import { useGym } from '../context/GymContext';
import { NotificationItem, NotificationType } from '../types/gym';
import { formatDateTime } from '../utils/format';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';

export function NotificationsPage() {
  const { db, markNotificationRead, markAllNotificationsRead, clearReadNotifications, showToast } = useGym();
  const [filter, setFilter] = useState<'all' | 'unread' | NotificationType>('all');
  const [waTarget, setWaTarget] = useState<NotificationItem | null>(null);

  const filtered = useMemo(() => {
    return db.notifications.filter((n) => {
      if (filter === 'all') return true;
      if (filter === 'unread') return !n.read;
      return n.type === filter;
    });
  }, [db.notifications, filter]);

  const unreadCount = db.notifications.filter((n) => !n.read).length;

  const typeLabel: Record<NotificationType, string> = {
    expiring_soon: 'Expiring Soon',
    expired: 'Expired',
    payment_pending: 'Payment Pending',
    new_member: 'New Member',
    payment_received: 'Payment Received',
  };

  const typeColor: Record<NotificationType, string> = {
    expiring_soon: 'text-amber-500',
    expired: 'text-[#E11D48]',
    payment_pending: 'text-[#E11D48]',
    new_member: 'text-[#FF784E]',
    payment_received: 'text-[#FF521B]',
  };

  const copyReminderDraft = async (item: NotificationItem) => {
    const draft = `Hi ${item.memberName ?? 'Member'}, reminder from ${db.gymSettings.gymName}: ${item.message} For assistance, contact ${db.gymSettings.phone}.`;
    try {
      await navigator.clipboard.writeText(draft);
      showToast('Reminder copied', 'Draft message copied to clipboard (not sent).');
    } catch {
      showToast('Copy unavailable', 'Select and copy the message text manually.', 'warning');
    }
  };

  return (
    <div className="space-y-5">
      {/* Header Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            {unreadCount} unread alert{unreadCount === 1 ? '' : 's'} · Auto-generated from expiring plans, overdue fees, new signups, and payments
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={markAllNotificationsRead}
            className="min-h-[40px] px-3.5 rounded-xl bg-black/5 dark:bg-white/8 hover:bg-black/10 dark:hover:bg-white/12 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
          >
            <CheckCheck className="w-4 h-4" /> Mark all read
          </button>
          <button
            type="button"
            onClick={clearReadNotifications}
            className="min-h-[40px] px-3.5 rounded-xl bg-[#E11D48]/10 hover:bg-[#E11D48]/18 text-[#E11D48] text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
          >
            <Trash2 className="w-4 h-4" /> Clear read
          </button>
        </div>
      </div>

      {/* WhatsApp Integration Transparency Notice */}
      <div className="px-4 py-3 rounded-xl bg-white dark:bg-[#131317] border border-black/8 dark:border-white/8 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
        <div className="flex items-start gap-2.5">
          <MessageSquare className="w-4 h-4 text-[#FF521B] shrink-0 mt-0.5" />
          <p className="text-zinc-600 dark:text-zinc-300">
            <span className="font-semibold text-zinc-900 dark:text-white">WhatsApp Business API: </span>
            Not connected. Reminder templates can be prepared and copied for authorized dispatch, and are never marked as sent automatically.
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex items-center gap-1 p-1 rounded-xl bg-black/5 dark:bg-white/6 overflow-x-auto max-w-full">
        {(
          [
            { id: 'all', label: 'All' },
            { id: 'unread', label: 'Unread' },
            { id: 'expiring_soon', label: 'Expiring' },
            { id: 'expired', label: 'Expired' },
            { id: 'payment_pending', label: 'Pending Fees' },
            { id: 'new_member', label: 'New Members' },
            { id: 'payment_received', label: 'Payments' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setFilter(t.id)}
            className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
              filter === t.id
                ? 'bg-white dark:bg-[#FF521B] text-zinc-900 dark:text-white shadow-sm'
                : 'text-zinc-600 dark:text-zinc-400'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* History List */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={<Bell className="w-6 h-6" />}
          title="No notifications in this view"
          description="Alerts for expiring memberships, dues, and receipts appear here automatically."
        />
      ) : (
        <div className="rounded-2xl bg-white dark:bg-[#131317] border border-black/8 dark:border-white/8 divide-y divide-black/6 dark:divide-white/6">
          {filtered.map((n) => (
            <div
              key={n.id}
              className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                !n.read ? 'bg-[#FF521B]/4' : ''
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs">
                  <span className={`font-semibold ${typeColor[n.type]}`}>{typeLabel[n.type]}</span>
                  <span aria-hidden="true" className="text-zinc-400">·</span>
                  <span className="text-zinc-500 font-mono text-[11px]">{formatDateTime(n.createdAt)}</span>
                  {!n.read && (
                    <>
                      <span aria-hidden="true" className="text-zinc-400">·</span>
                      <span className="font-semibold text-[#FF521B]">Unread</span>
                    </>
                  )}
                </div>
                <p className="text-sm font-semibold text-zinc-900 dark:text-white mt-0.5">{n.title}</p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">{n.message}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {n.memberPhone && (
                  <button
                    type="button"
                    onClick={() => setWaTarget(n)}
                    className="min-h-[38px] px-3 rounded-xl bg-black/5 dark:bg-white/8 hover:bg-black/10 dark:hover:bg-white/12 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <MessageSquare className="w-3.5 h-3.5" /> Prepare Reminder
                  </button>
                )}
                {!n.read && (
                  <button
                    type="button"
                    onClick={() => markNotificationRead(n.id)}
                    className="min-h-[38px] px-3 rounded-xl bg-[#FF521B]/12 text-[#FF521B] text-xs font-semibold whitespace-nowrap"
                  >
                    Mark Read
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* WhatsApp Reminder Composer (Ready for Authorized API) */}
      <Modal
        open={Boolean(waTarget)}
        onClose={() => setWaTarget(null)}
        title="WhatsApp Reminder Draft"
        subtitle="Requires authorized WhatsApp Business API webhook to dispatch automatically"
        size="md"
        footer={
          waTarget && (
            <>
              <button
                type="button"
                onClick={() => setWaTarget(null)}
                className="min-h-[42px] px-4 rounded-xl bg-black/5 dark:bg-white/8 text-sm font-medium"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => copyReminderDraft(waTarget)}
                className="min-h-[42px] px-5 rounded-xl bg-[#FF521B] hover:bg-[#E03E0D] text-white text-sm font-semibold"
              >
                Copy Draft Text
              </button>
            </>
          )
        }
      >
        {waTarget && (
          <div className="space-y-3 text-sm">
            <div className="p-3 rounded-xl bg-black/4 dark:bg-white/4 text-xs font-mono">
              Recipient: {waTarget.memberName} ({waTarget.memberPhone})
            </div>
            <textarea
              readOnly
              rows={4}
              value={`Hi ${waTarget.memberName ?? 'Member'}, reminder from ${db.gymSettings.gymName}: ${waTarget.message} For assistance, contact ${db.gymSettings.phone}.`}
              className="w-full p-3.5 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10 text-xs leading-relaxed"
            />
            <p className="text-xs text-zinc-500">
              Integration status: Not connected. Configure a backend proxy route pointing to your verified Meta WhatsApp Business Cloud API credentials before enabling one-tap sending.
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
}
