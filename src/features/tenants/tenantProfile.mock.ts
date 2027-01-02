import { accounts, type Account } from './tenants.mock';
import type { AddOnDefinition, AddOnKey, TenantProfile } from './tenantProfile.types';

export const addOnCatalog: readonly AddOnDefinition[] = [
  {
    key: 'whatsapp',
    title: 'WhatsApp integration',
    category: 'Messaging',
    description: 'Send loan updates, reminders and documents through WhatsApp Business.',
    icon: 'message',
  },
  {
    key: 'email',
    title: 'Email integration',
    category: 'Communication',
    description: 'Email statements, welcome kits and payment reminders to customers.',
    icon: 'mail',
  },
  {
    key: 'bankAnalyser',
    title: 'Bank statement analyser',
    category: 'Analysis API',
    description: 'Extract income and cash flow data from uploaded bank statements.',
    icon: 'file',
  },
  {
    key: 'mobileToPan',
    title: 'Mobile-to-PAN verification',
    category: 'Verification API',
    description: "Check the PAN linked to a borrower's registered mobile number.",
    icon: 'person',
  },
  {
    key: 'gstVerification',
    title: 'GST verification',
    category: 'Verification API',
    description: "Check a business's GSTIN, registration status and registered details.",
    icon: 'building',
  },
  {
    key: 'creditBureau',
    title: 'Direct credit bureau access',
    category: 'Credit API',
    description: 'Retrieve reports from CIBIL, CRIF High Mark, Experian and Equifax.',
    icon: 'layers',
  },
  {
    key: 'smsGateway',
    title: 'SMS gateway',
    category: 'Messaging',
    description: 'Send one-time passwords, transaction alerts and application updates.',
    icon: 'phone',
  },
];

export function maskMobile(dialCode: string, mobile: string) {
  return `${dialCode} •••••• ${mobile.slice(-4)}`;
}

export function maskEmail(email: string) {
  const [local = '', domain = ''] = email.split('@');
  if (!local || !domain) return email;
  return `${local[0]}•••••@${domain}`;
}

export function maskGstin(gstin: string) {
  if (gstin.length < 5) return gstin;
  return `${gstin.slice(0, 2)}••••••••••${gstin.slice(-3)}`;
}

function makeAddOns(enabled: AddOnKey[]): Record<AddOnKey, boolean> {
  return {
    whatsapp: enabled.includes('whatsapp'),
    email: enabled.includes('email'),
    bankAnalyser: enabled.includes('bankAnalyser'),
    mobileToPan: enabled.includes('mobileToPan'),
    gstVerification: enabled.includes('gstVerification'),
    creditBureau: enabled.includes('creditBureau'),
    smsGateway: enabled.includes('smsGateway'),
  };
}

interface Seed {
  tenantId: string;
  accountId: string;
  businessName: string;
  contactName: string;
  email: string;
  gstin: string;
  city: string;
  region: string;
  apiAccess: boolean;
  followUpAt: string;
  currentPeriod: string;
  enabled: AddOnKey[];
  bureau: TenantProfile['bureau'];
  applications: number;
  disbursed: number;
  conversionRate: number;
  banks: TenantProfile['bankPerformance'];
}

const seeds: Seed[] = [
  {
    tenantId: 'TEN-8042',
    accountId: '2071893',
    businessName: 'ShivamLoans Financial Services',
    contactName: 'Deepak Kumar',
    email: 'deepak@shivamloans.com',
    gstin: '10ABCDE1234F12A',
    city: 'Gaya',
    region: 'Bihar',
    apiAccess: true,
    followUpAt: '',
    currentPeriod: '23 Dec 2026–22 Jan 2027',
    enabled: ['whatsapp', 'email', 'bankAnalyser', 'creditBureau', 'smsGateway'],
    bureau: {
      bureau: 'CIBIL (TransUnion)',
      provider: 'Verifyal',
      baseFee: 100,
      mobileReport: false,
      gstRate: 18,
      panVerification: true,
      mobileToPanPrefill: 'Default',
    },
    applications: 142,
    disbursed: 2480000,
    conversionRate: 38,
    banks: [
      { bank: 'HDFC Bank', applications: 48, approved: 21, disbursed: 920000, approvalRate: 44 },
      { bank: 'ICICI Bank', applications: 39, approved: 16, disbursed: 680000, approvalRate: 41 },
      { bank: 'Axis Bank', applications: 31, approved: 11, disbursed: 520000, approvalRate: 35 },
      {
        bank: 'Kotak Mahindra',
        applications: 24,
        approved: 6,
        disbursed: 360000,
        approvalRate: 25,
      },
    ],
  },
  {
    tenantId: 'TEN-8089',
    accountId: '2071904',
    businessName: 'Amishree Finances Pvt Ltd',
    contactName: 'Rohan Kulkarni',
    email: 'rohan@amishreefin.com',
    gstin: '27AAACR5123K1Z8',
    city: 'Pune',
    region: 'Maharashtra',
    apiAccess: true,
    followUpAt: '2026-12-28T11:30',
    currentPeriod: '15 Dec 2026–14 Jan 2027',
    enabled: ['whatsapp', 'email', 'mobileToPan', 'creditBureau', 'smsGateway'],
    bureau: {
      bureau: 'CRIF High Mark',
      provider: 'Verifyal',
      baseFee: 90,
      mobileReport: true,
      gstRate: 18,
      panVerification: true,
      mobileToPanPrefill: 'Default',
    },
    applications: 118,
    disbursed: 1940000,
    conversionRate: 34,
    banks: [
      { bank: 'ICICI Bank', applications: 42, approved: 16, disbursed: 760000, approvalRate: 38 },
      { bank: 'HDFC Bank', applications: 37, approved: 14, disbursed: 640000, approvalRate: 38 },
      { bank: 'IDFC First', applications: 22, approved: 6, disbursed: 310000, approvalRate: 27 },
      { bank: 'Bajaj Finserv', applications: 17, approved: 4, disbursed: 230000, approvalRate: 24 },
    ],
  },
  {
    tenantId: 'TEN-8096',
    accountId: '2071918',
    businessName: 'Gambheera Enterprises',
    contactName: 'Srinivas Rao',
    email: 'srinivas@gambheera.in',
    gstin: '36AADFG2841L1Z4',
    city: 'Hyderabad',
    region: 'Telangana',
    apiAccess: false,
    followUpAt: '2026-12-29T15:00',
    currentPeriod: '24 Dec 2026–31 Dec 2026',
    enabled: ['whatsapp', 'email'],
    bureau: {
      bureau: 'CIBIL (TransUnion)',
      provider: 'Verifyal',
      baseFee: 100,
      mobileReport: false,
      gstRate: 18,
      panVerification: false,
      mobileToPanPrefill: 'Off',
    },
    applications: 28,
    disbursed: 340000,
    conversionRate: 21,
    banks: [
      { bank: 'SBI', applications: 14, approved: 3, disbursed: 180000, approvalRate: 21 },
      { bank: 'HDFC Bank', applications: 14, approved: 3, disbursed: 160000, approvalRate: 21 },
    ],
  },
  {
    tenantId: 'TEN-0095',
    accountId: '2070095',
    businessName: 'Eimstone Loans LLP',
    contactName: 'Vikram Nair',
    email: 'vikram@eimstoneloans.com',
    gstin: '32ABHFE9021C1Z9',
    city: 'Kochi',
    region: 'Kerala',
    apiAccess: false,
    followUpAt: '',
    currentPeriod: '01 Dec 2026–31 Dec 2026',
    enabled: ['email', 'smsGateway'],
    bureau: {
      bureau: 'Experian',
      provider: 'ScoreHub',
      baseFee: 85,
      mobileReport: false,
      gstRate: 18,
      panVerification: true,
      mobileToPanPrefill: 'Off',
    },
    applications: 16,
    disbursed: 190000,
    conversionRate: 25,
    banks: [
      { bank: 'Federal Bank', applications: 10, approved: 3, disbursed: 120000, approvalRate: 30 },
      { bank: 'HDFC Bank', applications: 6, approved: 1, disbursed: 70000, approvalRate: 17 },
    ],
  },
  {
    tenantId: 'TEN-6003',
    accountId: '2076003',
    businessName: 'Vistara Finserv Solutions',
    contactName: 'Ananya Deshmukh',
    email: 'ananya@vistarafinserv.com',
    gstin: '27AAFCV3981D1Z2',
    city: 'Mumbai',
    region: 'Maharashtra',
    apiAccess: true,
    followUpAt: '2026-12-30T10:00',
    currentPeriod: '10 Dec 2026–09 Jan 2027',
    enabled: ['whatsapp', 'email', 'bankAnalyser', 'gstVerification', 'creditBureau', 'smsGateway'],
    bureau: {
      bureau: 'CIBIL (TransUnion)',
      provider: 'Verifyal',
      baseFee: 100,
      mobileReport: true,
      gstRate: 18,
      panVerification: true,
      mobileToPanPrefill: 'Default',
    },
    applications: 214,
    disbursed: 4120000,
    conversionRate: 43,
    banks: [
      { bank: 'HDFC Bank', applications: 72, approved: 34, disbursed: 1580000, approvalRate: 47 },
      { bank: 'Axis Bank', applications: 54, approved: 24, disbursed: 1060000, approvalRate: 44 },
      { bank: 'ICICI Bank', applications: 51, approved: 21, disbursed: 920000, approvalRate: 41 },
      {
        bank: 'Kotak Mahindra',
        applications: 37,
        approved: 13,
        disbursed: 560000,
        approvalRate: 35,
      },
    ],
  },
  {
    tenantId: 'TEN-6027',
    accountId: '2076027',
    businessName: 'Aveni Loans Advisory',
    contactName: 'Kavita Menon',
    email: 'kavita@aveniloans.in',
    gstin: '29AABCA4812P1Z6',
    city: 'Bengaluru',
    region: 'Karnataka',
    apiAccess: false,
    followUpAt: '2026-12-28T16:30',
    currentPeriod: '22 Dec 2026–29 Dec 2026',
    enabled: ['whatsapp', 'email', 'smsGateway'],
    bureau: {
      bureau: 'Equifax',
      provider: 'ScoreHub',
      baseFee: 80,
      mobileReport: false,
      gstRate: 18,
      panVerification: false,
      mobileToPanPrefill: 'Off',
    },
    applications: 34,
    disbursed: 480000,
    conversionRate: 26,
    banks: [
      { bank: 'ICICI Bank', applications: 18, approved: 5, disbursed: 290000, approvalRate: 28 },
      { bank: 'Axis Bank', applications: 16, approved: 4, disbursed: 190000, approvalRate: 25 },
    ],
  },
  {
    tenantId: 'TEN-8000',
    accountId: '2078000',
    businessName: 'Lotus Advisory Services',
    contactName: 'Neha Agarwal',
    email: 'neha@lotusadvisory.in',
    gstin: '07AADCL7142N1Z1',
    city: 'New Delhi',
    region: 'Delhi',
    apiAccess: true,
    followUpAt: '',
    currentPeriod: '05 Dec 2026–04 Jan 2027',
    enabled: ['whatsapp', 'email', 'mobileToPan'],
    bureau: {
      bureau: 'CIBIL (TransUnion)',
      provider: 'Verifyal',
      baseFee: 100,
      mobileReport: false,
      gstRate: 18,
      panVerification: true,
      mobileToPanPrefill: 'Default',
    },
    applications: 64,
    disbursed: 980000,
    conversionRate: 31,
    banks: [
      { bank: 'HDFC Bank', applications: 28, approved: 10, disbursed: 470000, approvalRate: 36 },
      { bank: 'IndusInd Bank', applications: 20, approved: 6, disbursed: 310000, approvalRate: 30 },
      { bank: 'SBI', applications: 16, approved: 4, disbursed: 200000, approvalRate: 25 },
    ],
  },
  {
    tenantId: 'TEN-8021',
    accountId: '2078021',
    businessName: 'Orchid Finance Corp',
    contactName: 'Prakash Joshi',
    email: 'prakash@orchidfinance.com',
    gstin: '24AAECO6192H1Z3',
    city: 'Ahmedabad',
    region: 'Gujarat',
    apiAccess: true,
    followUpAt: '2027-01-03T11:00',
    currentPeriod: '12 Dec 2026–11 Jan 2027',
    enabled: [
      'whatsapp',
      'email',
      'bankAnalyser',
      'mobileToPan',
      'gstVerification',
      'creditBureau',
      'smsGateway',
    ],
    bureau: {
      bureau: 'CIBIL (TransUnion)',
      provider: 'Verifyal',
      baseFee: 100,
      mobileReport: true,
      gstRate: 18,
      panVerification: true,
      mobileToPanPrefill: 'Default',
    },
    applications: 186,
    disbursed: 3650000,
    conversionRate: 41,
    banks: [
      { bank: 'HDFC Bank', applications: 62, approved: 27, disbursed: 1410000, approvalRate: 44 },
      {
        bank: 'Kotak Mahindra',
        applications: 48,
        approved: 20,
        disbursed: 980000,
        approvalRate: 42,
      },
      { bank: 'ICICI Bank', applications: 44, approved: 17, disbursed: 780000, approvalRate: 39 },
      { bank: 'Axis Bank', applications: 32, approved: 12, disbursed: 480000, approvalRate: 38 },
    ],
  },
  {
    tenantId: 'TEN-6918',
    accountId: '2076918',
    businessName: 'Summit Credit Partners',
    contactName: 'Siddharth Verma',
    email: 'siddharth@summitcredit.in',
    gstin: '09AAECS9034R1Z7',
    city: 'Noida',
    region: 'Uttar Pradesh',
    apiAccess: true,
    followUpAt: '',
    currentPeriod: '01 Jul 2026–30 Jun 2027',
    enabled: ['whatsapp', 'email', 'bankAnalyser', 'gstVerification', 'creditBureau', 'smsGateway'],
    bureau: {
      bureau: 'CRIF High Mark',
      provider: 'Verifyal',
      baseFee: 90,
      mobileReport: true,
      gstRate: 18,
      panVerification: true,
      mobileToPanPrefill: 'Default',
    },
    applications: 248,
    disbursed: 5240000,
    conversionRate: 45,
    banks: [
      { bank: 'HDFC Bank', applications: 86, approved: 41, disbursed: 1980000, approvalRate: 48 },
      { bank: 'ICICI Bank', applications: 71, approved: 32, disbursed: 1520000, approvalRate: 45 },
      { bank: 'Axis Bank', applications: 54, approved: 23, disbursed: 1090000, approvalRate: 43 },
      { bank: 'Yes Bank', applications: 37, approved: 16, disbursed: 650000, approvalRate: 43 },
    ],
  },
  {
    tenantId: 'TEN-7337',
    accountId: '2077337',
    businessName: 'Riveroak Lending Pvt Ltd',
    contactName: 'Meera Iyer',
    email: 'meera@riveroaklending.com',
    gstin: '33AABCR7721Q1Z5',
    city: 'Chennai',
    region: 'Tamil Nadu',
    apiAccess: true,
    followUpAt: '2026-12-29T14:00',
    currentPeriod: '19 Dec 2026–18 Jan 2027',
    enabled: ['whatsapp', 'email', 'bankAnalyser', 'creditBureau'],
    bureau: {
      bureau: 'CIBIL (TransUnion)',
      provider: 'Verifyal',
      baseFee: 100,
      mobileReport: false,
      gstRate: 18,
      panVerification: true,
      mobileToPanPrefill: 'Default',
    },
    applications: 132,
    disbursed: 2310000,
    conversionRate: 36,
    banks: [
      { bank: 'HDFC Bank', applications: 49, approved: 19, disbursed: 910000, approvalRate: 39 },
      { bank: 'ICICI Bank', applications: 44, approved: 16, disbursed: 760000, approvalRate: 36 },
      {
        bank: 'IndusInd Bank',
        applications: 39,
        approved: 12,
        disbursed: 640000,
        approvalRate: 31,
      },
    ],
  },
  {
    tenantId: 'TEN-8301',
    accountId: '2078301',
    businessName: 'Prime Capital Finserv',
    contactName: 'Arvind Malhotra',
    email: 'arvind@primecapital.co.in',
    gstin: '06AAACP8310T1Z0',
    city: 'Gurugram',
    region: 'Haryana',
    apiAccess: true,
    followUpAt: '2027-01-05T12:00',
    currentPeriod: '08 Dec 2026–07 Jan 2027',
    enabled: [
      'whatsapp',
      'email',
      'bankAnalyser',
      'mobileToPan',
      'gstVerification',
      'creditBureau',
      'smsGateway',
    ],
    bureau: {
      bureau: 'CIBIL (TransUnion)',
      provider: 'Verifyal',
      baseFee: 100,
      mobileReport: true,
      gstRate: 18,
      panVerification: true,
      mobileToPanPrefill: 'Default',
    },
    applications: 229,
    disbursed: 4890000,
    conversionRate: 44,
    banks: [
      { bank: 'HDFC Bank', applications: 81, approved: 39, disbursed: 1870000, approvalRate: 48 },
      { bank: 'Axis Bank', applications: 62, approved: 27, disbursed: 1310000, approvalRate: 44 },
      { bank: 'ICICI Bank', applications: 50, approved: 21, disbursed: 1020000, approvalRate: 42 },
      { bank: 'IDFC First', applications: 36, approved: 14, disbursed: 690000, approvalRate: 39 },
    ],
  },
  {
    tenantId: 'TEN-8302',
    accountId: '2078302',
    businessName: 'Smart Loans Hub',
    contactName: 'Pooja Sharma',
    email: 'pooja@smartloanshub.com',
    gstin: '08AADCS4102M1Z2',
    city: 'Jaipur',
    region: 'Rajasthan',
    apiAccess: false,
    followUpAt: '2026-12-30T17:00',
    currentPeriod: '20 Dec 2026–19 Jan 2027',
    enabled: ['whatsapp', 'email', 'smsGateway'],
    bureau: {
      bureau: 'Experian',
      provider: 'ScoreHub',
      baseFee: 85,
      mobileReport: false,
      gstRate: 18,
      panVerification: true,
      mobileToPanPrefill: 'Default',
    },
    applications: 74,
    disbursed: 1120000,
    conversionRate: 30,
    banks: [
      { bank: 'SBI', applications: 30, approved: 10, disbursed: 460000, approvalRate: 33 },
      { bank: 'HDFC Bank', applications: 26, approved: 8, disbursed: 410000, approvalRate: 31 },
      {
        bank: 'Bank of Baroda',
        applications: 18,
        approved: 4,
        disbursed: 250000,
        approvalRate: 22,
      },
    ],
  },
  {
    tenantId: 'TEN-8303',
    accountId: '2078303',
    businessName: 'Easy Credit Network',
    contactName: 'Karan Mehta',
    email: 'karan@easycreditnet.in',
    gstin: '19AABCE6490B1Z8',
    city: 'Kolkata',
    region: 'West Bengal',
    apiAccess: false,
    followUpAt: '',
    currentPeriod: '20 Nov 2026–19 Dec 2026',
    enabled: ['email'],
    bureau: {
      bureau: 'CIBIL (TransUnion)',
      provider: 'Verifyal',
      baseFee: 100,
      mobileReport: false,
      gstRate: 18,
      panVerification: false,
      mobileToPanPrefill: 'Off',
    },
    applications: 42,
    disbursed: 540000,
    conversionRate: 19,
    banks: [
      { bank: 'Axis Bank', applications: 22, approved: 4, disbursed: 290000, approvalRate: 18 },
      { bank: 'ICICI Bank', applications: 20, approved: 4, disbursed: 250000, approvalRate: 20 },
    ],
  },
];

function createMonthlySeries(total: number) {
  const weights = [0.11, 0.14, 0.16, 0.18, 0.19, 0.22];
  const months = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return months.map((month, i) => ({ month, count: Math.max(2, Math.round(total * weights[i]!)) }));
}

function buildProfileFromSeed(seed: Seed, account: Account): TenantProfile {
  const totalAmount = Number((account.offer.base + account.offer.tax).toFixed(2));
  const walletTx: TenantProfile['walletTransactions'] =
    account.wallet > 0
      ? [
          {
            id: `WTX-${seed.accountId.slice(-4)}-1`,
            date: '18 Dec 2026',
            type: 'Recharge',
            description: 'Initial wallet credit',
            amount: account.wallet,
            balanceAfter: account.wallet,
          },
        ]
      : [];

  return {
    tenantId: seed.tenantId,
    accountId: seed.accountId,
    businessName: seed.businessName,
    contactName: seed.contactName,
    mobile: maskMobile('+91', account.digits.padStart(10, '9')),
    mobileFull: `${account.details?.dialCode ?? '+91'} ${account.details?.mobile ?? account.digits.padStart(10, '9')}`,
    email: maskEmail(seed.email),
    emailFull: seed.email,
    gstin: maskGstin(seed.gstin),
    gstinFull: seed.gstin,
    city: seed.city,
    region: seed.region,
    apiAccess: seed.apiAccess,
    followUpAt: seed.followUpAt,
    currentPeriod: seed.currentPeriod,
    addOns: makeAddOns(seed.enabled),
    bureau: seed.bureau,
    analytics: {
      activeUsers: account.used,
      totalApplications: seed.applications,
      disbursedAmount: seed.disbursed,
      conversionRate: seed.conversionRate,
      monthlyApplications: createMonthlySeries(seed.applications),
    },
    subscriptions: [
      {
        id: `SUB-${seed.accountId.slice(-4)}-2`,
        plan: account.offer.plan,
        cycle: account.offer.cycle,
        period: seed.currentPeriod,
        amount: totalAmount,
        status: account.offer.plan === 'Free Trial' ? 'Trial' : 'Active',
      },
      {
        id: `SUB-${seed.accountId.slice(-4)}-1`,
        plan: 'Free Trial',
        cycle: '7 days',
        period: '16 Nov 2026–23 Nov 2026',
        amount: 0,
        status: 'Completed',
      },
    ],
    payments:
      totalAmount > 0
        ? [
            {
              id: `PAY-${seed.accountId.slice(-4)}-1`,
              date: '23 Dec 2026',
              description: `${account.offer.plan} Plan (${account.offer.cycle})`,
              method: 'UPI / NetBanking',
              amount: totalAmount,
              status: account.status === 'Inactive' ? 'Pending' : 'Paid',
            },
          ]
        : [],
    activityLogs: [
      {
        id: `LOG-${seed.accountId.slice(-4)}-2`,
        timestamp: '24 Dec 2026, 04:15 PM',
        actor: account.owner,
        action: 'Remark updated',
        detail: `Marked as "${account.remark}"`,
      },
      {
        id: `LOG-${seed.accountId.slice(-4)}-1`,
        timestamp: '18 Dec 2026, 11:20 AM',
        actor: 'Arjun Mehta',
        action: 'Account configured',
        detail: `Provisioned ${account.offer.plan} plan with ${account.seats} seats`,
      },
    ],
    walletTransactions: walletTx,
    bankPerformance: seed.banks,
  };
}

export const tenantProfiles: Record<string, TenantProfile> = Object.fromEntries(
  seeds.map((seed) => {
    const account = accounts.find((a) => a.id === seed.tenantId)!;
    return [seed.tenantId, buildProfileFromSeed(seed, account)];
  }),
);

export function buildDefaultTenantProfile(account: Account): TenantProfile {
  const numericId = account.id.replace(/\D/g, '').padStart(4, '0');
  const details = account.details;
  const totalAmount = Number((account.offer.base + account.offer.tax).toFixed(2));
  return {
    tenantId: account.id,
    accountId: `208${numericId}`,
    businessName: account.name,
    contactName: details?.contact ?? 'Primary Contact',
    mobile: maskMobile(details?.dialCode ?? '+91', details?.mobile ?? account.digits),
    mobileFull: `${details?.dialCode ?? '+91'} ${details?.mobile ?? account.digits}`,
    email: maskEmail(details?.email ?? 'contact@example.com'),
    emailFull: details?.email ?? 'contact@example.com',
    gstin: maskGstin(details?.gstin ?? '22ABCDE1234F1Z5'),
    gstinFull: details?.gstin ?? '22ABCDE1234F1Z5',
    city: details?.city ?? 'Mumbai',
    region: details?.region ?? 'Maharashtra',
    apiAccess: details?.apiAccess ?? false,
    followUpAt: '',
    currentPeriod: account.days ? `${account.days} days remaining` : 'Current billing cycle',
    addOns: makeAddOns(['whatsapp', 'email']),
    bureau: {
      bureau: 'CIBIL (TransUnion)',
      provider: 'Verifyal',
      baseFee: 100,
      mobileReport: false,
      gstRate: 18,
      panVerification: true,
      mobileToPanPrefill: 'Default',
    },
    analytics: {
      activeUsers: account.used,
      totalApplications: 0,
      disbursedAmount: 0,
      conversionRate: 0,
      monthlyApplications: createMonthlySeries(0),
    },
    subscriptions: [
      {
        id: `SUB-${numericId}-1`,
        plan: account.offer.plan,
        cycle: account.offer.cycle,
        period: account.days ? `${account.days} days trial` : 'Active cycle',
        amount: totalAmount,
        status: account.offer.plan === 'Free Trial' ? 'Trial' : 'Active',
      },
    ],
    payments: [],
    activityLogs: [
      {
        id: `LOG-${numericId}-1`,
        timestamp: 'Just now',
        actor: account.owner,
        action: 'Tenant created',
        detail: `Onboarded on ${account.offer.plan} (${account.offer.cycle})`,
      },
    ],
    walletTransactions:
      account.wallet > 0
        ? [
            {
              id: `WTX-${numericId}-1`,
              date: 'Today',
              type: 'Recharge',
              description: 'Initial wallet deposit',
              amount: account.wallet,
              balanceAfter: account.wallet,
            },
          ]
        : [],
    bankPerformance: [],
  };
}
