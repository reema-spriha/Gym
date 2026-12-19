import {
  AttendanceRecord,
  AuthUser,
  ExpenseRecord,
  GymDatabase,
  GymSettings,
  Member,
  MembershipPlan,
  MembershipRecord,
  PaymentRecord,
  StaffMember,
} from '../types/gym';
import { addDaysISO, getLastNMonths, simpleHash, todayISO } from '../utils/format';

export const DEFAULT_SETTINGS: GymSettings = {
  gymName: 'REEMA GYM',
  tagline: 'Strength · Conditioning · Performance',
  logoUrl: '/src/assets/images/reema_gym_logo.jpg',
  address: '2nd Floor, Horizon Plaza, MG Road, Indiranagar, Bengaluru 560038',
  phone: '+91 98450 22190',
  email: 'desk@reemagym.com',
  currency: 'INR',
  currencySymbol: '₹',
  gstNumber: '29AABCR1234F1Z5',
  membershipRules:
    '1. Carry indoor training shoes and a personal towel at all times.\n2. Re-rack weights after every set.\n3. Memberships are non-refundable and non-transferable.\n4. Pending balances must be cleared within 7 days of joining.',
  receiptPrefix: 'RG',
  receiptFooter: 'Thank you for training with REEMA GYM. Computer-generated receipt.',
  theme: 'dark',
  allowDuplicateCheckInDefault: false,
  expiryReminderDays: 7,
  whatsappBusinessNumber: '+91 98450 22190',
  whatsappApiConfigured: false,
  updatedAt: new Date().toISOString(),
};

export function createSeedDatabase(): GymDatabase {
  const today = todayISO();
  const months = getLastNMonths(6);
  const nowIso = new Date().toISOString();

  const users: AuthUser[] = [
    {
      id: 'usr_admin',
      name: 'Reema Sharma',
      email: 'admin@reemagym.local',
      role: 'admin',
      phone: '+91 98450 22190',
      avatarUrl: '/src/assets/images/avatar_admin.jpg',
      passwordHash: simpleHash('reema2026'),
      createdAt: nowIso,
      active: true,
    },
    {
      id: 'usr_reception',
      name: 'Karan Patel',
      email: 'desk@reemagym.local',
      role: 'receptionist',
      phone: '+91 98450 33102',
      passwordHash: simpleHash('desk2026'),
      createdAt: nowIso,
      active: true,
    },
    {
      id: 'usr_trainer',
      name: 'Vikram Nair',
      email: 'coach@reemagym.local',
      role: 'trainer',
      phone: '+91 98450 44180',
      avatarUrl: '/src/assets/images/avatar_trainer_1.jpg',
      passwordHash: simpleHash('coach2026'),
      createdAt: nowIso,
      active: true,
    },
  ];

  const membershipPlans: MembershipPlan[] = [
    {
      id: 'plan_monthly',
      name: 'Monthly Plan',
      durationDays: 30,
      price: 1800,
      description: 'Flexible 30-day full gym access ideal for beginners and travelers.',
      facilities: ['Strength Floor', 'Cardio Zone', 'Locker Access', 'General Trainer Guidance'],
      status: 'active',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'plan_quarterly',
      name: 'Quarterly Plan',
      durationDays: 90,
      price: 4800,
      description: '3 months of structured training with body composition review.',
      facilities: ['Strength Floor', 'Cardio Zone', 'Locker Access', 'InBody Checkup', 'Group HIIT'],
      status: 'active',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'plan_halfyearly',
      name: 'Half-Yearly Plan',
      durationDays: 180,
      price: 8900,
      description: '6-month commitment plan with nutrition orientation and steam access.',
      facilities: ['All Gym Equipment', 'Cardio Zone', 'Locker & Shower', 'Steam Bath', 'Diet Blueprint'],
      status: 'active',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'plan_yearly',
      name: 'Yearly Plan',
      durationDays: 365,
      price: 15500,
      description: 'Best-value annual membership with priority class bookings.',
      facilities: ['Unlimited Access', 'Steam & Recovery', 'Personal Locker', 'Monthly Assessment', '2 Guest Passes'],
      status: 'active',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'plan_custom',
      name: 'Custom Plan',
      durationDays: 45,
      price: 6500,
      description: 'Custom 45-day transformation block paired with coached sessions.',
      facilities: ['1-on-1 Coaching (12 Sessions)', 'Strength Floor', 'Custom Diet Plan', 'Weekly Check-ins'],
      status: 'active',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  const staff: StaffMember[] = [
    {
      id: 'stf_admin',
      name: 'Reema Sharma',
      phone: '+91 98450 22190',
      email: 'admin@reemagym.local',
      designation: 'Admin',
      role: 'admin',
      salary: 65000,
      joiningDate: addDaysISO(today, -640),
      avatarUrl: '/src/assets/images/avatar_admin.jpg',
      specialization: 'Club Operations & Strength Programming',
      availability: 'Mon–Sat · 07:00 AM – 07:00 PM',
      experienceYears: 9,
      bio: 'Founder of REEMA GYM focused on evidence-based strength culture and member retention.',
      active: true,
      attendance: [
        { date: today, status: 'present', checkIn: '07:12' },
        { date: addDaysISO(today, -1), status: 'present', checkIn: '07:05' },
        { date: addDaysISO(today, -2), status: 'present', checkIn: '07:20' },
      ],
      salaryHistory: [
        { id: 'sal_a1', month: months[4], amount: 65000, paidDate: `${months[4]}-28`, method: 'Bank Transfer', reference: 'NEFT882101' },
        { id: 'sal_a2', month: months[3], amount: 65000, paidDate: `${months[3]}-28`, method: 'Bank Transfer', reference: 'NEFT871042' },
      ],
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'stf_vikram',
      name: 'Vikram Nair',
      phone: '+91 98450 44180',
      email: 'coach@reemagym.local',
      designation: 'Trainer',
      role: 'trainer',
      salary: 38000,
      joiningDate: addDaysISO(today, -410),
      avatarUrl: '/src/assets/images/avatar_trainer_1.jpg',
      specialization: 'Powerlifting & Hypertrophy',
      availability: 'Mon–Sat · 06:00 AM – 02:00 PM',
      experienceYears: 6,
      bio: 'CSCS-inspired barbell specialist coaching progressive overload and injury-free lifting.',
      active: true,
      attendance: [
        { date: today, status: 'present', checkIn: '05:54' },
        { date: addDaysISO(today, -1), status: 'present', checkIn: '06:02' },
        { date: addDaysISO(today, -2), status: 'present', checkIn: '05:58' },
      ],
      salaryHistory: [
        { id: 'sal_v1', month: months[4], amount: 38000, paidDate: `${months[4]}-29`, method: 'Bank Transfer', reference: 'NEFT882118' },
        { id: 'sal_v2', month: months[3], amount: 38000, paidDate: `${months[3]}-29`, method: 'Bank Transfer', reference: 'NEFT871089' },
      ],
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'stf_ananya',
      name: 'Ananya Deshmukh',
      phone: '+91 98450 55912',
      email: 'ananya@reemagym.local',
      designation: 'Trainer',
      role: 'trainer',
      salary: 35000,
      joiningDate: addDaysISO(today, -280),
      avatarUrl: '/src/assets/images/avatar_trainer_2.jpg',
      specialization: 'Fat Loss, Mobility & HIIT',
      availability: 'Mon–Sat · 01:00 PM – 09:30 PM',
      experienceYears: 5,
      bio: 'Personal conditioning coach specializing in metabolic circuits and women’s strength.',
      active: true,
      attendance: [
        { date: today, status: 'present', checkIn: '12:52' },
        { date: addDaysISO(today, -1), status: 'present', checkIn: '13:01' },
        { date: addDaysISO(today, -2), status: 'half-day', checkIn: '15:10' },
      ],
      salaryHistory: [
        { id: 'sal_n1', month: months[4], amount: 35000, paidDate: `${months[4]}-29`, method: 'UPI', reference: 'UPI60194821' },
      ],
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'stf_karan',
      name: 'Karan Patel',
      phone: '+91 98450 33102',
      email: 'desk@reemagym.local',
      designation: 'Receptionist',
      role: 'receptionist',
      salary: 22000,
      joiningDate: addDaysISO(today, -190),
      availability: 'Mon–Sat · 06:30 AM – 03:30 PM',
      active: true,
      attendance: [
        { date: today, status: 'present', checkIn: '06:28' },
        { date: addDaysISO(today, -1), status: 'present', checkIn: '06:35' },
        { date: addDaysISO(today, -2), status: 'absent' },
      ],
      salaryHistory: [
        { id: 'sal_k1', month: months[4], amount: 22000, paidDate: `${months[4]}-30`, method: 'Bank Transfer', reference: 'NEFT882144' },
      ],
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  const memberSpecs: Array<{
    code: string;
    name: string;
    phone: string;
    email: string;
    gender: 'Male' | 'Female' | 'Other';
    dob: string;
    address: string;
    joinOffset: number;
    startOffset: number;
    planId: string;
    status: 'active' | 'expired' | 'inactive';
    paidRatio: number;
    trainerId?: string;
    medical?: string;
  }> = [
    { code: 'RG-1001', name: 'Aarav Mehta', phone: '9880112201', email: 'aarav.mehta@mail.com', gender: 'Male', dob: '1994-05-14', address: '12th Main, Indiranagar, Bengaluru', joinOffset: -155, startOffset: -155, planId: 'plan_yearly', status: 'active', paidRatio: 1, trainerId: 'stf_vikram' },
    { code: 'RG-1002', name: 'Priya Menon', phone: '9880112202', email: 'priya.menon@mail.com', gender: 'Female', dob: '1996-11-22', address: 'HAL 2nd Stage, Bengaluru', joinOffset: -128, startOffset: -84, planId: 'plan_quarterly', status: 'active', paidRatio: 1, trainerId: 'stf_ananya' },
    { code: 'RG-1003', name: 'Rohan Kulkarni', phone: '9880112203', email: 'rohan.k@mail.com', gender: 'Male', dob: '1991-02-09', address: 'Koramangala 4th Block, Bengaluru', joinOffset: -112, startOffset: -26, planId: 'plan_monthly', status: 'active', paidRatio: 0.6, trainerId: 'stf_vikram', medical: 'Mild lower-back tightness' },
    { code: 'RG-1004', name: 'Sneha Reddy', phone: '9880112204', email: 'sneha.reddy@mail.com', gender: 'Female', dob: '1998-08-30', address: 'Domlur Layout, Bengaluru', joinOffset: -94, startOffset: -94, planId: 'plan_halfyearly', status: 'active', paidRatio: 1, trainerId: 'stf_ananya' },
    { code: 'RG-1005', name: 'Siddharth Rao', phone: '9880112205', email: 'sid.rao@mail.com', gender: 'Male', dob: '1989-07-17', address: 'Ulsoor Lake Road, Bengaluru', joinOffset: -88, startOffset: -42, planId: 'plan_monthly', status: 'expired', paidRatio: 1 },
    { code: 'RG-1006', name: 'Neha Verma', phone: '9880112206', email: 'neha.verma@mail.com', gender: 'Female', dob: '1995-03-04', address: 'CV Raman Nagar, Bengaluru', joinOffset: -71, startOffset: -71, planId: 'plan_quarterly', status: 'active', paidRatio: 0.75, trainerId: 'stf_ananya' },
    { code: 'RG-1007', name: 'Arjun Iyer', phone: '9880112207', email: 'arjun.iyer@mail.com', gender: 'Male', dob: '1993-12-12', address: 'Old Airport Road, Bengaluru', joinOffset: -64, startOffset: -27, planId: 'plan_monthly', status: 'active', paidRatio: 1, trainerId: 'stf_vikram' },
    { code: 'RG-1008', name: 'Kavya Nair', phone: '9880112208', email: 'kavya.nair@mail.com', gender: 'Female', dob: '1997-04-21', address: 'Whitefield Main Rd, Bengaluru', joinOffset: -52, startOffset: -52, planId: 'plan_custom', status: 'expired', paidRatio: 0.8, trainerId: 'stf_ananya' },
    { code: 'RG-1009', name: 'Vikash Gupta', phone: '9880112209', email: 'vikash.g@mail.com', gender: 'Male', dob: '1990-09-18', address: 'Marathahalli Bridge, Bengaluru', joinOffset: -39, startOffset: -39, planId: 'plan_halfyearly', status: 'active', paidRatio: 0.65, trainerId: 'stf_vikram' },
    { code: 'RG-1010', name: 'Meera Joshi', phone: '9880112210', email: 'meera.joshi@mail.com', gender: 'Female', dob: '1999-01-27', address: 'Jeevanbheema Nagar, Bengaluru', joinOffset: -28, startOffset: -28, planId: 'plan_yearly', status: 'active', paidRatio: 1, trainerId: 'stf_ananya' },
    { code: 'RG-1011', name: 'Devansh Kapoor', phone: '9880112211', email: 'devansh.k@mail.com', gender: 'Male', dob: '1992-06-05', address: 'Ejipura Main Rd, Bengaluru', joinOffset: -19, startOffset: -19, planId: 'plan_quarterly', status: 'active', paidRatio: 1, trainerId: 'stf_vikram' },
    { code: 'RG-1012', name: 'Riya Bansal', phone: '9880112212', email: 'riya.bansal@mail.com', gender: 'Female', dob: '1996-10-11', address: 'Kalyan Nagar, Bengaluru', joinOffset: -10, startOffset: -10, planId: 'plan_custom', status: 'active', paidRatio: 0.5, trainerId: 'stf_ananya', medical: 'Asthma — carries inhaler' },
    { code: 'RG-1013', name: 'Manish Tiwari', phone: '9880112213', email: 'manish.t@mail.com', gender: 'Male', dob: '1988-03-29', address: 'Bellandur Gate, Bengaluru', joinOffset: -140, startOffset: -140, planId: 'plan_quarterly', status: 'inactive', paidRatio: 1 },
    { code: 'RG-1014', name: 'Ishita Sen', phone: '9880112214', email: 'ishita.sen@mail.com', gender: 'Female', dob: '1997-07-08', address: 'HSR Sector 2, Bengaluru', joinOffset: -3, startOffset: -3, planId: 'plan_monthly', status: 'active', paidRatio: 1, trainerId: 'stf_ananya' },
  ];

  const members: Member[] = [];
  const memberships: MembershipRecord[] = [];
  const payments: PaymentRecord[] = [];

  memberSpecs.forEach((spec, idx) => {
    const plan = membershipPlans.find((p) => p.id === spec.planId) ?? membershipPlans[0];
    const joiningDate = addDaysISO(today, spec.joinOffset);
    const startDate = addDaysISO(today, spec.startOffset);
    const expiryDate = addDaysISO(startDate, plan.durationDays);
    const paidAmount = Math.round(plan.price * spec.paidRatio);
    const pendingAmount = Math.max(0, plan.price - paidAmount);
    const effectiveStatus = spec.status === 'inactive' ? 'inactive' : expiryDate < today ? 'expired' : 'active';
    const memberId = `mem_${idx + 1}`;

    members.push({
      id: memberId,
      memberCode: spec.code,
      fullName: spec.name,
      phone: `+91 ${spec.phone}`,
      email: spec.email,
      gender: spec.gender,
      dateOfBirth: spec.dob,
      address: spec.address,
      joiningDate,
      emergencyContact: `+91 98450 ${10200 + idx}`,
      medicalNotes: spec.medical,
      planId: plan.id,
      planName: plan.name,
      membershipStartDate: startDate,
      membershipExpiryDate: expiryDate,
      status: effectiveStatus,
      assignedTrainerId: spec.trainerId,
      totalFee: plan.price,
      paidAmount,
      pendingAmount,
      createdAt: `${joiningDate}T09:00:00.000Z`,
      updatedAt: nowIso,
    });

    memberships.push({
      id: `mship_${idx + 1}`,
      memberId,
      memberName: spec.name,
      planId: plan.id,
      planName: plan.name,
      startDate,
      expiryDate,
      amount: plan.price,
      paidAmount,
      type: spec.joinOffset < spec.startOffset ? 'renewal' : 'new',
      createdAt: `${startDate}T09:30:00.000Z`,
    });

    const methods: Array<'Cash' | 'UPI' | 'Card' | 'Bank Transfer'> = ['UPI', 'Card', 'Cash', 'Bank Transfer'];
    const method = methods[idx % methods.length];
    payments.push({
      id: `pay_${idx + 1}`,
      receiptNo: `RG-2026-${String(1001 + idx)}`,
      memberId,
      memberCode: spec.code,
      memberName: spec.name,
      planId: plan.id,
      planName: plan.name,
      totalAmount: plan.price,
      amountPaid: paidAmount,
      pendingAfter: pendingAmount,
      method,
      transactionId: method === 'Cash' ? undefined : `TXN${202600 + idx * 17}`,
      paymentDate: startDate,
      status: pendingAmount === 0 ? 'paid' : paidAmount > 0 ? 'partial' : 'pending',
      verificationNote:
        method === 'Cash' ? 'Collected at front desk' : 'Manually recorded — verify statement before reconciling',
      notes: pendingAmount > 0 ? `Remaining balance due: ₹${pendingAmount}` : 'Full payment received',
      recordedBy: idx % 2 === 0 ? 'Reema Sharma' : 'Karan Patel',
      createdAt: `${startDate}T10:15:00.000Z`,
    });
  });

  // Historical renewal payments across earlier months for accurate revenue charts
  months.slice(0, 5).forEach((ym, i) => {
    const sampleAmounts = [15500, 8900, 14400, 12800, 9600];
    payments.push({
      id: `pay_hist_${i + 1}`,
      receiptNo: `RG-HIST-${String(200 + i)}`,
      memberId: members[i % members.length].id,
      memberCode: members[i % members.length].memberCode,
      memberName: members[i % members.length].fullName,
      planId: 'plan_quarterly',
      planName: 'Quarterly Plan',
      totalAmount: sampleAmounts[i],
      amountPaid: sampleAmounts[i],
      pendingAfter: 0,
      method: i % 2 === 0 ? 'UPI' : 'Card',
      transactionId: `HIST${7001 + i}`,
      paymentDate: `${ym}-12`,
      status: 'paid',
      verificationNote: 'Prior month renewal batch',
      recordedBy: 'Reema Sharma',
      createdAt: `${ym}-12T11:00:00.000Z`,
    });
  });

  const expenses: ExpenseRecord[] = [
    { id: 'exp_1', title: 'Monthly Studio Rent', category: 'Rent', amount: 42000, date: `${months[5]}-01`, method: 'Bank Transfer', description: 'Horizon Plaza 2nd floor lease', recordedBy: 'Reema Sharma', createdAt: nowIso },
    { id: 'exp_2', title: 'Electricity & AC Bill', category: 'Electricity', amount: 11400, date: `${months[5]}-03`, method: 'UPI', description: 'BESCOM commercial meter', recordedBy: 'Reema Sharma', createdAt: nowIso },
    { id: 'exp_3', title: 'Housekeeping & Sanitization', category: 'Cleaning', amount: 4500, date: `${months[5]}-05`, method: 'Cash', description: 'Disinfectants & daily housekeeping supplies', recordedBy: 'Karan Patel', createdAt: nowIso },
    { id: 'exp_4', title: 'Cable Machine Servicing', category: 'Maintenance', amount: 3200, date: `${months[5]}-08`, method: 'UPI', description: 'Replaced pulley cable & lubricated rails', recordedBy: 'Reema Sharma', createdAt: nowIso },
    { id: 'exp_5', title: 'Hex Dumbbell Pair (25 kg)', category: 'Equipment', amount: 9800, date: `${months[4]}-18`, method: 'Card', description: 'Added 2 pairs of rubber hex dumbbells', recordedBy: 'Reema Sharma', createdAt: nowIso },
    { id: 'exp_6', title: 'Trainer Salaries (Batch)', category: 'Staff Salary', amount: 73000, date: `${months[4]}-28`, method: 'Bank Transfer', description: 'Vikram & Ananya monthly payout', recordedBy: 'Reema Sharma', createdAt: nowIso },
    { id: 'exp_7', title: 'Studio Rent (Prev Month)', category: 'Rent', amount: 42000, date: `${months[4]}-01`, method: 'Bank Transfer', description: 'Monthly lease payment', recordedBy: 'Reema Sharma', createdAt: nowIso },
    { id: 'exp_8', title: 'Electricity Bill (Prev Month)', category: 'Electricity', amount: 10200, date: `${months[4]}-04`, method: 'UPI', description: 'Commercial electricity bill', recordedBy: 'Reema Sharma', createdAt: nowIso },
    { id: 'exp_9', title: 'Water Dispenser & Towels', category: 'Other Expenses', amount: 2600, date: `${months[3]}-14`, method: 'Cash', description: 'RO refill & microfiber gym towels', recordedBy: 'Karan Patel', createdAt: nowIso },
  ];

  // Realistic attendance across last 10 days including today
  const attendance: AttendanceRecord[] = [];
  const activeMembers = members.filter((m) => m.status === 'active');
  for (let d = 9; d >= 0; d--) {
    const dateStr = addDaysISO(today, -d);
    const countForDay = Math.min(activeMembers.length, 5 + ((d * 3) % 6));
    for (let j = 0; j < countForDay; j++) {
      const m = activeMembers[(j + d) % activeMembers.length];
      const checkInHour = 6 + ((j * 2) % 13);
      const checkInMin = (j * 13 + d * 7) % 60;
      const checkInTime = `${String(checkInHour).padStart(2, '0')}:${String(checkInMin).padStart(2, '0')}`;
      const isCheckedOut = d > 0 || j < 3;
      const checkOutTime = isCheckedOut
        ? `${String(Math.min(22, checkInHour + 1)).padStart(2, '0')}:${String((checkInMin + 42) % 60).padStart(2, '0')}`
        : undefined;
      attendance.push({
        id: `att_${d}_${j}`,
        memberId: m.id,
        memberCode: m.memberCode,
        memberName: m.fullName,
        date: dateStr,
        checkInTime,
        checkOutTime,
        createdAt: `${dateStr}T${checkInTime}:00.000Z`,
      });
    }
  }

  return {
    users,
    members,
    membershipPlans,
    memberships,
    attendance,
    payments,
    expenses,
    staff,
    notifications: [],
    gymSettings: DEFAULT_SETTINGS,
    version: 1,
    lastUpdated: nowIso,
  };
}
