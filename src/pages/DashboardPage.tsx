import { useMemo } from 'react';
import {
  AlertCircle,
  BarChart3,
  CalendarCheck,
  Clock,
  CreditCard,
  IndianRupee,
  TrendingUp,
  UserCheck,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useGym } from '../context/GymContext';
import {
  addDaysISO,
  currentMonthISO,
  daysBetween,
  formatCurrency,
  formatDisplayDate,
  getEffectiveMemberStatus,
  getLastNMonths,
  getMonthLabel,
  isExpiringSoon,
  todayISO,
} from '../utils/format';
import { ROLE_PERMISSIONS } from '../utils/permissions';
import { StatCard } from '../components/ui/StatCard';

const CHART_COLORS = ['#FF521B', '#E11D48', '#F59E0B', '#E4E4E7', '#71717A'];

export function DashboardPage() {
  const { db, currentUser, setActiveRoute } = useGym();
  const sym = db.gymSettings.currencySymbol;
  const today = todayISO();
  const thisMonth = currentMonthISO();
  const perms = currentUser ? ROLE_PERMISSIONS[currentUser.role] : ROLE_PERMISSIONS.trainer;

  const stats = useMemo(() => {
    const totalMembers = db.members.length;
    const activeMembers = db.members.filter((m) => getEffectiveMemberStatus(m, today) === 'active').length;
    const expiredMembers = db.members.filter((m) => getEffectiveMemberStatus(m, today) === 'expired').length;
    const expiringSoonList = db.members
      .filter((m) => isExpiringSoon(m, db.gymSettings.expiryReminderDays || 7, today))
      .sort((a, b) => a.membershipExpiryDate.localeCompare(b.membershipExpiryDate));

    const todayAttendance = db.attendance.filter((a) => a.date === today);
    const uniqueCheckedInToday = new Set(todayAttendance.map((a) => a.memberId)).size;

    const monthlyRevenue = db.payments
      .filter((p) => p.paymentDate.startsWith(thisMonth))
      .reduce((sum, p) => sum + p.amountPaid, 0);

    const pendingPaymentsList = db.members.filter((m) => m.pendingAmount > 0);
    const pendingPayments = pendingPaymentsList.reduce((sum, m) => sum + m.pendingAmount, 0);

    const monthlyExpenses = db.expenses
      .filter((e) => e.date.startsWith(thisMonth))
      .reduce((sum, e) => sum + e.amount, 0);

    const totalExpenses = db.expenses.reduce((sum, e) => sum + e.amount, 0);
    const monthlyProfit = monthlyRevenue - monthlyExpenses;

    return {
      totalMembers,
      activeMembers,
      expiredMembers,
      expiringSoonList,
      todayAttendanceCount: uniqueCheckedInToday,
      todayCheckInsTotal: todayAttendance.length,
      monthlyRevenue,
      pendingPayments,
      pendingPaymentsList,
      monthlyExpenses,
      totalExpenses,
      monthlyProfit,
    };
  }, [db.members, db.attendance, db.payments, db.expenses, db.gymSettings.expiryReminderDays, today, thisMonth]);

  const revenueSeries = useMemo(() => {
    const months = getLastNMonths(6);
    return months.map((ym) => {
      const revenue = db.payments
        .filter((p) => p.paymentDate.startsWith(ym))
        .reduce((sum, p) => sum + p.amountPaid, 0);
      const expense = db.expenses
        .filter((e) => e.date.startsWith(ym))
        .reduce((sum, e) => sum + e.amount, 0);
      return { month: getMonthLabel(ym), revenue, expense };
    });
  }, [db.payments, db.expenses]);

  const growthSeries = useMemo(() => {
    const months = getLastNMonths(6);
    return months.map((ym) => {
      const endOfMonth = `${ym}-31`;
      const count = db.members.filter((m) => m.joiningDate <= endOfMonth).length;
      return { month: getMonthLabel(ym), members: count };
    });
  }, [db.members]);

  const attendanceSeries = useMemo(() => {
    const days: { day: string; count: number }[] = [];
    for (let i = 9; i >= 0; i--) {
      const dateStr = addDaysISO(today, -i);
      const d = new Date(`${dateStr}T00:00:00`);
      const label = d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
      const count = new Set(db.attendance.filter((a) => a.date === dateStr).map((a) => a.memberId)).size;
      days.push({ day: label, count });
    }
    return days;
  }, [db.attendance, today]);

  const planDistribution = useMemo(() => {
    const counts = new Map<string, number>();
    db.members.forEach((m) => {
      counts.set(m.planName, (counts.get(m.planName) ?? 0) + 1);
    });
    return Array.from(counts.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [db.members]);

  const quickActions = [
    { label: 'Add Member', icon: UserPlus, route: 'members' as const, show: true, primary: true },
    { label: 'Mark Attendance', icon: CalendarCheck, route: 'attendance' as const, show: true },
    { label: 'Collect Payment', icon: CreditCard, route: 'payments' as const, show: perms.canCollectPayments },
    { label: 'Add Expense', icon: Wallet, route: 'expenses' as const, show: perms.canManageExpenses },
    { label: 'View Reports', icon: BarChart3, route: 'reports' as const, show: perms.canExportReports },
  ].filter((a) => a.show);

  const isDark = db.gymSettings.theme !== 'light';
  const gridColor = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.07)';
  const tickColor = isDark ? '#9898A6' : '#5A5A68';
  const tooltipStyle = {
    backgroundColor: isDark ? '#18181D' : '#FFFFFF',
    border: isDark ? '1px solid rgba(255,255,255,0.12)' : '1px solid rgba(0,0,0,0.12)',
    borderRadius: '12px',
    color: isDark ? '#FFFFFF' : '#111115',
    fontSize: '12px',
  };

  return (
    <div className="space-y-6">
      {/* Greeting & Quick Actions */}
      <section className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-zinc-900 dark:text-white">
            Good day, {currentUser?.name.split(' ')[0] ?? 'Team'}
          </h2>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            {db.gymSettings.gymName} · {formatDisplayDate(today)} · All metrics computed live from stored records
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {quickActions.map((act) => {
            const Icon = act.icon;
            return (
              <button
                key={act.label}
                type="button"
                onClick={() => setActiveRoute(act.route)}
                className={`min-h-[42px] px-3.5 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 ${
                  act.primary
                    ? 'bg-[#FF521B] hover:bg-[#E03E0D] text-white'
                    : 'bg-white dark:bg-[#131317] border border-black/10 dark:border-white/10 text-zinc-800 dark:text-zinc-200 hover:border-[#FF521B]/50'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {act.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* 9 Real KPI Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4" aria-label="Key metrics">
        <StatCard
          label="Total Members"
          value={stats.totalMembers}
          hint={`${db.membershipPlans.filter((p) => p.status === 'active').length} active plans`}
          icon={<Users className="w-4 h-4" />}
          onClick={() => setActiveRoute('members')}
        />
        <StatCard
          label="Active Members"
          value={stats.activeMembers}
          hint={
            stats.totalMembers > 0
              ? `${Math.round((stats.activeMembers / stats.totalMembers) * 100)}% of total`
              : 'No members yet'
          }
          icon={<UserCheck className="w-4 h-4" />}
          accent="flame"
          onClick={() => setActiveRoute('members')}
        />
        <StatCard
          label="Expired Memberships"
          value={stats.expiredMembers}
          hint="Needs renewal follow-up"
          icon={<AlertCircle className="w-4 h-4" />}
          accent="crimson"
          onClick={() => setActiveRoute('members')}
        />
        <StatCard
          label={`Expiring Soon (${db.gymSettings.expiryReminderDays || 7}d)`}
          value={stats.expiringSoonList.length}
          hint="Upcoming renewals"
          icon={<Clock className="w-4 h-4" />}
          accent="amber"
          onClick={() => setActiveRoute('notifications')}
        />
        <StatCard
          label="Today's Attendance"
          value={stats.todayAttendanceCount}
          hint={`${stats.todayCheckInsTotal} check-in logs today`}
          icon={<CalendarCheck className="w-4 h-4" />}
          accent="flame"
          onClick={() => setActiveRoute('attendance')}
        />
        <StatCard
          label="Monthly Revenue"
          value={formatCurrency(stats.monthlyRevenue, sym)}
          hint={`Collected in ${getMonthLabel(thisMonth)}`}
          icon={<IndianRupee className="w-4 h-4" />}
          accent="flame"
          onClick={() => perms.canCollectPayments && setActiveRoute('payments')}
        />
        <StatCard
          label="Pending Payments"
          value={formatCurrency(stats.pendingPayments, sym)}
          hint={`${stats.pendingPaymentsList.length} members with balance`}
          icon={<CreditCard className="w-4 h-4" />}
          accent="amber"
          onClick={() => perms.canCollectPayments && setActiveRoute('payments')}
        />
        <StatCard
          label="Total Expenses"
          value={formatCurrency(stats.totalExpenses, sym)}
          hint={`${formatCurrency(stats.monthlyExpenses, sym)} this month`}
          icon={<Wallet className="w-4 h-4" />}
          accent="crimson"
          onClick={() => perms.canManageExpenses && setActiveRoute('expenses')}
        />
        <StatCard
          label="Monthly Profit"
          value={formatCurrency(stats.monthlyProfit, sym)}
          hint={stats.monthlyProfit >= 0 ? 'Positive net cashflow' : 'Net deficit this month'}
          icon={<TrendingUp className="w-4 h-4" />}
          accent={stats.monthlyProfit >= 0 ? 'flame' : 'crimson'}
          onClick={() => perms.canExportReports && setActiveRoute('reports')}
        />
      </section>

      {/* 4 Interactive Charts */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Monthly Revenue vs Expenses */}
        <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#131317] border border-black/8 dark:border-white/8">
          <div className="mb-4">
            <h3 className="font-display text-base font-bold text-zinc-900 dark:text-white">
              Monthly Revenue vs Expenses
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Last 6 months cashflow ({sym})
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueSeries} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#FF521B" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#FF521B" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="expGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#E11D48" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#E11D48" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="month" tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Area type="monotone" dataKey="revenue" name="Revenue" stroke="#FF521B" strokeWidth={2.2} fill="url(#revGrad)" />
                <Area type="monotone" dataKey="expense" name="Expenses" stroke="#E11D48" strokeWidth={2} fill="url(#expGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Membership Growth */}
        <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#131317] border border-black/8 dark:border-white/8">
          <div className="mb-4">
            <h3 className="font-display text-base font-bold text-zinc-900 dark:text-white">
              Membership Growth
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Cumulative member count over last 6 months
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={growthSeries} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="month" tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Line
                  type="monotone"
                  dataKey="members"
                  name="Total Members"
                  stroke="#FF521B"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#FF521B', strokeWidth: 0 }}
                  activeDot={{ r: 6, fill: '#E11D48' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Daily Attendance Chart */}
        <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#131317] border border-black/8 dark:border-white/8">
          <div className="mb-4">
            <h3 className="font-display text-base font-bold text-zinc-900 dark:text-white">
              Daily Attendance Trend
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Unique member check-ins over the past 10 days
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={attendanceSeries} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="day" tick={{ fill: tickColor, fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="count" name="Members Checked In" fill="#FF521B" radius={[6, 6, 0, 0]} maxBarSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Plan Distribution */}
        <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#131317] border border-black/8 dark:border-white/8">
          <div className="mb-4">
            <h3 className="font-display text-base font-bold text-zinc-900 dark:text-white">
              Membership Plan Distribution
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Active and historical member share by plan
            </p>
          </div>
          {planDistribution.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-sm text-zinc-500">
              Add members to see plan distribution.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={planDistribution}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={56}
                    outerRadius={86}
                    paddingAngle={3}
                    strokeWidth={0}
                  >
                    {planDistribution.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </section>

      {/* Actionable Follow-up Lists */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#131317] border border-black/8 dark:border-white/8">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="font-display text-base font-bold text-zinc-900 dark:text-white">
                Expiring Soon
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Renewals due within {db.gymSettings.expiryReminderDays || 7} days
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveRoute('members')}
              className="text-xs font-semibold text-[#FF521B] hover:underline whitespace-nowrap"
            >
              View all
            </button>
          </div>
          {stats.expiringSoonList.length === 0 ? (
            <p className="py-8 text-center text-sm text-zinc-500 dark:text-zinc-400">
              No memberships expiring in the next {db.gymSettings.expiryReminderDays || 7} days.
            </p>
          ) : (
            <div className="divide-y divide-black/6 dark:divide-white/6">
              {stats.expiringSoonList.slice(0, 5).map((m) => {
                const daysLeft = daysBetween(today, m.membershipExpiryDate);
                return (
                  <div key={m.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-zinc-900 dark:text-white truncate">
                        {m.fullName}
                      </p>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                        {m.memberCode} · {m.planName} · {m.phone}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-mono tabular-nums text-xs font-bold text-amber-500">
                        {daysLeft === 0 ? 'Today' : `${daysLeft}d left`}
                      </p>
                      <p className="text-[11px] text-zinc-500">{formatDisplayDate(m.membershipExpiryDate)}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#131317] border border-black/8 dark:border-white/8">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="font-display text-base font-bold text-zinc-900 dark:text-white">
                Pending Balances
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Members with outstanding fees
              </p>
            </div>
            {perms.canCollectPayments && (
              <button
                type="button"
                onClick={() => setActiveRoute('payments')}
                className="text-xs font-semibold text-[#FF521B] hover:underline whitespace-nowrap"
              >
                Collect
              </button>
            )}
          </div>
          {stats.pendingPaymentsList.length === 0 ? (
            <p className="py-8 text-center text-sm text-zinc-500 dark:text-zinc-400">
              All member accounts are settled.
            </p>
          ) : (
            <div className="divide-y divide-black/6 dark:divide-white/6">
              {stats.pendingPaymentsList.slice(0, 5).map((m) => (
                <div key={m.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-zinc-900 dark:text-white truncate">
                      {m.fullName}
                    </p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                      {m.memberCode} · {m.planName} · Paid {formatCurrency(m.paidAmount, sym)}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono tabular-nums text-xs font-bold text-[#E11D48]">
                      {formatCurrency(m.pendingAmount, sym)}
                    </p>
                    <p className="text-[11px] text-zinc-500">Due</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
