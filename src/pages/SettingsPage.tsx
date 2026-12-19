import React, { useState } from 'react';
import {
  Database,
  Download,
  Moon,
  RotateCcw,
  Save,
  Smartphone,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import { useGym } from '../context/GymContext';
import { GymDatabase } from '../types/gym';
import { downloadJSONFile } from '../utils/exporters';
import { readFileAsDataUrl } from '../utils/format';
import { Avatar } from '../components/ui/Avatar';
import { BrandLogo } from '../components/ui/BrandLogo';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';

export function SettingsPage() {
  const {
    db,
    currentUser,
    updateSettings,
    updateAdminProfile,
    restoreBackup,
    resetToDemoData,
    clearAllRecords,
    showToast,
  } = useGym();

  const [gymName, setGymName] = useState(db.gymSettings.gymName);
  const [logoUrl, setLogoUrl] = useState(db.gymSettings.logoUrl);
  const [address, setAddress] = useState(db.gymSettings.address);
  const [phone, setPhone] = useState(db.gymSettings.phone);
  const [email, setEmail] = useState(db.gymSettings.email);
  const [gstNumber, setGstNumber] = useState(db.gymSettings.gstNumber);
  const [currencySymbol, setCurrencySymbol] = useState(db.gymSettings.currencySymbol);
  const [membershipRules, setMembershipRules] = useState(db.gymSettings.membershipRules);
  const [receiptPrefix, setReceiptPrefix] = useState(db.gymSettings.receiptPrefix);
  const [receiptFooter, setReceiptFooter] = useState(db.gymSettings.receiptFooter);
  const [expiryReminderDays, setExpiryReminderDays] = useState(String(db.gymSettings.expiryReminderDays));

  // Profile
  const [adminName, setAdminName] = useState(currentUser?.name ?? '');
  const [adminEmail, setAdminEmail] = useState(currentUser?.email ?? '');
  const [adminPhone, setAdminPhone] = useState(currentUser?.phone ?? '');
  const [adminAvatar, setAdminAvatar] = useState(currentUser?.avatarUrl ?? '');

  // Confirm dialogs
  const [resetConfirm, setResetConfirm] = useState(false);
  const [clearConfirm, setClearConfirm] = useState(false);

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      gymName: gymName.trim() || 'REEMA GYM',
      logoUrl,
      address: address.trim(),
      phone: phone.trim(),
      email: email.trim(),
      gstNumber: gstNumber.trim(),
      currencySymbol: currencySymbol || '₹',
      membershipRules,
      receiptPrefix: receiptPrefix.trim() || 'RG',
      receiptFooter: receiptFooter.trim(),
      expiryReminderDays: Math.max(1, Number(expiryReminderDays) || 7),
    });
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateAdminProfile({
      name: adminName.trim(),
      email: adminEmail.trim(),
      phone: adminPhone.trim(),
      avatarUrl: adminAvatar || undefined,
    });
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await readFileAsDataUrl(file, 1);
      setLogoUrl(url);
    } catch (err) {
      showToast('Logo upload failed', err instanceof Error ? err.message : 'Max 1 MB', 'danger');
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await readFileAsDataUrl(file, 1);
      setAdminAvatar(url);
    } catch (err) {
      showToast('Avatar upload failed', err instanceof Error ? err.message : 'Max 1 MB', 'danger');
    }
  };

  const handleExportBackup = () => {
    downloadJSONFile(db, `reema-gym-backup-${new Date().toISOString().slice(0, 10)}.json`);
    showToast('Backup downloaded', 'JSON backup exported safely.');
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as GymDatabase;
      const res = restoreBackup(parsed);
      if (!res.ok) showToast('Restore failed', res.error, 'danger');
    } catch {
      showToast('Invalid JSON file', 'Could not parse backup file.', 'danger');
    }
    e.target.value = '';
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Gym Branding & Business Rules */}
      <form
        onSubmit={handleSaveSettings}
        className="p-5 rounded-2xl bg-white dark:bg-[#131317] border border-black/8 dark:border-white/8 space-y-5"
      >
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold">Club Identity & Rules</h2>
            <p className="text-xs text-zinc-500">Used on receipts, member PDF sheets, and reports</p>
          </div>
          <div className="flex items-center gap-1 p-1 rounded-xl bg-black/5 dark:bg-white/6">
            <button
              type="button"
              onClick={() => updateSettings({ theme: 'dark' })}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${
                db.gymSettings.theme === 'dark' ? 'bg-[#FF521B] text-white' : 'text-zinc-500'
              }`}
            >
              <Moon className="w-3.5 h-3.5" /> Dark
            </button>
            <button
              type="button"
              onClick={() => updateSettings({ theme: 'light' })}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${
                db.gymSettings.theme === 'light' ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-500'
              }`}
            >
              <Sun className="w-3.5 h-3.5" /> Light
            </button>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <BrandLogo logoUrl={logoUrl} gymName={gymName} size="lg" showWordmark={false} />
          <label className="inline-flex items-center gap-2 min-h-[40px] px-3.5 rounded-xl bg-black/5 dark:bg-white/8 text-xs font-semibold cursor-pointer">
            <Upload className="w-4 h-4" /> Change Gym Logo
            <input type="file" accept="image/*" onChange={handleLogoUpload} className="sr-only" />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-medium text-zinc-500 mb-1">Gym Name</label>
            <input value={gymName} onChange={(e) => setGymName(e.target.value)} className="w-full min-h-[44px] px-3.5 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10" />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-500 mb-1">Currency Symbol</label>
            <input value={currencySymbol} onChange={(e) => setCurrencySymbol(e.target.value)} className="w-full min-h-[44px] px-3.5 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10 font-mono" />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-500 mb-1">Contact Number</label>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full min-h-[44px] px-3.5 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10 font-mono" />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-500 mb-1">Email Address</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full min-h-[44px] px-3.5 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-zinc-500 mb-1">Gym Address</label>
            <input value={address} onChange={(e) => setAddress(e.target.value)} className="w-full min-h-[44px] px-3.5 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10" />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-500 mb-1">Receipt Prefix</label>
            <input value={receiptPrefix} onChange={(e) => setReceiptPrefix(e.target.value)} className="w-full min-h-[44px] px-3.5 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10 font-mono" />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-500 mb-1">GST Number (optional)</label>
            <input value={gstNumber} onChange={(e) => setGstNumber(e.target.value)} className="w-full min-h-[44px] px-3.5 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10 font-mono" />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-500 mb-1">Expiry Reminder Window (days)</label>
            <input type="number" min={1} max={30} value={expiryReminderDays} onChange={(e) => setExpiryReminderDays(e.target.value)} className="w-full min-h-[44px] px-3.5 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10 font-mono" />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-500 mb-1">Receipt Footer</label>
            <input value={receiptFooter} onChange={(e) => setReceiptFooter(e.target.value)} className="w-full min-h-[44px] px-3.5 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-zinc-500 mb-1">Membership Rules</label>
            <textarea rows={3} value={membershipRules} onChange={(e) => setMembershipRules(e.target.value)} className="w-full p-3.5 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10 text-xs" />
          </div>
        </div>

        <button type="submit" className="min-h-[44px] px-5 rounded-xl bg-[#FF521B] hover:bg-[#E03E0D] text-white text-sm font-semibold flex items-center gap-2">
          <Save className="w-4 h-4" /> Save Club Settings
        </button>
      </form>

      {/* Admin Profile */}
      <form
        onSubmit={handleSaveProfile}
        className="p-5 rounded-2xl bg-white dark:bg-[#131317] border border-black/8 dark:border-white/8 space-y-4"
      >
        <h2 className="font-display text-lg font-bold">Admin Profile</h2>
        <div className="flex items-center gap-4">
          <Avatar name={adminName || 'Admin'} src={adminAvatar} size="lg" />
          <label className="inline-flex items-center gap-2 min-h-[40px] px-3.5 rounded-xl bg-black/5 dark:bg-white/8 text-xs font-semibold cursor-pointer">
            <Upload className="w-4 h-4" /> Update Photo
            <input type="file" accept="image/*" onChange={handleAvatarUpload} className="sr-only" />
          </label>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div>
            <label className="block text-xs font-medium text-zinc-500 mb-1">Name</label>
            <input value={adminName} onChange={(e) => setAdminName(e.target.value)} className="w-full min-h-[44px] px-3.5 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10" />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-500 mb-1">Email</label>
            <input type="email" value={adminEmail} onChange={(e) => setAdminEmail(e.target.value)} className="w-full min-h-[44px] px-3.5 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10" />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-500 mb-1">Phone</label>
            <input value={adminPhone} onChange={(e) => setAdminPhone(e.target.value)} className="w-full min-h-[44px] px-3.5 rounded-xl bg-zinc-50 dark:bg-[#1B1B21] border border-black/10 dark:border-white/10 font-mono" />
          </div>
        </div>
        <button type="submit" className="min-h-[42px] px-5 rounded-xl bg-black/8 dark:bg-white/10 hover:bg-black/12 dark:hover:bg-white/15 text-sm font-semibold">
          Update Profile
        </button>
      </form>

      {/* Backup & Restore */}
      <section className="p-5 rounded-2xl bg-white dark:bg-[#131317] border border-black/8 dark:border-white/8 space-y-4">
        <div className="flex items-start gap-3">
          <Database className="w-5 h-5 text-[#FF521B] shrink-0 mt-0.5" />
          <div>
            <h2 className="font-display text-lg font-bold">Data Storage, Backup & Restore</h2>
            <p className="text-xs text-zinc-500 mt-0.5 leading-relaxed">
              Records are stored locally on this device ({db.members.length} members, {db.payments.length} payments, {db.attendance.length} check-ins, {db.expenses.length} expenses). Export a JSON backup regularly.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={handleExportBackup}
            className="min-h-[42px] px-4 rounded-xl bg-[#FF521B] hover:bg-[#E03E0D] text-white text-xs font-semibold flex items-center gap-1.5"
          >
            <Download className="w-4 h-4" /> Export JSON Backup
          </button>
          <label className="inline-flex items-center gap-1.5 min-h-[42px] px-4 rounded-xl bg-black/6 dark:bg-white/10 hover:bg-black/10 text-xs font-semibold cursor-pointer">
            <Upload className="w-4 h-4" /> Restore from JSON
            <input type="file" accept="application/json" onChange={handleImportBackup} className="sr-only" />
          </label>
          <button
            type="button"
            onClick={() => setResetConfirm(true)}
            className="min-h-[42px] px-4 rounded-xl bg-amber-500/12 text-amber-600 dark:text-amber-400 text-xs font-semibold flex items-center gap-1.5"
          >
            <RotateCcw className="w-4 h-4" /> Reset Sample Data
          </button>
          <button
            type="button"
            onClick={() => setClearConfirm(true)}
            className="min-h-[42px] px-4 rounded-xl bg-[#E11D48]/12 text-[#E11D48] text-xs font-semibold flex items-center gap-1.5"
          >
            <Trash2 className="w-4 h-4" /> Clear Operational Records
          </button>
        </div>
      </section>

      {/* Capacitor Android APK Setup Card */}
      <section className="p-5 rounded-2xl bg-white dark:bg-[#131317] border border-black/8 dark:border-white/8 space-y-2.5">
        <div className="flex items-center gap-2.5">
          <Smartphone className="w-5 h-5 text-[#FF521B]" />
          <h2 className="font-display text-lg font-bold">Android APK Packaging (Capacitor)</h2>
        </div>
        <p className="text-xs text-zinc-500 leading-relaxed">
          This project includes <code className="font-mono text-zinc-300">capacitor.config.ts</code>, <code className="font-mono text-zinc-300">ANDROID_APK_GUIDE.md</code>, <code className="font-mono text-zinc-300">firebase-blueprint.json</code>, and <code className="font-mono text-zinc-300">firestore.rules</code> for converting REEMA GYM into an installable Android APK and optionally connecting Firebase later.
        </p>
        <pre className="p-3.5 rounded-xl bg-[#0B0B0D] text-zinc-200 font-mono text-[11px] overflow-x-auto leading-relaxed">
{`npm run build
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap add android
npx cap sync android
npx cap open android   # Build Signed / Debug APK in Android Studio`}
        </pre>
      </section>

      <ConfirmDialog
        open={resetConfirm}
        onClose={() => setResetConfirm(false)}
        onConfirm={resetToDemoData}
        title="Reset to sample dataset?"
        message="This replaces current local records with the fresh REEMA GYM demo dataset."
        confirmLabel="Reset Data"
        danger={false}
      />

      <ConfirmDialog
        open={clearConfirm}
        onClose={() => setClearConfirm(false)}
        onConfirm={clearAllRecords}
        title="Clear all operational records?"
        message="Removes all members, attendance, payments, expenses, and notifications while keeping plans, staff, and login accounts."
        confirmLabel="Clear Records"
      />
    </div>
  );
}
