import { useMemo, useState } from 'react';
import { CalendarCheck, CheckCircle2, LogOut, Search, Trash2 } from 'lucide-react';
import { useGym } from '../context/GymContext';
import { currentMonthISO, formatDisplayDate, getEffectiveMemberStatus, todayISO } from '../utils/format';
import { Avatar } from '../components/ui/Avatar';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';

export function AttendancePage() {
  const { db, checkInMember, checkOutAttendance, deleteAttendance } = useGym();
  const today = todayISO();
  const thisMonth = currentMonthISO();

  const [tab, setTab] = useState<'today' | 'history' | 'report'>('today');
  const [search, setSearch] = useState('');
  const [historyDate, setHistoryDate] = useState('');
  const [duplicateTargetId, setDuplicateTargetId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const searchResults = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = db.members.filter((m) => {
      if (!q) return getEffectiveMemberStatus(m, today) === 'active';
      return (
        m.fullName.toLowerCase().includes(q) ||
        m.memberCode.toLowerCase().includes(q) ||
        m.phone.toLowerCase().includes(q)
      );
    });
    return list.slice(0, 8);
  }, [db.members, search, today]);

  const todayLogs = useMemo(
    () => db.attendance.filter((a) => a.date === today),
    [db.attendance, today]
  );

  const historyLogs = useMemo(() => {
    return db.attendance
      .filter((a) => (!historyDate ? true : a.date === historyDate))
      .slice(0, 80);
  }, [db.attendance, historyDate]);

  const daysElapsedInMonth = Math.max(1, new Date().getDate());

  const memberWiseReport = useMemo(() => {
    return db.members
      .map((m) => {
        const monthDays = new Set(
          db.attendance.filter((a) => a.memberId === m.id && a.date.startsWith(thisMonth)).map((a) => a.date)
        ).size;
        const pct = Math.min(100, Math.round((monthDays / daysElapsedInMonth) * 100));
        return { member: m, monthDays, pct };
      })
      .sort((a, b) => b.monthDays - a.monthDays);
  }, [db.members, db.attendance, thisMonth, daysElapsedInMonth]);

  const handleCheckIn = (memberId: string) => {
    const res = checkInMember(memberId, {
      allowDuplicate: db.gymSettings.allowDuplicateCheckInDefault,
    });
    if (!res.ok && res.duplicate) {
      setDuplicateTargetId(memberId);
    }
  };

  const todayCheckedInSet = useMemo(() => new Set(todayLogs.map((a) => a.memberId)), [todayLogs]);
  const duplicateMember = db.members.find((m) => m.id === duplicateTargetId);

  return (
    <div className="space-y-5">
      {/* Fast Mobile Check-in Panel */}
      <section className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#131317] border border-black/8 dark:border-white/8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
          <div>
            <h2 className="font-display text-base font-bold text-zinc-900 dark:text-white">
              Quick Check-In
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {formatDisplayDate(today)} · {todayCheckedInSet.size} unique member{todayCheckedInSet.size === 1 ? '' : 's'} checked in today
            </p>
          </div>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search member by name, ID (RG-1001), or phone..."
            className="w-full min-h-[46px] pl-10 pr-4 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10 focus:border-[#FF521B] focus:outline-none text-sm"
          />
        </div>

        <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {searchResults.map((m) => {
            const eff = getEffectiveMemberStatus(m, today);
            const already = todayCheckedInSet.has(m.id);
            return (
              <div
                key={m.id}
                className="p-3 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/6 dark:border-white/6 flex items-center justify-between gap-2.5"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Avatar name={m.fullName} src={m.photoUrl} size="sm" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold truncate text-zinc-900 dark:text-white">
                      {m.fullName}
                    </p>
                    <p className="text-[11px] font-mono text-zinc-500 truncate">
                      {m.memberCode} ·{' '}
                      <span className={eff === 'expired' ? 'text-[#E11D48]' : ''}>{eff}</span>
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleCheckIn(m.id)}
                  className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    already
                      ? 'bg-black/8 dark:bg-white/10 text-zinc-600 dark:text-zinc-300'
                      : 'bg-[#FF521B] hover:bg-[#E03E0D] text-white'
                  }`}
                >
                  {already ? 'In' : 'Check In'}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-black/5 dark:bg-white/6">
          {(
            [
              { id: 'today', label: `Today (${todayLogs.length})` },
              { id: 'history', label: 'History' },
              { id: 'report', label: 'Monthly %' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                tab === t.id
                  ? 'bg-white dark:bg-[#FF521B] text-zinc-900 dark:text-white shadow-sm'
                  : 'text-zinc-600 dark:text-zinc-400'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === 'history' && (
          <input
            type="date"
            value={historyDate}
            onChange={(e) => setHistoryDate(e.target.value)}
            aria-label="Filter by date"
            className="min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#131317] border border-black/10 dark:border-white/10 text-xs"
          />
        )}
      </div>

      {/* Tab Content */}
      {tab === 'today' && (
        todayLogs.length === 0 ? (
          <EmptyState
            icon={<CalendarCheck className="w-6 h-6" />}
            title="No check-ins yet today"
            description="Search a member above and tap Check In to start recording today's attendance."
          />
        ) : (
          <div className="rounded-2xl bg-white dark:bg-[#131317] border border-black/8 dark:border-white/8 divide-y divide-black/6 dark:divide-white/6">
            {todayLogs.map((a) => (
              <div key={a.id} className="p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-zinc-900 dark:text-white truncate">
                    {a.memberName}
                  </p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 font-mono">
                    {a.memberCode} · In {a.checkInTime}
                    {a.checkOutTime ? ` · Out ${a.checkOutTime}` : ' · On floor'}
                    {a.overrideDuplicate ? ' · Duplicate allowed' : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {!a.checkOutTime ? (
                    <button
                      type="button"
                      onClick={() => checkOutAttendance(a.id)}
                      className="min-h-[38px] px-3 rounded-xl bg-black/6 dark:bg-white/10 hover:bg-[#FF521B] hover:text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
                    >
                      <LogOut className="w-3.5 h-3.5" /> Check Out
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs text-zinc-500">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#FF521B]" /> Done
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => setDeleteId(a.id)}
                    className="min-w-[36px] min-h-[36px] rounded-lg hover:bg-[#E11D48]/12 text-zinc-400 hover:text-[#E11D48] flex items-center justify-center"
                    aria-label="Delete log"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {tab === 'history' && (
        <div className="rounded-2xl bg-white dark:bg-[#131317] border border-black/8 dark:border-white/8 overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-black/8 dark:border-white/8 text-[11px] font-semibold text-zinc-500">
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Member</th>
                <th className="py-3 px-4">Check In</th>
                <th className="py-3 px-4">Check Out</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/6 dark:divide-white/6 text-xs">
              {historyLogs.length === 0 ? (
                <tr><td colSpan={5} className="py-8 text-center text-zinc-500">No logs for the selected filter.</td></tr>
              ) : (
                historyLogs.map((a) => (
                  <tr key={a.id}>
                    <td className="py-3 px-4 font-mono tabular-nums">{formatDisplayDate(a.date)}</td>
                    <td className="py-3 px-4 font-semibold text-zinc-900 dark:text-white">
                      {a.memberName} <span className="font-mono text-zinc-500 font-normal">· {a.memberCode}</span>
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums">{a.checkInTime}</td>
                    <td className="py-3 px-4 font-mono tabular-nums">{a.checkOutTime ?? '—'}</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setDeleteId(a.id)}
                        className="p-1.5 rounded-lg text-zinc-400 hover:text-[#E11D48] hover:bg-[#E11D48]/10"
                        aria-label="Delete attendance"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'report' && (
        <div className="rounded-2xl bg-white dark:bg-[#131317] border border-black/8 dark:border-white/8 overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-black/8 dark:border-white/8 text-[11px] font-semibold text-zinc-500">
                <th className="py-3 px-4">Member</th>
                <th className="py-3 px-4">Plan</th>
                <th className="py-3 px-4 text-right">Days Present</th>
                <th className="py-3 px-4 text-right">Attendance %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/6 dark:divide-white/6 text-xs">
              {memberWiseReport.map(({ member, monthDays, pct }) => (
                <tr key={member.id}>
                  <td className="py-3 px-4 font-semibold text-zinc-900 dark:text-white">
                    {member.fullName}{' '}
                    <span className="font-mono text-zinc-500 font-normal">· {member.memberCode}</span>
                  </td>
                  <td className="py-3 px-4 text-zinc-500">{member.planName}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">
                    {monthDays} / {daysElapsedInMonth}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-2">
                      <div className="w-16 h-1.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                        <div className="h-full bg-[#FF521B] rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                      <span className="font-mono tabular-nums font-bold w-9 text-right">{pct}%</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(duplicateTargetId)}
        onClose={() => setDuplicateTargetId(null)}
        onConfirm={() => {
          if (duplicateTargetId) checkInMember(duplicateTargetId, { allowDuplicate: true });
        }}
        title="Duplicate check-in detected"
        message={`${duplicateMember?.fullName ?? 'This member'} has already checked in today. Do you explicitly want to record another check-in?`}
        confirmLabel="Allow Check-In"
        danger={false}
      />

      <ConfirmDialog
        open={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        onConfirm={() => deleteId && deleteAttendance(deleteId)}
        title="Delete attendance log?"
        message="This will remove the check-in entry from today's count and attendance reports."
        confirmLabel="Delete"
      />
    </div>
  );
}
