import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CreditCard,
  Download,
  Plus,
  Printer,
  Search,
  Trash2,
} from 'lucide-react';
import { useGym } from '../context/GymContext';
import { PaymentMethod, PaymentRecord } from '../types/gym';
import {
  currentMonthISO,
  formatCurrency,
  formatDisplayDate,
  getStartOfWeekISO,
  todayISO,
} from '../utils/format';
import { exportPaymentReceiptPDF } from '../utils/exporters';
import { ROLE_PERMISSIONS } from '../utils/permissions';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';
import { StatCard } from '../components/ui/StatCard';

export function PaymentsPage() {
  const { db, currentUser, collectPayment, deletePayment } = useGym();
  const perms = currentUser ? ROLE_PERMISSIONS[currentUser.role] : ROLE_PERMISSIONS.trainer;
  const sym = db.gymSettings.currencySymbol;
  const today = todayISO();
  const weekStart = getStartOfWeekISO(today);
  const thisMonth = currentMonthISO();

  const [search, setSearch] = useState('');
  const [methodFilter, setMethodFilter] = useState<'all' | PaymentMethod>('all');
  const [collectOpen, setCollectOpen] = useState(false);
  const [receiptTarget, setReceiptTarget] = useState<PaymentRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PaymentRecord | null>(null);

  // Collect form
  const [memberId, setMemberId] = useState(db.members[0]?.id ?? '');
  const [amountPaid, setAmountPaid] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('UPI');
  const [transactionId, setTransactionId] = useState('');
  const [paymentDate, setPaymentDate] = useState(today);
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');

  const selectedMember = db.members.find((m) => m.id === memberId);

  const summary = useMemo(() => {
    const daily = db.payments
      .filter((p) => p.paymentDate === today)
      .reduce((s, p) => s + p.amountPaid, 0);
    const weekly = db.payments
      .filter((p) => p.paymentDate >= weekStart && p.paymentDate <= today)
      .reduce((s, p) => s + p.amountPaid, 0);
    const monthly = db.payments
      .filter((p) => p.paymentDate.startsWith(thisMonth))
      .reduce((s, p) => s + p.amountPaid, 0);
    const pending = db.members.reduce((s, m) => s + m.pendingAmount, 0);
    return { daily, weekly, monthly, pending };
  }, [db.payments, db.members, today, weekStart, thisMonth]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.payments.filter((p) => {
      if (methodFilter !== 'all' && p.method !== methodFilter) return false;
      if (!q) return true;
      return (
        p.memberName.toLowerCase().includes(q) ||
        p.memberCode.toLowerCase().includes(q) ||
        p.receiptNo.toLowerCase().includes(q) ||
        (p.transactionId ?? '').toLowerCase().includes(q)
      );
    });
  }, [db.payments, search, methodFilter]);

  const openCollect = (prefillMemberId?: string) => {
    const m =
      db.members.find((x) => x.id === prefillMemberId) ??
      db.members.find((x) => x.pendingAmount > 0) ??
      db.members[0];
    setMemberId(m?.id ?? '');
    setAmountPaid(m ? String(m.pendingAmount > 0 ? m.pendingAmount : m.totalFee) : '');
    setMethod('UPI');
    setTransactionId('');
    setPaymentDate(today);
    setNotes('');
    setFormError('');
    setCollectOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!memberId) return setFormError('Please select a member.');
    const amt = Number(amountPaid);
    if (!Number.isFinite(amt) || amt <= 0) return setFormError('Enter a payment amount greater than 0.');
    if (method !== 'Cash' && !transactionId.trim()) {
      return setFormError('Enter a transaction ID / reference for non-cash payments.');
    }

    const record = collectPayment({
      memberId,
      amountPaid: amt,
      method,
      transactionId: transactionId.trim() || undefined,
      paymentDate,
      notes,
    });
    setCollectOpen(false);
    setReceiptTarget(record);
  };

  const pendingMembers = useMemo(
    () => db.members.filter((m) => m.pendingAmount > 0),
    [db.members]
  );

  return (
    <div className="space-y-5">
      {/* Totals */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard label="Today's Collection" value={formatCurrency(summary.daily, sym)} icon={<CreditCard className="w-4 h-4" />} accent="flame" />
        <StatCard label="This Week" value={formatCurrency(summary.weekly, sym)} icon={<CreditCard className="w-4 h-4" />} />
        <StatCard label="This Month" value={formatCurrency(summary.monthly, sym)} icon={<CreditCard className="w-4 h-4" />} accent="flame" />
        <StatCard label="Pending Balances" value={formatCurrency(summary.pending, sym)} hint={`${pendingMembers.length} member(s)`} icon={<AlertCircle className="w-4 h-4" />} accent="amber" />
      </section>

      {/* Honest Gateway Note */}
      <div className="px-4 py-3 rounded-xl bg-amber-500/8 border border-amber-500/20 text-xs text-amber-600 dark:text-amber-300">
        Payments recorded here are manual ledger entries for Cash, UPI, Card, or Bank Transfer. No online payment gateway is connected—always confirm digital transfers against your bank/UPI statement.
      </div>

      {/* Pending Quick Collect Strip */}
      {pendingMembers.length > 0 && perms.canCollectPayments && (
        <section className="p-4 rounded-2xl bg-white dark:bg-[#131317] border border-black/8 dark:border-white/8">
          <h3 className="font-display text-sm font-bold mb-2.5">Members with Pending Balance</h3>
          <div className="flex flex-wrap gap-2">
            {pendingMembers.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => openCollect(m.id)}
                className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#E11D48]/10 hover:bg-[#E11D48]/18 text-xs flex items-center gap-2 transition-colors"
              >
                <span className="font-semibold text-zinc-900 dark:text-white">{m.fullName}</span>
                <span className="font-mono tabular-nums font-bold text-[#E11D48]">
                  Due {formatCurrency(m.pendingAmount, sym)}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Search & Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search receipt, member, ID, or txn ref..."
            className="w-full min-h-[44px] pl-10 pr-4 rounded-xl bg-white dark:bg-[#131317] border border-black/10 dark:border-white/10 focus:border-[#FF521B] focus:outline-none text-sm"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={methodFilter}
            onChange={(e) => setMethodFilter(e.target.value as typeof methodFilter)}
            aria-label="Filter by method"
            className="min-h-[44px] px-3 rounded-xl bg-white dark:bg-[#131317] border border-black/10 dark:border-white/10 text-xs font-medium"
          >
            <option value="all">All Methods</option>
            <option value="Cash">Cash</option>
            <option value="UPI">UPI</option>
            <option value="Card">Card</option>
            <option value="Bank Transfer">Bank Transfer</option>
          </select>
          {perms.canCollectPayments && (
            <button
              type="button"
              onClick={() => openCollect()}
              className="min-h-[44px] px-4 rounded-xl bg-[#FF521B] hover:bg-[#E03E0D] text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5 whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Collect Payment
            </button>
          )}
        </div>
      </div>

      {/* Transactions */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={<CreditCard className="w-6 h-6" />}
          title="No payment records"
          description="Collect your first membership or balance payment to generate receipts."
          actionLabel={perms.canCollectPayments ? 'Collect Payment' : undefined}
          onAction={perms.canCollectPayments ? () => openCollect() : undefined}
        />
      ) : (
        <div className="rounded-2xl bg-white dark:bg-[#131317] border border-black/8 dark:border-white/8 overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-black/8 dark:border-white/8 text-[11px] font-semibold text-zinc-500">
                <th className="py-3 px-4">Receipt</th>
                <th className="py-3 px-4">Member</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Method</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Amount</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/6 dark:divide-white/6 text-xs">
              {filtered.map((p) => (
                <tr key={p.id} className="hover:bg-black/2 dark:hover:bg-white/3">
                  <td className="py-3 px-4 font-mono font-semibold text-zinc-900 dark:text-white whitespace-nowrap">
                    {p.receiptNo}
                  </td>
                  <td className="py-3 px-4">
                    <p className="font-semibold text-zinc-900 dark:text-white">{p.memberName}</p>
                    <p className="text-[11px] text-zinc-500 font-mono">
                      {p.memberCode} · {p.planName}
                    </p>
                  </td>
                  <td className="py-3 px-4 font-mono tabular-nums whitespace-nowrap">
                    {formatDisplayDate(p.paymentDate)}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <span>{p.method}</span>
                    {p.transactionId && (
                      <p className="font-mono text-[10px] text-zinc-500">{p.transactionId}</p>
                    )}
                  </td>
                  <td className="py-3 px-4 capitalize font-semibold whitespace-nowrap">
                    <span className={p.status === 'paid' ? 'text-[#FF784E]' : 'text-amber-500'}>
                      {p.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                    <p className="font-bold text-zinc-900 dark:text-white">
                      {formatCurrency(p.amountPaid, sym)}
                    </p>
                    {p.pendingAfter > 0 && (
                      <p className="text-[10px] text-[#E11D48]">
                        Bal {formatCurrency(p.pendingAfter, sym)}
                      </p>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => setReceiptTarget(p)}
                        className="p-2 rounded-lg hover:bg-black/6 dark:hover:bg-white/8 text-zinc-600 dark:text-zinc-300"
                        title="View / Print receipt"
                      >
                        <Printer className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => exportPaymentReceiptPDF(p, db.gymSettings)}
                        className="p-2 rounded-lg hover:bg-[#FF521B]/12 text-[#FF521B]"
                        title="Download PDF receipt"
                      >
                        <Download className="w-4 h-4" />
                      </button>
                      {currentUser?.role === 'admin' && (
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(p)}
                          className="p-2 rounded-lg hover:bg-[#E11D48]/12 text-[#E11D48]"
                          title="Delete record"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Collect Payment Modal */}
      <Modal
        open={collectOpen}
        onClose={() => setCollectOpen(false)}
        title="Collect Payment"
        subtitle="Record full or partial payment against a member account"
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setCollectOpen(false)}
              className="min-h-[42px] px-4 rounded-xl bg-black/5 dark:bg-white/8 text-sm font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="collect-pay-form"
              className="min-h-[42px] px-5 rounded-xl bg-[#FF521B] hover:bg-[#E03E0D] text-white text-sm font-semibold"
            >
              Record Payment
            </button>
          </>
        }
      >
        <form id="collect-pay-form" onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-xl bg-[#E11D48]/12 border border-[#E11D48]/30 text-xs text-[#E11D48]">
              {formError}
            </div>
          )}
          <div>
            <label className="block text-xs font-medium text-zinc-500 mb-1">Member *</label>
            <select
              value={memberId}
              onChange={(e) => {
                const id = e.target.value;
                setMemberId(id);
                const m = db.members.find((x) => x.id === id);
                if (m) setAmountPaid(String(m.pendingAmount > 0 ? m.pendingAmount : m.totalFee));
              }}
              className="w-full min-h-[44px] px-3 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10"
            >
              {db.members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.fullName} ({m.memberCode}) — {m.pendingAmount > 0 ? `Due ${formatCurrency(m.pendingAmount, sym)}` : 'Settled'}
                </option>
              ))}
            </select>
            {selectedMember && (
              <p className="text-[11px] text-zinc-500 mt-1">
                Plan: {selectedMember.planName} · Fee: {formatCurrency(selectedMember.totalFee, sym)} · Pending: {formatCurrency(selectedMember.pendingAmount, sym)}
              </p>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-500 mb-1">Amount Paid ({sym}) *</label>
              <input
                required
                type="number"
                min={1}
                value={amountPaid}
                onChange={(e) => setAmountPaid(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10 font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-500 mb-1">Payment Date</label>
              <input
                type="date"
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-500 mb-1">Method</label>
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value as PaymentMethod)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10"
              >
                <option value="UPI">UPI</option>
                <option value="Cash">Cash</option>
                <option value="Card">Card</option>
                <option value="Bank Transfer">Bank Transfer</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-500 mb-1">
                Transaction ID {method !== 'Cash' ? '*' : '(optional)'}
              </label>
              <input
                value={transactionId}
                onChange={(e) => setTransactionId(e.target.value)}
                placeholder="UPI/Card/NEFT ref"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10 font-mono"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-500 mb-1">Notes</label>
            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional payment note"
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10"
            />
          </div>
        </form>
      </Modal>

      {/* Receipt Preview Modal */}
      <Modal
        open={Boolean(receiptTarget)}
        onClose={() => setReceiptTarget(null)}
        title={`Receipt ${receiptTarget?.receiptNo ?? ''}`}
        size="sm"
        footer={
          receiptTarget && (
            <>
              <button
                type="button"
                onClick={() => window.print()}
                className="min-h-[42px] px-4 rounded-xl bg-black/5 dark:bg-white/8 text-xs font-semibold flex items-center gap-1.5"
              >
                <Printer className="w-4 h-4" /> Print
              </button>
              <button
                type="button"
                onClick={() => exportPaymentReceiptPDF(receiptTarget, db.gymSettings)}
                className="min-h-[42px] px-4 rounded-xl bg-[#FF521B] hover:bg-[#E03E0D] text-white text-xs font-semibold flex items-center gap-1.5"
              >
                <Download className="w-4 h-4" /> Download PDF
              </button>
            </>
          )
        }
      >
        {receiptTarget && (
          <div id="printable-area" className="space-y-4 text-sm">
            <div className="pb-3 border-b border-black/10 dark:border-white/10 flex items-start justify-between gap-2">
              <div>
                <h3 className="font-display text-lg font-extrabold">{db.gymSettings.gymName}</h3>
                <p className="text-[11px] text-zinc-500 max-w-[200px]">{db.gymSettings.address}</p>
              </div>
              <div className="text-right font-mono">
                <p className="text-xs font-bold text-[#FF521B]">{receiptTarget.receiptNo}</p>
                <p className="text-[11px] text-zinc-500">{formatDisplayDate(receiptTarget.paymentDate)}</p>
              </div>
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-zinc-500">Member</span>
                <span className="font-semibold">{receiptTarget.memberName} ({receiptTarget.memberCode})</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">Plan</span>
                <span>{receiptTarget.planName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">Method</span>
                <span>{receiptTarget.method}</span>
              </div>
              {receiptTarget.transactionId && (
                <div className="flex justify-between">
                  <span className="text-zinc-500">Transaction Ref</span>
                  <span className="font-mono">{receiptTarget.transactionId}</span>
                </div>
              )}
              <div className="flex justify-between pt-2 border-t border-black/8 dark:border-white/8 text-sm font-bold">
                <span>Amount Paid</span>
                <span className="font-mono tabular-nums text-[#FF521B]">
                  {formatCurrency(receiptTarget.amountPaid, sym)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">Remaining Balance</span>
                <span className="font-mono tabular-nums font-semibold">
                  {formatCurrency(receiptTarget.pendingAfter, sym)}
                </span>
              </div>
            </div>
            <p className="text-[11px] text-zinc-500 pt-2 border-t border-black/8 dark:border-white/8">
              Recorded by {receiptTarget.recordedBy}. {db.gymSettings.receiptFooter}
            </p>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deletePayment(deleteTarget.id)}
        title="Delete payment entry?"
        message={`Remove receipt ${deleteTarget?.receiptNo ?? ''} and adjust the member's pending balance?`}
        confirmLabel="Delete Payment"
      />
    </div>
  );
}
