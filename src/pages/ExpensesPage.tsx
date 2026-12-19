import React, { useMemo, useState } from 'react';
import { Edit3, Paperclip, Plus, Trash2, Upload, Wallet } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useGym } from '../context/GymContext';
import { ExpenseCategory, ExpenseRecord, PaymentMethod } from '../types/gym';
import { currentMonthISO, formatCurrency, formatDisplayDate, readFileAsDataUrl, todayISO } from '../utils/format';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';
import { StatCard } from '../components/ui/StatCard';

const CATEGORIES: ExpenseCategory[] = [
  'Rent',
  'Electricity',
  'Equipment',
  'Maintenance',
  'Staff Salary',
  'Cleaning',
  'Other Expenses',
];

export function ExpensesPage() {
  const { db, addExpense, updateExpense, deleteExpense, showToast } = useGym();
  const sym = db.gymSettings.currencySymbol;
  const today = todayISO();
  const thisMonth = currentMonthISO();

  const [catFilter, setCatFilter] = useState<'all' | ExpenseCategory>('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ExpenseRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ExpenseRecord | null>(null);
  const [previewReceipt, setPreviewReceipt] = useState<ExpenseRecord | null>(null);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('Rent');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(today);
  const [method, setMethod] = useState<PaymentMethod>('Bank Transfer');
  const [description, setDescription] = useState('');
  const [receiptUrl, setReceiptUrl] = useState('');
  const [receiptName, setReceiptName] = useState('');

  const summary = useMemo(() => {
    const daily = db.expenses.filter((e) => e.date === today).reduce((s, e) => s + e.amount, 0);
    const monthly = db.expenses.filter((e) => e.date.startsWith(thisMonth)).reduce((s, e) => s + e.amount, 0);
    const total = db.expenses.reduce((s, e) => s + e.amount, 0);
    return { daily, monthly, total };
  }, [db.expenses, today, thisMonth]);

  const breakdownData = useMemo(() => {
    return CATEGORIES.map((cat) => ({
      category: cat.replace(' Expenses', ''),
      amount: db.expenses.filter((e) => e.category === cat).reduce((s, e) => s + e.amount, 0),
    }))
      .filter((d) => d.amount > 0)
      .sort((a, b) => b.amount - a.amount);
  }, [db.expenses]);

  const filtered = useMemo(() => {
    return db.expenses.filter((e) => catFilter === 'all' || e.category === catFilter);
  }, [db.expenses, catFilter]);

  const openAdd = () => {
    setEditing(null);
    setTitle('');
    setCategory('Maintenance');
    setAmount('');
    setDate(today);
    setMethod('UPI');
    setDescription('');
    setReceiptUrl('');
    setReceiptName('');
    setFormOpen(true);
  };

  const openEdit = (e: ExpenseRecord) => {
    setEditing(e);
    setTitle(e.title);
    setCategory(e.category);
    setAmount(String(e.amount));
    setDate(e.date);
    setMethod(e.method);
    setDescription(e.description ?? '');
    setReceiptUrl(e.receiptUrl ?? '');
    setReceiptName(e.receiptName ?? '');
    setFormOpen(true);
  };

  const handleReceiptChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await readFileAsDataUrl(file, 2);
      setReceiptUrl(url);
      setReceiptName(file.name);
    } catch (err) {
      showToast('Attachment failed', err instanceof Error ? err.message : 'File too large', 'danger');
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || Number(amount) <= 0) return;
    const payload = {
      title: title.trim(),
      category,
      amount: Math.round(Number(amount)),
      date,
      method,
      description: description.trim() || undefined,
      receiptUrl: receiptUrl || undefined,
      receiptName: receiptName || undefined,
    };
    if (editing) {
      updateExpense(editing.id, payload);
    } else {
      addExpense(payload);
    }
    setFormOpen(false);
  };

  const isDark = db.gymSettings.theme !== 'light';

  return (
    <div className="space-y-5">
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        <StatCard label="Daily Expenses" value={formatCurrency(summary.daily, sym)} hint={formatDisplayDate(today)} icon={<Wallet className="w-4 h-4" />} />
        <StatCard label="Monthly Expenses" value={formatCurrency(summary.monthly, sym)} hint="Current month total" icon={<Wallet className="w-4 h-4" />} accent="amber" />
        <StatCard label="Total Expenses" value={formatCurrency(summary.total, sym)} hint={`${db.expenses.length} recorded entries`} icon={<Wallet className="w-4 h-4" />} accent="crimson" />
      </section>

      {/* Category Breakdown Chart */}
      {breakdownData.length > 0 && (
        <section className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#131317] border border-black/8 dark:border-white/8">
          <div className="mb-3">
            <h3 className="font-display text-base font-bold">Expense Category Breakdown</h3>
            <p className="text-xs text-zinc-500">Total spend by operational category ({sym})</p>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={breakdownData} layout="vertical" margin={{ top: 4, right: 16, left: 20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.07)'} horizontal={false} />
                <XAxis type="number" tick={{ fill: isDark ? '#9898A6' : '#5A5A68', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="category" width={92} tick={{ fill: isDark ? '#E4E4E7' : '#27272A', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: isDark ? '#18181D' : '#FFFFFF',
                    border: isDark ? '1px solid rgba(255,255,255,0.12)' : '1px solid rgba(0,0,0,0.12)',
                    borderRadius: '10px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="amount" name="Spend" fill="#E11D48" radius={[0, 6, 6, 0]} maxBarSize={22} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value as typeof catFilter)}
          aria-label="Filter by category"
          className="min-h-[44px] px-3 rounded-xl bg-white dark:bg-[#131317] border border-black/10 dark:border-white/10 text-xs font-medium"
        >
          <option value="all">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <button
          type="button"
          onClick={openAdd}
          className="min-h-[44px] px-4 rounded-xl bg-[#FF521B] hover:bg-[#E03E0D] text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          Add Expense
        </button>
      </div>

      {/* Expense Table */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={<Wallet className="w-6 h-6" />}
          title="No expenses found"
          description="Log rent, electricity, equipment, maintenance, or salary expenses."
          actionLabel="Add Expense"
          onAction={openAdd}
        />
      ) : (
        <div className="rounded-2xl bg-white dark:bg-[#131317] border border-black/8 dark:border-white/8 overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-black/8 dark:border-white/8 text-[11px] font-semibold text-zinc-500">
                <th className="py-3 px-4">Title</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Method</th>
                <th className="py-3 px-4 text-right">Amount</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/6 dark:divide-white/6 text-xs">
              {filtered.map((exp) => (
                <tr key={exp.id} className="hover:bg-black/2 dark:hover:bg-white/3">
                  <td className="py-3 px-4">
                    <p className="font-semibold text-zinc-900 dark:text-white">{exp.title}</p>
                    {exp.description && <p className="text-[11px] text-zinc-500 truncate max-w-[240px]">{exp.description}</p>}
                  </td>
                  <td className="py-3 px-4 text-zinc-600 dark:text-zinc-300 whitespace-nowrap">{exp.category}</td>
                  <td className="py-3 px-4 font-mono tabular-nums whitespace-nowrap">{formatDisplayDate(exp.date)}</td>
                  <td className="py-3 px-4 whitespace-nowrap">{exp.method}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-[#E11D48] whitespace-nowrap">
                    {formatCurrency(exp.amount, sym)}
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center justify-end gap-1">
                      {exp.receiptUrl && (
                        <button
                          type="button"
                          onClick={() => setPreviewReceipt(exp)}
                          className="p-2 rounded-lg hover:bg-black/6 dark:hover:bg-white/8 text-[#FF521B]"
                          title="View receipt attachment"
                        >
                          <Paperclip className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openEdit(exp)}
                        className="p-2 rounded-lg hover:bg-black/6 dark:hover:bg-white/8 text-zinc-600 dark:text-zinc-300"
                        title="Edit"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(exp)}
                        className="p-2 rounded-lg hover:bg-[#E11D48]/12 text-[#E11D48]"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Add/Edit Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Edit Expense' : 'Add Expense'}
        size="md"
        footer={
          <>
            <button type="button" onClick={() => setFormOpen(false)} className="min-h-[42px] px-4 rounded-xl bg-black/5 dark:bg-white/8 text-sm font-medium">
              Cancel
            </button>
            <button type="submit" form="exp-form" className="min-h-[42px] px-5 rounded-xl bg-[#FF521B] hover:bg-[#E03E0D] text-white text-sm font-semibold">
              {editing ? 'Save Changes' : 'Save Expense'}
            </button>
          </>
        }
      >
        <form id="exp-form" onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-zinc-500 mb-1">Expense Title *</label>
            <input required value={title} onChange={(e) => setTitle(e.target.value)} className="w-full min-h-[44px] px-3.5 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-500 mb-1">Category</label>
              <select value={category} onChange={(e) => setCategory(e.target.value as ExpenseCategory)} className="w-full min-h-[44px] px-3 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10">
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-500 mb-1">Amount ({sym}) *</label>
              <input required type="number" min={1} value={amount} onChange={(e) => setAmount(e.target.value)} className="w-full min-h-[44px] px-3.5 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10 font-mono" />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-500 mb-1">Date</label>
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full min-h-[44px] px-3.5 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10" />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-500 mb-1">Payment Method</label>
              <select value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)} className="w-full min-h-[44px] px-3 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10">
                <option value="UPI">UPI</option>
                <option value="Cash">Cash</option>
                <option value="Card">Card</option>
                <option value="Bank Transfer">Bank Transfer</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-500 mb-1">Description</label>
            <textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} className="w-full p-3.5 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10" />
          </div>
          <div>
            <label className="inline-flex items-center gap-2 min-h-[42px] px-4 rounded-xl bg-black/5 dark:bg-white/8 text-xs font-semibold cursor-pointer">
              <Upload className="w-4 h-4" />
              {receiptName ? `Attached: ${receiptName}` : 'Attach Receipt (Image/PDF)'}
              <input type="file" accept="image/*,.pdf" onChange={handleReceiptChange} className="sr-only" />
            </label>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(previewReceipt)} onClose={() => setPreviewReceipt(null)} title={previewReceipt?.title ?? 'Receipt'} size="md">
        {previewReceipt?.receiptUrl?.startsWith('data:image') ? (
          <img src={previewReceipt.receiptUrl} alt={previewReceipt.title} className="w-full rounded-xl" />
        ) : (
          <div className="p-6 text-center space-y-3">
            <p className="text-sm text-zinc-500">{previewReceipt?.receiptName || 'Attached file'}</p>
            {previewReceipt?.receiptUrl && (
              <a
                href={previewReceipt.receiptUrl}
                download={previewReceipt.receiptName || 'receipt'}
                className="inline-flex min-h-[42px] px-4 items-center rounded-xl bg-[#FF521B] text-white text-xs font-semibold"
              >
                Download Attachment
              </a>
            )}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteExpense(deleteTarget.id)}
        title="Delete expense?"
        message={`Remove "${deleteTarget?.title ?? ''}" from expense records?`}
        confirmLabel="Delete Expense"
      />
    </div>
  );
}
