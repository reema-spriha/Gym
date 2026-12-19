import React, { useState } from 'react';
import { Edit3, IndianRupee, Plus, Trash2, UserCog } from 'lucide-react';
import { useGym } from '../context/GymContext';
import { PaymentMethod, StaffDesignation, StaffMember, UserRole } from '../types/gym';
import { currentMonthISO, formatCurrency, formatDisplayDate, todayISO } from '../utils/format';
import { Avatar } from '../components/ui/Avatar';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';

export function StaffPage() {
  const { db, addStaff, updateStaff, deleteStaff, markStaffAttendance, recordSalaryPayment } = useGym();
  const sym = db.gymSettings.currencySymbol;
  const today = todayISO();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<StaffMember | null>(null);
  const [salaryTarget, setSalaryTarget] = useState<StaffMember | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<StaffMember | null>(null);

  // Staff form
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [designation, setDesignation] = useState<StaffDesignation>('Receptionist');
  const [role, setRole] = useState<UserRole>('receptionist');
  const [salary, setSalary] = useState('25000');
  const [joiningDate, setJoiningDate] = useState(today);
  const [specialization, setSpecialization] = useState('');
  const [availability, setAvailability] = useState('Mon–Sat · 06:00 AM – 02:00 PM');

  // Salary payout form
  const [salMonth, setSalMonth] = useState(currentMonthISO());
  const [salAmount, setSalAmount] = useState('');
  const [salMethod, setSalMethod] = useState<PaymentMethod>('Bank Transfer');
  const [salRef, setSalRef] = useState('');

  const openAdd = () => {
    setEditing(null);
    setName('');
    setPhone('');
    setEmail('');
    setDesignation('Receptionist');
    setRole('receptionist');
    setSalary('25000');
    setJoiningDate(today);
    setSpecialization('');
    setAvailability('Mon–Sat · 06:00 AM – 02:00 PM');
    setFormOpen(true);
  };

  const openEdit = (s: StaffMember) => {
    setEditing(s);
    setName(s.name);
    setPhone(s.phone);
    setEmail(s.email);
    setDesignation(s.designation);
    setRole(s.role);
    setSalary(String(s.salary));
    setJoiningDate(s.joiningDate);
    setSpecialization(s.specialization ?? '');
    setAvailability(s.availability ?? '');
    setFormOpen(true);
  };

  const openSalary = (s: StaffMember) => {
    setSalaryTarget(s);
    setSalMonth(currentMonthISO());
    setSalAmount(String(s.salary));
    setSalMethod('Bank Transfer');
    setSalRef('');
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const payload = {
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim(),
      designation,
      role,
      salary: Number(salary) || 0,
      joiningDate,
      specialization: specialization.trim() || undefined,
      availability: availability.trim() || undefined,
      active: true,
    };
    if (editing) {
      updateStaff(editing.id, payload);
    } else {
      addStaff(payload);
    }
    setFormOpen(false);
  };

  const handlePaySalary = (e: React.FormEvent) => {
    e.preventDefault();
    if (!salaryTarget || Number(salAmount) <= 0) return;
    recordSalaryPayment(salaryTarget.id, {
      month: salMonth,
      amount: Math.round(Number(salAmount)),
      paidDate: today,
      method: salMethod,
      reference: salRef.trim() || undefined,
    });
    setSalaryTarget(null);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          Manage Admin, Receptionist, and Trainer accounts, daily attendance, and monthly salary payouts.
        </p>
        <button
          type="button"
          onClick={openAdd}
          className="min-h-[44px] px-4 rounded-xl bg-[#FF521B] hover:bg-[#E03E0D] text-white text-sm font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Add Staff
        </button>
      </div>

      {db.staff.length === 0 ? (
        <EmptyState icon={<UserCog className="w-6 h-6" />} title="No staff added" description="Add trainers, receptionists, and admins." actionLabel="Add Staff" onAction={openAdd} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {db.staff.map((s) => {
            const todayAtt = s.attendance.find((a) => a.date === today);
            return (
              <div key={s.id} className="p-5 rounded-2xl bg-white dark:bg-[#131317] border border-black/8 dark:border-white/8 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar name={s.name} src={s.avatarUrl} size="lg" />
                    <div className="min-w-0">
                      <h3 className="font-display text-base font-bold text-zinc-900 dark:text-white truncate">{s.name}</h3>
                      <p className="text-xs text-[#FF784E] font-medium capitalize">
                        {s.designation} · Access: {s.role}
                      </p>
                      <p className="text-[11px] text-zinc-500 font-mono truncate">{s.phone} · {s.email}</p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono tabular-nums text-sm font-bold">{formatCurrency(s.salary, sym)}</p>
                    <p className="text-[11px] text-zinc-500">per month</p>
                  </div>
                </div>

                {/* Today's attendance quick toggle */}
                <div className="pt-3 border-t border-black/6 dark:border-white/6 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-zinc-500">Today ({formatDisplayDate(today)}):</span>
                  <div className="flex items-center gap-1 p-0.5 rounded-lg bg-black/5 dark:bg-white/6">
                    {(['present', 'half-day', 'absent'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => markStaffAttendance(s.id, today, st)}
                        className={`px-2.5 py-1.5 rounded-md text-[11px] font-semibold capitalize transition-colors ${
                          todayAtt?.status === st
                            ? st === 'absent'
                              ? 'bg-[#E11D48] text-white'
                              : 'bg-[#FF521B] text-white'
                            : 'text-zinc-600 dark:text-zinc-400'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => openSalary(s)}
                    className="flex-1 min-h-[40px] rounded-xl bg-[#FF521B]/12 hover:bg-[#FF521B]/20 text-[#FF521B] text-xs font-semibold flex items-center justify-center gap-1.5"
                  >
                    <IndianRupee className="w-3.5 h-3.5" /> Pay / History ({s.salaryHistory.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(s)}
                    className="min-w-[40px] min-h-[40px] rounded-xl bg-black/5 dark:bg-white/8 flex items-center justify-center"
                    aria-label={`Edit ${s.name}`}
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(s)}
                    className="min-w-[40px] min-h-[40px] rounded-xl bg-[#E11D48]/10 text-[#E11D48] flex items-center justify-center"
                    aria-label={`Delete ${s.name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add/Edit Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? `Edit ${editing.name}` : 'Add Staff Member'}
        size="md"
        footer={
          <>
            <button type="button" onClick={() => setFormOpen(false)} className="min-h-[42px] px-4 rounded-xl bg-black/5 dark:bg-white/8 text-sm font-medium">Cancel</button>
            <button type="submit" form="staff-form" className="min-h-[42px] px-5 rounded-xl bg-[#FF521B] text-white text-sm font-semibold">Save</button>
          </>
        }
      >
        <form id="staff-form" onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-zinc-500 mb-1">Full Name *</label>
            <input required value={name} onChange={(e) => setName(e.target.value)} className="w-full min-h-[44px] px-3.5 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10" />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-500 mb-1">Phone *</label>
            <input required value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full min-h-[44px] px-3.5 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10" />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-500 mb-1">Email *</label>
            <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full min-h-[44px] px-3.5 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10" />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-500 mb-1">Designation</label>
            <select value={designation} onChange={(e) => setDesignation(e.target.value as StaffDesignation)} className="w-full min-h-[44px] px-3 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10">
              <option value="Admin">Admin</option>
              <option value="Receptionist">Receptionist</option>
              <option value="Trainer">Trainer</option>
              <option value="Manager">Manager</option>
              <option value="Maintenance">Maintenance</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-500 mb-1">Permission Role</label>
            <select value={role} onChange={(e) => setRole(e.target.value as UserRole)} className="w-full min-h-[44px] px-3 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10">
              <option value="admin">Admin</option>
              <option value="receptionist">Receptionist</option>
              <option value="trainer">Trainer</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-500 mb-1">Monthly Salary ({sym})</label>
            <input type="number" min={0} value={salary} onChange={(e) => setSalary(e.target.value)} className="w-full min-h-[44px] px-3.5 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10 font-mono" />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-500 mb-1">Joining Date</label>
            <input type="date" value={joiningDate} onChange={(e) => setJoiningDate(e.target.value)} className="w-full min-h-[44px] px-3.5 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-zinc-500 mb-1">Availability / Shift</label>
            <input value={availability} onChange={(e) => setAvailability(e.target.value)} className="w-full min-h-[44px] px-3.5 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10" />
          </div>
          {role === 'trainer' && (
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-zinc-500 mb-1">Specialization</label>
              <input value={specialization} onChange={(e) => setSpecialization(e.target.value)} placeholder="Strength, HIIT, Fat Loss..." className="w-full min-h-[44px] px-3.5 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10" />
            </div>
          )}
        </form>
      </Modal>

      {/* Salary Payment & History Modal */}
      <Modal
        open={Boolean(salaryTarget)}
        onClose={() => setSalaryTarget(null)}
        title={`Salary — ${salaryTarget?.name ?? ''}`}
        subtitle="Recording a salary payout automatically logs it in Expenses"
        size="md"
      >
        {salaryTarget && (
          <div className="space-y-5">
            <form onSubmit={handlePaySalary} className="space-y-3 pb-4 border-b border-black/8 dark:border-white/8">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-500 mb-1">Salary Month</label>
                  <input type="month" value={salMonth} onChange={(e) => setSalMonth(e.target.value)} className="w-full min-h-[42px] px-3 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-500 mb-1">Amount ({sym})</label>
                  <input type="number" min={1} value={salAmount} onChange={(e) => setSalAmount(e.target.value)} className="w-full min-h-[42px] px-3 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10 font-mono" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-500 mb-1">Method</label>
                  <select value={salMethod} onChange={(e) => setSalMethod(e.target.value as PaymentMethod)} className="w-full min-h-[42px] px-3 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10">
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="UPI">UPI</option>
                    <option value="Cash">Cash</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-500 mb-1">Reference</label>
                  <input value={salRef} onChange={(e) => setSalRef(e.target.value)} placeholder="NEFT/UPI ref" className="w-full min-h-[42px] px-3 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10 font-mono" />
                </div>
              </div>
              <button type="submit" className="w-full min-h-[44px] rounded-xl bg-[#FF521B] hover:bg-[#E03E0D] text-white text-sm font-semibold">
                Record Salary Payment
              </button>
            </form>

            <div>
              <h4 className="font-display text-sm font-bold mb-2">Payment History</h4>
              {salaryTarget.salaryHistory.length === 0 ? (
                <p className="text-xs text-zinc-500 py-4 text-center">No salary payments recorded yet.</p>
              ) : (
                <div className="divide-y divide-black/6 dark:divide-white/6 text-xs">
                  {salaryTarget.salaryHistory.map((h) => (
                    <div key={h.id} className="py-2.5 flex items-center justify-between">
                      <div>
                        <p className="font-semibold font-mono">{h.month}</p>
                        <p className="text-zinc-500">{formatDisplayDate(h.paidDate)} · {h.method}{h.reference ? ` · ${h.reference}` : ''}</p>
                      </div>
                      <span className="font-mono tabular-nums font-bold">{formatCurrency(h.amount, sym)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteStaff(deleteTarget.id)}
        title="Remove staff member?"
        message={`Remove ${deleteTarget?.name ?? ''} from staff directory? Assigned members will be unassigned.`}
        confirmLabel="Remove Staff"
      />
    </div>
  );
}
