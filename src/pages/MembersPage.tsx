import React, { useMemo, useState } from 'react';
import {
  Download,
  Edit3,
  Eye,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { useGym } from '../context/GymContext';
import { Gender, Member, MemberStatus, PaymentMethod } from '../types/gym';
import {
  addDaysISO,
  formatCurrency,
  formatDisplayDate,
  getEffectiveMemberStatus,
  isValidEmail,
  isValidPhone,
  readFileAsDataUrl,
  todayISO,
} from '../utils/format';
import { exportMemberProfilePDF } from '../utils/exporters';
import { ROLE_PERMISSIONS } from '../utils/permissions';
import { Avatar } from '../components/ui/Avatar';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';

export function MembersPage() {
  const { db, currentUser, addMember, updateMember, deleteMember, renewMember, showToast } = useGym();
  const perms = currentUser ? ROLE_PERMISSIONS[currentUser.role] : ROLE_PERMISSIONS.trainer;
  const sym = db.gymSettings.currencySymbol;
  const trainers = useMemo(() => db.staff.filter((s) => s.role === 'trainer' && s.active), [db.staff]);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | MemberStatus>('all');
  const [sortBy, setSortBy] = useState<'name' | 'joining_desc' | 'joining_asc' | 'expiry'>('joining_desc');

  // Modals
  const [formOpen, setFormOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<Member | null>(null);
  const [profileMember, setProfileMember] = useState<Member | null>(null);
  const [renewTarget, setRenewTarget] = useState<Member | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Member | null>(null);

  // Add/Edit form state
  const activePlans = db.membershipPlans.filter((p) => p.status === 'active');
  const defaultPlan = activePlans[0] ?? db.membershipPlans[0];
  const [fullName, setFullName] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [gender, setGender] = useState<Gender>('Male');
  const [dateOfBirth, setDateOfBirth] = useState('1995-01-01');
  const [address, setAddress] = useState('');
  const [joiningDate, setJoiningDate] = useState(todayISO());
  const [emergencyContact, setEmergencyContact] = useState('');
  const [medicalNotes, setMedicalNotes] = useState('');
  const [planId, setPlanId] = useState(defaultPlan?.id ?? '');
  const [membershipStartDate, setMembershipStartDate] = useState(todayISO());
  const [assignedTrainerId, setAssignedTrainerId] = useState('');
  const [statusEdit, setStatusEdit] = useState<MemberStatus>('active');
  const [paidAmount, setPaidAmount] = useState(String(defaultPlan?.price ?? 0));
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [transactionId, setTransactionId] = useState('');
  const [formError, setFormError] = useState('');

  // Renew state
  const [renewPlanId, setRenewPlanId] = useState(defaultPlan?.id ?? '');
  const [renewStartDate, setRenewStartDate] = useState(todayISO());
  const [renewPaid, setRenewPaid] = useState(String(defaultPlan?.price ?? 0));
  const [renewMethod, setRenewMethod] = useState<PaymentMethod>('UPI');
  const [renewTxnId, setRenewTxnId] = useState('');
  const [renewNotes, setRenewNotes] = useState('');

  const selectedPlan = db.membershipPlans.find((p) => p.id === planId) ?? defaultPlan;
  const computedExpiry = selectedPlan ? addDaysISO(membershipStartDate, selectedPlan.durationDays) : membershipStartDate;

  const renewPlan = db.membershipPlans.find((p) => p.id === renewPlanId) ?? defaultPlan;
  const computedRenewExpiry = renewPlan ? addDaysISO(renewStartDate, renewPlan.durationDays) : renewStartDate;

  const filteredMembers = useMemo(() => {
    const q = search.trim().toLowerCase();
    const today = todayISO();
    return db.members
      .filter((m) => {
        const eff = getEffectiveMemberStatus(m, today);
        if (statusFilter !== 'all' && eff !== statusFilter) return false;
        if (!q) return true;
        return (
          m.fullName.toLowerCase().includes(q) ||
          m.memberCode.toLowerCase().includes(q) ||
          m.phone.toLowerCase().includes(q) ||
          m.email.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === 'name') return a.fullName.localeCompare(b.fullName);
        if (sortBy === 'joining_asc') return a.joiningDate.localeCompare(b.joiningDate);
        if (sortBy === 'expiry') return a.membershipExpiryDate.localeCompare(b.membershipExpiryDate);
        return b.joiningDate.localeCompare(a.joiningDate);
      });
  }, [db.members, search, statusFilter, sortBy]);

  const openAddModal = () => {
    setEditingMember(null);
    setFullName('');
    setPhotoUrl('');
    setPhone('');
    setEmail('');
    setGender('Male');
    setDateOfBirth('1995-01-01');
    setAddress('');
    setJoiningDate(todayISO());
    setEmergencyContact('');
    setMedicalNotes('');
    setPlanId(defaultPlan?.id ?? '');
    setMembershipStartDate(todayISO());
    setAssignedTrainerId('');
    setStatusEdit('active');
    setPaidAmount(String(defaultPlan?.price ?? 0));
    setPaymentMethod('UPI');
    setTransactionId('');
    setFormError('');
    setFormOpen(true);
  };

  const openEditModal = (m: Member) => {
    setEditingMember(m);
    setFullName(m.fullName);
    setPhotoUrl(m.photoUrl ?? '');
    setPhone(m.phone);
    setEmail(m.email);
    setGender(m.gender);
    setDateOfBirth(m.dateOfBirth);
    setAddress(m.address);
    setJoiningDate(m.joiningDate);
    setEmergencyContact(m.emergencyContact);
    setMedicalNotes(m.medicalNotes ?? '');
    setPlanId(m.planId);
    setMembershipStartDate(m.membershipStartDate);
    setAssignedTrainerId(m.assignedTrainerId ?? '');
    setStatusEdit(m.status);
    setPaidAmount(String(m.paidAmount));
    setFormError('');
    setFormOpen(true);
  };

  const openRenewModal = (m: Member) => {
    const plan = db.membershipPlans.find((p) => p.id === m.planId) ?? defaultPlan;
    const today = todayISO();
    const start = m.membershipExpiryDate > today ? addDaysISO(m.membershipExpiryDate, 1) : today;
    setRenewTarget(m);
    setRenewPlanId(plan?.id ?? '');
    setRenewStartDate(start);
    setRenewPaid(String(plan?.price ?? 0));
    setRenewMethod('UPI');
    setRenewTxnId('');
    setRenewNotes('');
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readFileAsDataUrl(file, 1.5);
      setPhotoUrl(dataUrl);
    } catch (err) {
      showToast('Photo upload failed', err instanceof Error ? err.message : 'Try a smaller image', 'danger');
    }
  };

  const handleSaveMember = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!fullName.trim()) return setFormError('Full name is required.');
    if (!isValidPhone(phone)) return setFormError('Enter a valid 10–13 digit mobile number.');
    if (!isValidEmail(email)) return setFormError('Enter a valid email address.');
    if (!address.trim()) return setFormError('Address is required.');
    if (!emergencyContact.trim()) return setFormError('Emergency contact is required.');
    if (!selectedPlan) return setFormError('Create a membership plan first.');

    if (editingMember) {
      updateMember(editingMember.id, {
        fullName: fullName.trim(),
        photoUrl: photoUrl || undefined,
        phone: phone.trim(),
        email: email.trim(),
        gender,
        dateOfBirth,
        address: address.trim(),
        joiningDate,
        emergencyContact: emergencyContact.trim(),
        medicalNotes: medicalNotes.trim() || undefined,
        planId: selectedPlan.id,
        planName: selectedPlan.name,
        membershipStartDate,
        membershipExpiryDate: computedExpiry,
        status: statusEdit,
        assignedTrainerId: assignedTrainerId || undefined,
      });
    } else {
      addMember({
        fullName,
        photoUrl: photoUrl || undefined,
        phone,
        email,
        gender,
        dateOfBirth,
        address,
        joiningDate,
        emergencyContact,
        medicalNotes,
        planId: selectedPlan.id,
        membershipStartDate,
        assignedTrainerId: assignedTrainerId || undefined,
        paidAmount: Number(paidAmount) || 0,
        paymentMethod,
        transactionId,
      });
    }
    setFormOpen(false);
  };

  const handleRenewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!renewTarget || !renewPlan) return;
    renewMember({
      memberId: renewTarget.id,
      planId: renewPlan.id,
      startDate: renewStartDate,
      paidAmount: Number(renewPaid) || 0,
      method: renewMethod,
      transactionId: renewTxnId,
      notes: renewNotes,
    });
    setRenewTarget(null);
  };

  const profileHistory = useMemo(() => {
    if (!profileMember) return [];
    return db.memberships.filter((ms) => ms.memberId === profileMember.id);
  }, [db.memberships, profileMember]);

  const statusTextClass = (status: MemberStatus) => {
    if (status === 'active') return 'text-[#FF784E]';
    if (status === 'expired') return 'text-[#E11D48]';
    return 'text-zinc-500 dark:text-zinc-400';
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, ID, phone, email..."
            className="w-full min-h-[44px] pl-10 pr-4 rounded-xl bg-white dark:bg-[#131317] border border-black/10 dark:border-white/10 focus:border-[#FF521B] focus:outline-none text-sm"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            aria-label="Sort members"
            className="min-h-[44px] px-3 rounded-xl bg-white dark:bg-[#131317] border border-black/10 dark:border-white/10 text-xs font-medium focus:border-[#FF521B] focus:outline-none"
          >
            <option value="joining_desc">Newest Joined</option>
            <option value="joining_asc">Oldest Joined</option>
            <option value="name">Name (A–Z)</option>
            <option value="expiry">Expiry Soonest</option>
          </select>
          <button
            type="button"
            onClick={openAddModal}
            className="min-h-[44px] px-4 rounded-xl bg-[#FF521B] hover:bg-[#E03E0D] text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Add Member
          </button>
        </div>
      </div>

      {/* Filter Segmented Tabs */}
      <div className="flex items-center gap-1 p-1 rounded-xl bg-black/5 dark:bg-white/6 w-fit overflow-x-auto max-w-full">
        {(['all', 'active', 'expired', 'inactive'] as const).map((tab) => {
          const count =
            tab === 'all'
              ? db.members.length
              : db.members.filter((m) => getEffectiveMemberStatus(m) === tab).length;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold capitalize whitespace-nowrap transition-colors ${
                statusFilter === tab
                  ? 'bg-white dark:bg-[#FF521B] text-zinc-900 dark:text-white shadow-sm'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              {tab} <span className="font-mono tabular-nums opacity-75 ml-1">{count}</span>
            </button>
          );
        })}
      </div>

      {/* Member List */}
      {filteredMembers.length === 0 ? (
        <EmptyState
          icon={<Users className="w-6 h-6" />}
          title="No members found"
          description="Try adjusting your search or filter, or register a new gym member."
          actionLabel="Add New Member"
          onAction={openAddModal}
        />
      ) : (
        <>
          {/* Mobile Cards */}
          <div className="grid grid-cols-1 gap-3 md:hidden">
            {filteredMembers.map((m) => {
              const eff = getEffectiveMemberStatus(m);
              return (
                <div
                  key={m.id}
                  className="p-4 rounded-2xl bg-white dark:bg-[#131317] border border-black/8 dark:border-white/8"
                >
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setProfileMember(m)}
                      className="flex items-center gap-3 min-w-0 text-left"
                    >
                      <Avatar name={m.fullName} src={m.photoUrl} size="md" />
                      <div className="min-w-0">
                        <p className="font-display font-bold text-sm text-zinc-900 dark:text-white truncate">
                          {m.fullName}
                        </p>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400 font-mono truncate">
                          {m.memberCode} · {m.phone}
                        </p>
                      </div>
                    </button>
                    <span className={`text-xs font-semibold capitalize shrink-0 ${statusTextClass(eff)}`}>
                      {eff}
                    </span>
                  </div>
                  <div className="mt-3 pt-3 border-t border-black/6 dark:border-white/6 flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
                    <span>
                      {m.planName} · Ends {formatDisplayDate(m.membershipExpiryDate)}
                    </span>
                    {m.pendingAmount > 0 && (
                      <span className="font-mono tabular-nums font-semibold text-[#E11D48]">
                        Due {formatCurrency(m.pendingAmount, sym)}
                      </span>
                    )}
                  </div>
                  <div className="mt-3 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setProfileMember(m)}
                      className="flex-1 min-h-[40px] rounded-xl bg-black/5 dark:bg-white/6 text-xs font-semibold flex items-center justify-center gap-1.5"
                    >
                      <Eye className="w-3.5 h-3.5" /> View
                    </button>
                    <button
                      type="button"
                      onClick={() => openRenewModal(m)}
                      className="flex-1 min-h-[40px] rounded-xl bg-[#FF521B]/12 text-[#FF521B] text-xs font-semibold flex items-center justify-center gap-1.5"
                    >
                      <RefreshCw className="w-3.5 h-3.5" /> Renew
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(m)}
                      className="min-w-[40px] min-h-[40px] rounded-xl bg-black/5 dark:bg-white/6 flex items-center justify-center"
                      aria-label={`Edit ${m.fullName}`}
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    {perms.canDeleteMembers && (
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(m)}
                        className="min-w-[40px] min-h-[40px] rounded-xl bg-[#E11D48]/10 text-[#E11D48] flex items-center justify-center"
                        aria-label={`Delete ${m.fullName}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block rounded-2xl bg-white dark:bg-[#131317] border border-black/8 dark:border-white/8 overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-black/8 dark:border-white/8 text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                  <th className="py-3 px-4">Member</th>
                  <th className="py-3 px-4">Contact</th>
                  <th className="py-3 px-4">Plan</th>
                  <th className="py-3 px-4">Expiry</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Balance</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/6 dark:divide-white/6 text-sm">
                {filteredMembers.map((m) => {
                  const eff = getEffectiveMemberStatus(m);
                  return (
                    <tr key={m.id} className="hover:bg-black/2 dark:hover:bg-white/3 transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <Avatar name={m.fullName} src={m.photoUrl} size="sm" />
                          <div className="min-w-0">
                            <p className="font-semibold text-zinc-900 dark:text-white truncate">{m.fullName}</p>
                            <p className="font-mono text-[11px] text-zinc-500">{m.memberCode}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs text-zinc-600 dark:text-zinc-300">
                        <p className="font-mono tabular-nums">{m.phone}</p>
                        <p className="text-zinc-500 truncate max-w-[180px]">{m.email}</p>
                      </td>
                      <td className="py-3 px-4 text-xs font-medium text-zinc-800 dark:text-zinc-200">
                        {m.planName}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-xs text-zinc-600 dark:text-zinc-300">
                        {formatDisplayDate(m.membershipExpiryDate)}
                      </td>
                      <td className="py-3 px-4">
                        <span className={`text-xs font-semibold capitalize ${statusTextClass(eff)}`}>
                          {eff}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-xs font-semibold">
                        {m.pendingAmount > 0 ? (
                          <span className="text-[#E11D48]">{formatCurrency(m.pendingAmount, sym)}</span>
                        ) : (
                          <span className="text-zinc-400">Paid</span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setProfileMember(m)}
                            className="p-2 rounded-lg hover:bg-black/6 dark:hover:bg-white/8 text-zinc-600 dark:text-zinc-300"
                            title="View profile"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openRenewModal(m)}
                            className="p-2 rounded-lg hover:bg-[#FF521B]/12 text-[#FF521B]"
                            title="Renew membership"
                          >
                            <RefreshCw className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(m)}
                            className="p-2 rounded-lg hover:bg-black/6 dark:hover:bg-white/8 text-zinc-600 dark:text-zinc-300"
                            title="Edit member"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          {perms.canDeleteMembers && (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(m)}
                              className="p-2 rounded-lg hover:bg-[#E11D48]/12 text-[#E11D48]"
                              title="Delete member"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Add / Edit Member Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingMember ? `Edit ${editingMember.fullName}` : 'Add New Member'}
        subtitle={editingMember ? `Member ID: ${editingMember.memberCode}` : 'Member ID will be generated automatically'}
        size="lg"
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
              form="member-form"
              className="min-h-[42px] px-5 rounded-xl bg-[#FF521B] hover:bg-[#E03E0D] text-white text-sm font-semibold"
            >
              {editingMember ? 'Save Changes' : 'Register Member'}
            </button>
          </>
        }
      >
        <form id="member-form" onSubmit={handleSaveMember} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-xl bg-[#E11D48]/12 border border-[#E11D48]/30 text-xs text-[#E11D48] dark:text-[#FDA4AF]">
              {formError}
            </div>
          )}

          {/* Profile photo picker */}
          <div className="flex items-center gap-4">
            <Avatar name={fullName || 'New Member'} src={photoUrl} size="xl" />
            <div>
              <label className="inline-flex items-center gap-2 min-h-[40px] px-3.5 rounded-xl bg-black/5 dark:bg-white/8 hover:bg-black/10 dark:hover:bg-white/12 text-xs font-semibold cursor-pointer">
                <Upload className="w-4 h-4" />
                Upload Photo
                <input type="file" accept="image/*" onChange={handlePhotoUpload} className="sr-only" />
              </label>
              <p className="text-[11px] text-zinc-500 mt-1">Optional · Max 1.5 MB image</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">Full Name *</label>
              <input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10 focus:border-[#FF521B] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">Mobile Number *</label>
              <input
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98450 00000"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10 focus:border-[#FF521B] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">Email Address *</label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10 focus:border-[#FF521B] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">Gender</label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value as Gender)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10 focus:border-[#FF521B] focus:outline-none"
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">Date of Birth</label>
              <input
                type="date"
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10 focus:border-[#FF521B] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">Joining Date</label>
              <input
                type="date"
                value={joiningDate}
                onChange={(e) => setJoiningDate(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10 focus:border-[#FF521B] focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">Address *</label>
              <input
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10 focus:border-[#FF521B] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">Emergency Contact *</label>
              <input
                required
                value={emergencyContact}
                onChange={(e) => setEmergencyContact(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10 focus:border-[#FF521B] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">Assigned Trainer</label>
              <select
                value={assignedTrainerId}
                onChange={(e) => setAssignedTrainerId(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10 focus:border-[#FF521B] focus:outline-none"
              >
                <option value="">Unassigned</option>
                {trainers.map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">Medical Notes (optional)</label>
              <input
                value={medicalNotes}
                onChange={(e) => setMedicalNotes(e.target.value)}
                placeholder="Injuries, allergies, blood pressure, etc."
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10 focus:border-[#FF521B] focus:outline-none"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-black/8 dark:border-white/8 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">Membership Plan</label>
              <select
                value={planId}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setPlanId(nextId);
                  const found = db.membershipPlans.find((p) => p.id === nextId);
                  if (found && !editingMember) setPaidAmount(String(found.price));
                }}
                className="w-full min-h-[44px] px-3 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10 focus:border-[#FF521B] focus:outline-none"
              >
                {db.membershipPlans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.durationDays}d · {formatCurrency(p.price, sym)})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">Start Date</label>
              <input
                type="date"
                value={membershipStartDate}
                onChange={(e) => setMembershipStartDate(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10 focus:border-[#FF521B] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">Expiry Date (auto)</label>
              <div className="min-h-[44px] px-3.5 rounded-xl bg-black/4 dark:bg-white/4 border border-black/8 dark:border-white/8 flex items-center font-mono text-sm">
                {formatDisplayDate(computedExpiry)}
              </div>
            </div>
            {editingMember && (
              <div>
                <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">Status</label>
                <select
                  value={statusEdit}
                  onChange={(e) => setStatusEdit(e.target.value as MemberStatus)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10 focus:border-[#FF521B] focus:outline-none"
                >
                  <option value="active">Active</option>
                  <option value="expired">Expired</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
            )}
            {!editingMember && (
              <>
                <div>
                  <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                    Initial Payment ({sym})
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={selectedPlan?.price ?? 999999}
                    value={paidAmount}
                    onChange={(e) => setPaidAmount(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10 font-mono tabular-nums focus:border-[#FF521B] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">Payment Method</label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10 focus:border-[#FF521B] focus:outline-none"
                  >
                    <option value="UPI">UPI</option>
                    <option value="Cash">Cash</option>
                    <option value="Card">Card</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">Transaction ID</label>
                  <input
                    value={transactionId}
                    onChange={(e) => setTransactionId(e.target.value)}
                    placeholder="Optional reference"
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10 font-mono focus:border-[#FF521B] focus:outline-none"
                  />
                </div>
              </>
            )}
          </div>
        </form>
      </Modal>

      {/* Profile Modal */}
      <Modal
        open={Boolean(profileMember)}
        onClose={() => setProfileMember(null)}
        title={profileMember?.fullName ?? 'Member Profile'}
        subtitle={profileMember ? `${profileMember.memberCode} · ${profileMember.planName}` : undefined}
        size="lg"
        footer={
          profileMember && (
            <>
              <button
                type="button"
                onClick={() => exportMemberProfilePDF(profileMember, profileHistory, db.gymSettings)}
                className="min-h-[42px] px-4 rounded-xl bg-black/5 dark:bg-white/8 text-xs font-semibold flex items-center gap-1.5"
              >
                <Download className="w-4 h-4" /> PDF
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="min-h-[42px] px-4 rounded-xl bg-black/5 dark:bg-white/8 text-xs font-semibold flex items-center gap-1.5"
              >
                <Printer className="w-4 h-4" /> Print
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = profileMember;
                  setProfileMember(null);
                  openRenewModal(target);
                }}
                className="min-h-[42px] px-4 rounded-xl bg-[#FF521B] hover:bg-[#E03E0D] text-white text-xs font-semibold flex items-center gap-1.5"
              >
                <RefreshCw className="w-4 h-4" /> Renew Plan
              </button>
            </>
          )
        }
      >
        {profileMember && (
          <div id="printable-area" className="space-y-5">
            <div className="flex items-center gap-4">
              <Avatar name={profileMember.fullName} src={profileMember.photoUrl} size="xl" />
              <div>
                <h3 className="font-display text-xl font-bold">{profileMember.fullName}</h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 font-mono">
                  {profileMember.memberCode} · {profileMember.gender} · Joined {formatDisplayDate(profileMember.joiningDate)}
                </p>
                <p className={`text-xs font-semibold capitalize mt-1 ${statusTextClass(getEffectiveMemberStatus(profileMember))}`}>
                  {getEffectiveMemberStatus(profileMember)} · Expires {formatDisplayDate(profileMember.membershipExpiryDate)}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-black/4 dark:bg-white/4">
                <p className="text-zinc-500">Mobile</p>
                <p className="font-mono font-semibold mt-0.5">{profileMember.phone}</p>
              </div>
              <div className="p-3 rounded-xl bg-black/4 dark:bg-white/4">
                <p className="text-zinc-500">Email</p>
                <p className="font-semibold mt-0.5 truncate">{profileMember.email}</p>
              </div>
              <div className="p-3 rounded-xl bg-black/4 dark:bg-white/4">
                <p className="text-zinc-500">Emergency Contact</p>
                <p className="font-mono font-semibold mt-0.5">{profileMember.emergencyContact}</p>
              </div>
              <div className="p-3 rounded-xl bg-black/4 dark:bg-white/4">
                <p className="text-zinc-500">Paid</p>
                <p className="font-mono tabular-nums font-bold mt-0.5">{formatCurrency(profileMember.paidAmount, sym)}</p>
              </div>
              <div className="p-3 rounded-xl bg-black/4 dark:bg-white/4">
                <p className="text-zinc-500">Pending Balance</p>
                <p className={`font-mono tabular-nums font-bold mt-0.5 ${profileMember.pendingAmount > 0 ? 'text-[#E11D48]' : ''}`}>
                  {formatCurrency(profileMember.pendingAmount, sym)}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-black/4 dark:bg-white/4">
                <p className="text-zinc-500">Date of Birth</p>
                <p className="font-mono font-semibold mt-0.5">{formatDisplayDate(profileMember.dateOfBirth)}</p>
              </div>
              <div className="col-span-2 sm:col-span-3 p-3 rounded-xl bg-black/4 dark:bg-white/4">
                <p className="text-zinc-500">Address</p>
                <p className="font-medium mt-0.5">{profileMember.address}</p>
              </div>
              {profileMember.medicalNotes && (
                <div className="col-span-2 sm:col-span-3 p-3 rounded-xl bg-amber-500/10 border border-amber-500/25">
                  <p className="text-amber-500 font-semibold">Medical Notes</p>
                  <p className="mt-0.5">{profileMember.medicalNotes}</p>
                </div>
              )}
            </div>

            <div>
              <h4 className="font-display text-sm font-bold mb-2">Membership History</h4>
              <div className="rounded-xl border border-black/8 dark:border-white/8 overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-black/4 dark:bg-white/4 text-zinc-500">
                    <tr>
                      <th className="py-2 px-3">Type</th>
                      <th className="py-2 px-3">Plan</th>
                      <th className="py-2 px-3">Period</th>
                      <th className="py-2 px-3 text-right">Paid / Fee</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/6 dark:divide-white/6">
                    {profileHistory.length === 0 ? (
                      <tr><td colSpan={4} className="py-4 px-3 text-center text-zinc-500">No history records.</td></tr>
                    ) : (
                      profileHistory.map((h) => (
                        <tr key={h.id}>
                          <td className="py-2 px-3 capitalize font-medium">{h.type}</td>
                          <td className="py-2 px-3">{h.planName}</td>
                          <td className="py-2 px-3 font-mono">{formatDisplayDate(h.startDate)} → {formatDisplayDate(h.expiryDate)}</td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums">
                            {formatCurrency(h.paidAmount, sym)} / {formatCurrency(h.amount, sym)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Renew Membership Modal */}
      <Modal
        open={Boolean(renewTarget)}
        onClose={() => setRenewTarget(null)}
        title={`Renew ${renewTarget?.fullName ?? ''}`}
        subtitle={renewTarget ? `Current expiry: ${formatDisplayDate(renewTarget.membershipExpiryDate)}` : undefined}
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setRenewTarget(null)}
              className="min-h-[42px] px-4 rounded-xl bg-black/5 dark:bg-white/8 text-sm font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="renew-form"
              className="min-h-[42px] px-5 rounded-xl bg-[#FF521B] hover:bg-[#E03E0D] text-white text-sm font-semibold"
            >
              Confirm Renewal
            </button>
          </>
        }
      >
        <form id="renew-form" onSubmit={handleRenewSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-zinc-500 mb-1">Select Plan</label>
              <select
                value={renewPlanId}
                onChange={(e) => {
                  const id = e.target.value;
                  setRenewPlanId(id);
                  const found = db.membershipPlans.find((p) => p.id === id);
                  if (found) setRenewPaid(String(found.price));
                }}
                className="w-full min-h-[44px] px-3 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10"
              >
                {db.membershipPlans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.durationDays} days · {formatCurrency(p.price, sym)})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-500 mb-1">Start Date</label>
              <input
                type="date"
                value={renewStartDate}
                onChange={(e) => setRenewStartDate(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-500 mb-1">New Expiry (auto)</label>
              <div className="min-h-[44px] px-3.5 rounded-xl bg-black/4 dark:bg-white/4 border border-black/8 dark:border-white/8 flex items-center font-mono text-sm">
                {formatDisplayDate(computedRenewExpiry)}
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-500 mb-1">Amount Paid ({sym})</label>
              <input
                type="number"
                min={0}
                max={renewPlan?.price ?? 999999}
                value={renewPaid}
                onChange={(e) => setRenewPaid(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10 font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-500 mb-1">Method</label>
              <select
                value={renewMethod}
                onChange={(e) => setRenewMethod(e.target.value as PaymentMethod)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10"
              >
                <option value="UPI">UPI</option>
                <option value="Cash">Cash</option>
                <option value="Card">Card</option>
                <option value="Bank Transfer">Bank Transfer</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-zinc-500 mb-1">Transaction ID / Reference</label>
              <input
                value={renewTxnId}
                onChange={(e) => setRenewTxnId(e.target.value)}
                placeholder="Optional reference number"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10 font-mono"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-zinc-500 mb-1">Notes</label>
              <input
                value={renewNotes}
                onChange={(e) => setRenewNotes(e.target.value)}
                placeholder="Optional renewal note"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10"
              />
            </div>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMember(deleteTarget.id)}
        title="Delete member record?"
        message={`This permanently removes ${deleteTarget?.fullName ?? 'this member'}, their attendance logs, and membership history from local storage.`}
        confirmLabel="Delete Member"
      />
    </div>
  );
}
