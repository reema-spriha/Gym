import React, { useState } from 'react';
import { Check, Edit3, Plus, ReceiptText, Trash2 } from 'lucide-react';
import { useGym } from '../context/GymContext';
import { MembershipPlan } from '../types/gym';
import { formatCurrency } from '../utils/format';
import { ROLE_PERMISSIONS } from '../utils/permissions';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';

export function PlansPage() {
  const { db, currentUser, addPlan, updatePlan, deletePlan } = useGym();
  const perms = currentUser ? ROLE_PERMISSIONS[currentUser.role] : ROLE_PERMISSIONS.trainer;
  const sym = db.gymSettings.currencySymbol;

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<MembershipPlan | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MembershipPlan | null>(null);

  const [name, setName] = useState('');
  const [durationDays, setDurationDays] = useState('30');
  const [price, setPrice] = useState('1800');
  const [description, setDescription] = useState('');
  const [facilitiesText, setFacilitiesText] = useState('');
  const [status, setStatus] = useState<'active' | 'inactive'>('active');
  const [error, setError] = useState('');

  const openAdd = () => {
    setEditing(null);
    setName('');
    setDurationDays('30');
    setPrice('1800');
    setDescription('');
    setFacilitiesText('Strength Floor, Cardio Zone, Locker Access');
    setStatus('active');
    setError('');
    setFormOpen(true);
  };

  const openEdit = (plan: MembershipPlan) => {
    setEditing(plan);
    setName(plan.name);
    setDurationDays(String(plan.durationDays));
    setPrice(String(plan.price));
    setDescription(plan.description);
    setFacilitiesText(plan.facilities.join(', '));
    setStatus(plan.status);
    setError('');
    setFormOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const days = Number(durationDays);
    const amount = Number(price);
    if (!name.trim()) return setError('Plan name is required.');
    if (!Number.isFinite(days) || days < 1) return setError('Duration must be at least 1 day.');
    if (!Number.isFinite(amount) || amount < 0) return setError('Enter a valid price.');

    const facilities = facilitiesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (editing) {
      updatePlan(editing.id, {
        name: name.trim(),
        durationDays: Math.round(days),
        price: Math.round(amount),
        description: description.trim(),
        facilities,
        status,
      });
    } else {
      addPlan({
        name: name.trim(),
        durationDays: Math.round(days),
        price: Math.round(amount),
        description: description.trim(),
        facilities,
        status,
      });
    }
    setFormOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Configure durations, pricing, and included facilities. Membership expiry dates auto-calculate from plan duration.
          </p>
        </div>
        {perms.canManagePlans && (
          <button
            type="button"
            onClick={openAdd}
            className="min-h-[44px] px-4 rounded-xl bg-[#FF521B] hover:bg-[#E03E0D] text-white text-sm font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Create Plan
          </button>
        )}
      </div>

      {db.membershipPlans.length === 0 ? (
        <EmptyState
          icon={<ReceiptText className="w-6 h-6" />}
          title="No membership plans yet"
          description="Create Monthly, Quarterly, Half-Yearly, Yearly, or Custom plans."
          actionLabel={perms.canManagePlans ? 'Create Plan' : undefined}
          onAction={perms.canManagePlans ? openAdd : undefined}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {db.membershipPlans.map((plan) => {
            const subscriberCount = db.members.filter((m) => m.planId === plan.id).length;
            return (
              <div
                key={plan.id}
                className="p-5 rounded-2xl bg-white dark:bg-[#131317] border border-black/8 dark:border-white/8 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-lg font-bold text-zinc-900 dark:text-white">
                        {plan.name}
                      </h3>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                        {plan.durationDays} days · {subscriberCount} member{subscriberCount === 1 ? '' : 's'} ·{' '}
                        <span className={plan.status === 'active' ? 'text-[#FF784E] font-semibold' : 'text-zinc-500'}>
                          {plan.status === 'active' ? 'Active' : 'Inactive'}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 font-mono tabular-nums text-3xl font-bold text-zinc-900 dark:text-white">
                    {formatCurrency(plan.price, sym)}
                  </div>
                  <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                    {plan.description || 'Standard gym membership plan.'}
                  </p>

                  <ul className="mt-4 space-y-1.5">
                    {plan.facilities.map((fac, idx) => (
                      <li key={idx} className="flex items-center gap-2 text-xs text-zinc-700 dark:text-zinc-300">
                        <Check className="w-3.5 h-3.5 text-[#FF521B] shrink-0" />
                        <span>{fac}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {perms.canManagePlans && (
                  <div className="mt-5 pt-4 border-t border-black/6 dark:border-white/6 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEdit(plan)}
                      className="flex-1 min-h-[40px] rounded-xl bg-black/5 dark:bg-white/8 hover:bg-black/10 dark:hover:bg-white/12 text-xs font-semibold flex items-center justify-center gap-1.5"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(plan)}
                      className="min-w-[40px] min-h-[40px] rounded-xl bg-[#E11D48]/10 hover:bg-[#E11D48]/20 text-[#E11D48] flex items-center justify-center"
                      aria-label={`Delete ${plan.name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? `Edit ${editing.name}` : 'Create Membership Plan'}
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="min-h-[42px] px-4 rounded-xl bg-black/5 dark:bg-white/8 text-sm font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="plan-form"
              className="min-h-[42px] px-5 rounded-xl bg-[#FF521B] hover:bg-[#E03E0D] text-white text-sm font-semibold"
            >
              {editing ? 'Save Plan' : 'Create Plan'}
            </button>
          </>
        }
      >
        <form id="plan-form" onSubmit={handleSave} className="space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-[#E11D48]/12 border border-[#E11D48]/30 text-xs text-[#E11D48]">
              {error}
            </div>
          )}
          <div>
            <label className="block text-xs font-medium text-zinc-500 mb-1">Plan Name *</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Monthly Plan, Quarterly Plan"
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-500 mb-1">Duration (days) *</label>
              <input
                required
                type="number"
                min={1}
                value={durationDays}
                onChange={(e) => setDurationDays(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10 font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-500 mb-1">Price ({sym}) *</label>
              <input
                required
                type="number"
                min={0}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10 font-mono"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-500 mb-1">Description</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full p-3.5 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-500 mb-1">
              Facilities Included (comma separated)
            </label>
            <input
              value={facilitiesText}
              onChange={(e) => setFacilitiesText(e.target.value)}
              placeholder="Strength Floor, Cardio Zone, Steam Bath"
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-500 mb-1">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as 'active' | 'inactive')}
              className="w-full min-h-[44px] px-3 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10"
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deletePlan(deleteTarget.id)}
        title="Delete membership plan?"
        message={`Delete "${deleteTarget?.name ?? ''}"? Existing members will retain their saved plan name and expiry date.`}
        confirmLabel="Delete Plan"
      />
    </div>
  );
}
