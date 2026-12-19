import { useMemo, useState } from 'react';
import { BarChart3, Download, FileSpreadsheet } from 'lucide-react';
import { useGym } from '../context/GymContext';
import {
  currentMonthISO,
  formatCurrency,
  formatDisplayDate,
  getEffectiveMemberStatus,
  getStartOfWeekISO,
  todayISO,
} from '../utils/format';
import { exportReportExcel, exportReportPDF } from '../utils/exporters';

type ReportType =
  | 'total_members'
  | 'active_members'
  | 'expired_members'
  | 'new_joinings'
  | 'renewals'
  | 'attendance'
  | 'payments'
  | 'pending_payments'
  | 'expenses'
  | 'profit_loss';

type DatePreset = 'today' | 'week' | 'month' | 'all' | 'custom';

const REPORT_LIST: { id: ReportType; label: string }[] = [
  { id: 'total_members', label: 'Total Member Report' },
  { id: 'active_members', label: 'Active Member Report' },
  { id: 'expired_members', label: 'Expired Membership Report' },
  { id: 'new_joinings', label: 'New Joining Report' },
  { id: 'renewals', label: 'Membership Renewal Report' },
  { id: 'attendance', label: 'Attendance Report' },
  { id: 'payments', label: 'Payment Report' },
  { id: 'pending_payments', label: 'Pending Payment Report' },
  { id: 'expenses', label: 'Expense Report' },
  { id: 'profit_loss', label: 'Profit & Loss Report' },
];

export function ReportsPage() {
  const { db } = useGym();
  const sym = db.gymSettings.currencySymbol;
  const pdfSym = sym === '₹' ? 'Rs. ' : `${sym} `;
  const today = todayISO();

  const [reportType, setReportType] = useState<ReportType>('profit_loss');
  const [preset, setPreset] = useState<DatePreset>('month');
  const [customFrom, setCustomFrom] = useState(`${currentMonthISO()}-01`);
  const [customTo, setCustomTo] = useState(today);

  const range = useMemo(() => {
    if (preset === 'today') return { from: today, to: today, label: `Today (${formatDisplayDate(today)})` };
    if (preset === 'week') {
      const s = getStartOfWeekISO(today);
      return { from: s, to: today, label: `This Week (${formatDisplayDate(s)} – ${formatDisplayDate(today)})` };
    }
    if (preset === 'month') {
      const s = `${currentMonthISO()}-01`;
      return { from: s, to: today, label: `This Month (${formatDisplayDate(s)} – ${formatDisplayDate(today)})` };
    }
    if (preset === 'custom') {
      return {
        from: customFrom,
        to: customTo,
        label: `Custom (${formatDisplayDate(customFrom)} – ${formatDisplayDate(customTo)})`,
      };
    }
    return { from: '2000-01-01', to: '2099-12-31', label: 'All Time' };
  }, [preset, customFrom, customTo, today]);

  const inRange = (isoDate: string) => {
    const d = isoDate.slice(0, 10);
    return d >= range.from && d <= range.to;
  };

  const reportData = useMemo((): {
    title: string;
    columns: string[];
    rows: (string | number)[][];
    pdfRows: (string | number)[][];
    summary: string;
  } => {
    const title = REPORT_LIST.find((r) => r.id === reportType)?.label ?? 'Report';

    switch (reportType) {
      case 'total_members': {
        const list = db.members;
        return {
          title,
          columns: ['Member ID', 'Name', 'Phone', 'Plan', 'Joined', 'Expiry', 'Status'],
          rows: list.map((m) => [m.memberCode, m.fullName, m.phone, m.planName, m.joiningDate, m.membershipExpiryDate, getEffectiveMemberStatus(m)]),
          pdfRows: list.map((m) => [m.memberCode, m.fullName, m.phone, m.planName, formatDisplayDate(m.joiningDate), formatDisplayDate(m.membershipExpiryDate), getEffectiveMemberStatus(m).toUpperCase()]),
          summary: `Total registered members: ${list.length}`,
        };
      }
      case 'active_members': {
        const list = db.members.filter((m) => getEffectiveMemberStatus(m) === 'active');
        return {
          title,
          columns: ['Member ID', 'Name', 'Phone', 'Plan', 'Expiry', 'Balance'],
          rows: list.map((m) => [m.memberCode, m.fullName, m.phone, m.planName, m.membershipExpiryDate, m.pendingAmount]),
          pdfRows: list.map((m) => [m.memberCode, m.fullName, m.phone, m.planName, formatDisplayDate(m.membershipExpiryDate), `${pdfSym}${m.pendingAmount}`]),
          summary: `Active members: ${list.length}`,
        };
      }
      case 'expired_members': {
        const list = db.members.filter((m) => getEffectiveMemberStatus(m) === 'expired');
        return {
          title,
          columns: ['Member ID', 'Name', 'Phone', 'Plan', 'Expired On', 'Balance'],
          rows: list.map((m) => [m.memberCode, m.fullName, m.phone, m.planName, m.membershipExpiryDate, m.pendingAmount]),
          pdfRows: list.map((m) => [m.memberCode, m.fullName, m.phone, m.planName, formatDisplayDate(m.membershipExpiryDate), `${pdfSym}${m.pendingAmount}`]),
          summary: `Expired memberships requiring follow-up: ${list.length}`,
        };
      }
      case 'new_joinings': {
        const list = db.members.filter((m) => inRange(m.joiningDate));
        return {
          title,
          columns: ['Member ID', 'Name', 'Phone', 'Plan', 'Joining Date', 'Fee Paid'],
          rows: list.map((m) => [m.memberCode, m.fullName, m.phone, m.planName, m.joiningDate, m.paidAmount]),
          pdfRows: list.map((m) => [m.memberCode, m.fullName, m.phone, m.planName, formatDisplayDate(m.joiningDate), `${pdfSym}${m.paidAmount}`]),
          summary: `New members joined in range: ${list.length}`,
        };
      }
      case 'renewals': {
        const list = db.memberships.filter((ms) => ms.type === 'renewal' && inRange(ms.startDate));
        const total = list.reduce((s, x) => s + x.paidAmount, 0);
        return {
          title,
          columns: ['Member', 'Plan', 'Start Date', 'Expiry Date', 'Fee', 'Paid'],
          rows: list.map((ms) => [ms.memberName, ms.planName, ms.startDate, ms.expiryDate, ms.amount, ms.paidAmount]),
          pdfRows: list.map((ms) => [ms.memberName, ms.planName, formatDisplayDate(ms.startDate), formatDisplayDate(ms.expiryDate), `${pdfSym}${ms.amount}`, `${pdfSym}${ms.paidAmount}`]),
          summary: `Renewals: ${list.length} | Collected: ${pdfSym}${total.toLocaleString('en-IN')}`,
        };
      }
      case 'attendance': {
        const list = db.attendance.filter((a) => inRange(a.date));
        const unique = new Set(list.map((a) => `${a.memberId}_${a.date}`)).size;
        return {
          title,
          columns: ['Date', 'Member ID', 'Member', 'Check In', 'Check Out'],
          rows: list.map((a) => [a.date, a.memberCode, a.memberName, a.checkInTime, a.checkOutTime ?? '—']),
          pdfRows: list.map((a) => [formatDisplayDate(a.date), a.memberCode, a.memberName, a.checkInTime, a.checkOutTime ?? '—']),
          summary: `Total check-in logs: ${list.length} | Unique member-days: ${unique}`,
        };
      }
      case 'payments': {
        const list = db.payments.filter((p) => inRange(p.paymentDate));
        const total = list.reduce((s, p) => s + p.amountPaid, 0);
        return {
          title,
          columns: ['Receipt No', 'Date', 'Member', 'Method', 'Txn Ref', 'Paid'],
          rows: list.map((p) => [p.receiptNo, p.paymentDate, p.memberName, p.method, p.transactionId ?? '—', p.amountPaid]),
          pdfRows: list.map((p) => [p.receiptNo, formatDisplayDate(p.paymentDate), p.memberName, p.method, p.transactionId ?? '—', `${pdfSym}${p.amountPaid}`]),
          summary: `Transactions: ${list.length} | Total Collected: ${pdfSym}${total.toLocaleString('en-IN')}`,
        };
      }
      case 'pending_payments': {
        const list = db.members.filter((m) => m.pendingAmount > 0);
        const total = list.reduce((s, m) => s + m.pendingAmount, 0);
        return {
          title,
          columns: ['Member ID', 'Name', 'Phone', 'Plan', 'Total Fee', 'Paid', 'Pending'],
          rows: list.map((m) => [m.memberCode, m.fullName, m.phone, m.planName, m.totalFee, m.paidAmount, m.pendingAmount]),
          pdfRows: list.map((m) => [m.memberCode, m.fullName, m.phone, m.planName, `${pdfSym}${m.totalFee}`, `${pdfSym}${m.paidAmount}`, `${pdfSym}${m.pendingAmount}`]),
          summary: `Members with dues: ${list.length} | Total Pending: ${pdfSym}${total.toLocaleString('en-IN')}`,
        };
      }
      case 'expenses': {
        const list = db.expenses.filter((e) => inRange(e.date));
        const total = list.reduce((s, e) => s + e.amount, 0);
        return {
          title,
          columns: ['Date', 'Title', 'Category', 'Method', 'Amount'],
          rows: list.map((e) => [e.date, e.title, e.category, e.method, e.amount]),
          pdfRows: list.map((e) => [formatDisplayDate(e.date), e.title, e.category, e.method, `${pdfSym}${e.amount}`]),
          summary: `Entries: ${list.length} | Total Expenses: ${pdfSym}${total.toLocaleString('en-IN')}`,
        };
      }
      case 'profit_loss':
      default: {
        const rev = db.payments.filter((p) => inRange(p.paymentDate)).reduce((s, p) => s + p.amountPaid, 0);
        const exp = db.expenses.filter((e) => inRange(e.date)).reduce((s, e) => s + e.amount, 0);
        const net = rev - exp;
        const rows: (string | number)[][] = [
          ['Total Revenue Collected', db.payments.filter((p) => inRange(p.paymentDate)).length + ' payments', rev],
          ['Total Expenses Recorded', db.expenses.filter((e) => inRange(e.date)).length + ' entries', exp],
          ['Net Profit / (Loss)', net >= 0 ? 'Surplus' : 'Deficit', net],
        ];
        return {
          title,
          columns: ['Line Item', 'Volume / Status', `Amount (${sym})`],
          rows,
          pdfRows: rows.map(([a, b, c]) => [a, b, `${pdfSym}${Number(c).toLocaleString('en-IN')}`]),
          summary: `Revenue: ${pdfSym}${rev.toLocaleString('en-IN')} | Expenses: ${pdfSym}${exp.toLocaleString('en-IN')} | Net: ${pdfSym}${net.toLocaleString('en-IN')}`,
        };
      }
    }
  }, [reportType, db, range, sym, pdfSym]);

  const profitStats = useMemo(() => {
    const rev = db.payments.filter((p) => inRange(p.paymentDate)).reduce((s, p) => s + p.amountPaid, 0);
    const exp = db.expenses.filter((e) => inRange(e.date)).reduce((s, e) => s + e.amount, 0);
    return { rev, exp, net: rev - exp };
  }, [db.payments, db.expenses, range]);

  return (
    <div className="space-y-5">
      {/* Controls */}
      <section className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#131317] border border-black/8 dark:border-white/8 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex-1 max-w-sm">
            <label className="block text-[11px] font-semibold text-zinc-500 mb-1">Report Type</label>
            <select
              value={reportType}
              onChange={(e) => setReportType(e.target.value as ReportType)}
              className="w-full min-h-[44px] px-3 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10 text-sm font-medium"
            >
              {REPORT_LIST.map((r) => (
                <option key={r.id} value={r.id}>{r.label}</option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-end gap-2">
            <button
              type="button"
              onClick={() =>
                exportReportPDF(
                  reportData.title,
                  range.label,
                  reportData.columns,
                  reportData.pdfRows,
                  db.gymSettings,
                  reportData.summary
                )
              }
              className="min-h-[44px] px-4 rounded-xl bg-[#FF521B] hover:bg-[#E03E0D] text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
            >
              <Download className="w-4 h-4" /> Export PDF
            </button>
            <button
              type="button"
              onClick={() =>
                exportReportExcel(reportData.title, reportData.columns, reportData.rows, reportData.title)
              }
              className="min-h-[44px] px-4 rounded-xl bg-black/6 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/15 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
            >
              <FileSpreadsheet className="w-4 h-4" /> Export Excel
            </button>
          </div>
        </div>

        {/* Date Filter Tabs */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-black/5 dark:bg-white/6 overflow-x-auto max-w-full">
            {(
              [
                { id: 'today', label: 'Today' },
                { id: 'week', label: 'This Week' },
                { id: 'month', label: 'This Month' },
                { id: 'all', label: 'All Time' },
                { id: 'custom', label: 'Custom' },
              ] as const
            ).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPreset(p.id)}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                  preset === p.id
                    ? 'bg-white dark:bg-[#FF521B] text-zinc-900 dark:text-white shadow-sm'
                    : 'text-zinc-600 dark:text-zinc-400'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {preset === 'custom' && (
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
                aria-label="From date"
                className="min-h-[38px] px-2.5 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10 text-xs"
              />
              <span className="text-xs text-zinc-500">to</span>
              <input
                type="date"
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
                aria-label="To date"
                className="min-h-[38px] px-2.5 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10 text-xs"
              />
            </div>
          )}
        </div>
      </section>

      {/* P&L Highlight strip */}
      {reportType === 'profit_loss' && (
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
          <div className="p-4 rounded-2xl bg-white dark:bg-[#131317] border border-black/8 dark:border-white/8">
            <p className="text-xs text-zinc-500">Revenue ({range.label})</p>
            <p className="font-mono tabular-nums text-2xl font-bold mt-1 text-[#FF521B]">
              {formatCurrency(profitStats.rev, sym)}
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-white dark:bg-[#131317] border border-black/8 dark:border-white/8">
            <p className="text-xs text-zinc-500">Expenses ({range.label})</p>
            <p className="font-mono tabular-nums text-2xl font-bold mt-1 text-[#E11D48]">
              {formatCurrency(profitStats.exp, sym)}
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-white dark:bg-[#131317] border border-black/8 dark:border-white/8">
            <p className="text-xs text-zinc-500">Net Profit / Loss</p>
            <p className={`font-mono tabular-nums text-2xl font-bold mt-1 ${profitStats.net >= 0 ? 'text-zinc-900 dark:text-white' : 'text-[#E11D48]'}`}>
              {formatCurrency(profitStats.net, sym)}
            </p>
          </div>
        </section>
      )}

      {/* Report Table */}
      <section className="rounded-2xl bg-white dark:bg-[#131317] border border-black/8 dark:border-white/8 overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 border-b border-black/8 dark:border-white/8 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-[#FF521B]" />
            <h3 className="font-display text-sm font-bold">{reportData.title}</h3>
          </div>
          <span className="text-xs text-zinc-500 font-mono">{reportData.rows.length} row(s) · {range.label}</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-black/8 dark:border-white/8 text-[11px] font-semibold text-zinc-500">
                {reportData.columns.map((col) => (
                  <th key={col} className="py-3 px-4 whitespace-nowrap">{col}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-black/6 dark:divide-white/6 text-xs">
              {reportData.rows.length === 0 ? (
                <tr>
                  <td colSpan={reportData.columns.length} className="py-10 text-center text-zinc-500">
                    No records match the selected date range.
                  </td>
                </tr>
              ) : (
                reportData.rows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-black/2 dark:hover:bg-white/3">
                    {row.map((cell, ci) => (
                      <td key={ci} className="py-3 px-4 font-mono tabular-nums whitespace-nowrap">
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
