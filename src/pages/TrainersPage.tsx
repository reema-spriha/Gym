import { useMemo, useState } from 'react';
import { Clock, Dumbbell, Mail, Phone, UserPlus } from 'lucide-react';
import { useGym } from '../context/GymContext';
import { StaffMember } from '../types/gym';
import { todayISO } from '../utils/format';
import { Avatar } from '../components/ui/Avatar';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';

export function TrainersPage() {
  const { db, updateMember, markStaffAttendance } = useGym();
  const today = todayISO();

  const trainers = useMemo(() => db.staff.filter((s) => s.role === 'trainer'), [db.staff]);
  const [assignTarget, setAssignTarget] = useState<StaffMember | null>(null);

  const toggleMemberAssignment = (memberId: string, trainerId: string, isAssigned: boolean) => {
    updateMember(memberId, { assignedTrainerId: isAssigned ? undefined : trainerId });
  };

  return (
    <div className="space-y-5">
      <p className="text-sm text-zinc-500 dark:text-zinc-400">
        Dedicated view of coaching specialists, availability shifts, assigned members, and daily trainer attendance.
      </p>

      {trainers.length === 0 ? (
        <EmptyState
          icon={<Dumbbell className="w-6 h-6" />}
          title="No trainers registered"
          description="Add staff members with the Trainer role inside the Staff section to display them here."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {trainers.map((t) => {
            const assigned = db.members.filter((m) => m.assignedTrainerId === t.id);
            const todayAtt = t.attendance.find((a) => a.date === today);
            return (
              <div
                key={t.id}
                className="p-5 rounded-2xl bg-white dark:bg-[#131317] border border-black/8 dark:border-white/8 space-y-4"
              >
                <div className="flex items-start gap-4">
                  <Avatar name={t.name} src={t.avatarUrl} size="xl" />
                  <div className="min-w-0 flex-1">
                    <h3 className="font-display text-lg font-bold text-zinc-900 dark:text-white truncate">
                      {t.name}
                    </h3>
                    <p className="text-xs font-semibold text-[#FF521B] mt-0.5">
                      {t.specialization || 'General Strength & Conditioning'}
                    </p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 leading-relaxed">
                      {t.bio || `${t.experienceYears ? `${t.experienceYears} years coaching experience.` : 'Certified fitness coach.'}`}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-zinc-600 dark:text-zinc-300">
                  <div className="flex items-center gap-2">
                    <Clock className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                    <span className="truncate">{t.availability || 'Schedule not set'}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                    <span className="font-mono">{t.phone}</span>
                  </div>
                  <div className="flex items-center gap-2 sm:col-span-2">
                    <Mail className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                    <span className="truncate">{t.email}</span>
                  </div>
                </div>

                {/* Attendance toggle */}
                <div className="pt-3 border-t border-black/6 dark:border-white/6 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-zinc-500">Trainer attendance today:</span>
                  <div className="flex items-center gap-1 p-0.5 rounded-lg bg-black/5 dark:bg-white/6">
                    {(['present', 'half-day', 'absent'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => markStaffAttendance(t.id, today, st)}
                        className={`px-2.5 py-1.5 rounded-md text-[11px] font-semibold capitalize ${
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

                {/* Assigned Members */}
                <div className="pt-3 border-t border-black/6 dark:border-white/6">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold">
                      Assigned Members ({assigned.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => setAssignTarget(t)}
                      className="text-xs font-semibold text-[#FF521B] hover:underline flex items-center gap-1"
                    >
                      <UserPlus className="w-3.5 h-3.5" /> Manage
                    </button>
                  </div>
                  {assigned.length === 0 ? (
                    <p className="text-xs text-zinc-500">No members assigned yet.</p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {assigned.slice(0, 6).map((m) => (
                        <span key={m.id} className="text-xs text-zinc-600 dark:text-zinc-300">
                          {m.fullName}
                          <span className="text-zinc-400 mx-1">·</span>
                        </span>
                      ))}
                      {assigned.length > 6 && (
                        <span className="text-xs text-zinc-500">+{assigned.length - 6} more</span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(assignTarget)}
        onClose={() => setAssignTarget(null)}
        title={`Assign Members — ${assignTarget?.name ?? ''}`}
        size="md"
      >
        {assignTarget && (
          <div className="divide-y divide-black/6 dark:divide-white/6">
            {db.members.map((m) => {
              const isAssigned = m.assignedTrainerId === assignTarget.id;
              return (
                <div key={m.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Avatar name={m.fullName} src={m.photoUrl} size="sm" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate">{m.fullName}</p>
                      <p className="text-xs font-mono text-zinc-500">{m.memberCode} · {m.planName}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleMemberAssignment(m.id, assignTarget.id, isAssigned)}
                    className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold shrink-0 transition-colors ${
                      isAssigned
                        ? 'bg-[#FF521B] text-white'
                        : 'bg-black/6 dark:bg-white/8 text-zinc-700 dark:text-zinc-200'
                    }`}
                  >
                    {isAssigned ? 'Assigned' : 'Assign'}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </Modal>
    </div>
  );
}
