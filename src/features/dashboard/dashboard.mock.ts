export const reportDate = '25 Dec 2026';
export const metrics = [
  { title: 'Total Tenants', value: 250, icon: 'users', change: '+12%', note: 'vs last month' },
  {
    title: 'Active Subscriptions',
    value: 210,
    icon: 'active',
    note: '84% of tenants · 182 annual, 28 monthly',
  },
  {
    title: 'New Tenants This Week',
    value: 12,
    icon: 'add',
    badge: '+20% vs last week',
    note: 'Joined in 7 days · 3 pending onboarding',
  },
  { title: 'Demos', value: 14, change: '+8%', note: 'vs last month' },
] as const;
export const growth = [
  { month: 'Jul', count: 132 },
  { month: 'Aug', count: 163 },
  { month: 'Sep', count: 169 },
  { month: 'Oct', count: 166 },
  { month: 'Nov', count: 223 },
  { month: 'Dec', count: 250 },
];
export const plans = [
  { name: 'Basic', count: 100, color: '#265ed6' },
  { name: 'Premium', count: 80, color: '#7953da' },
  { name: 'Professional', count: 40, color: '#00a68f' },
  { name: 'Free Trial', count: 30, color: '#f5aa40' },
];
const sample = [
  {
    name: 'ABC Finance',
    sector: 'DSA Partner',
    plan: 'Premium',
    used: 12,
    seats: 15,
    extras: 5,
    revenue: '₹1,797',
    date: '25 Jan 2027',
    event: 'Renewal',
    health: '94%',
    level: 'Active',
    status: 'Active',
    tone: 'blue',
  },
  {
    name: 'Smart Loans',
    sector: 'NBFC',
    plan: 'Basic',
    used: 5,
    seats: 5,
    extras: null,
    revenue: '₹499',
    date: '29 Dec 2026',
    event: 'Due in 4 days',
    health: '62%',
    level: 'Moderate',
    status: 'Due Soon',
    tone: 'purple',
  },
  {
    name: 'Prime Capital',
    sector: 'Retail Lender',
    plan: 'Professional',
    used: 22,
    seats: 25,
    extras: 1,
    revenue: '₹1,499',
    date: '12 Jan 2027',
    event: 'Renewal',
    health: '98%',
    level: 'High',
    status: 'Active',
    tone: 'green',
  },
  {
    name: 'Royal Finance',
    sector: 'Microfinance',
    plan: 'Free Trial',
    used: 2,
    seats: 3,
    extras: null,
    revenue: '₹0 (Trial)',
    date: '30 Dec 2026',
    event: 'Trial ends',
    health: '45%',
    level: 'Low',
    status: 'Trial',
    tone: 'gold',
  },
  {
    name: 'Easy Credit',
    sector: 'DSA Network',
    plan: 'Premium',
    used: 8,
    seats: 10,
    extras: 0,
    revenue: '₹999',
    date: '20 Dec 2026',
    event: 'Expired',
    health: 'Inactive',
    level: '',
    status: 'Expired',
    tone: 'red',
  },
];
// Fill the remaining pages with deterministic examples matching the plan breakdown.
const remaining = plans.flatMap((plan) =>
  Array<string>(plan.count - sample.filter((row) => row.plan === plan.name).length).fill(plan.name),
);
const rows = [
  ...sample,
  ...remaining.map((plan, index) => {
    const template = sample.find((row) => row.plan === plan)!;
    return { ...template, name: template.name + ' ' + (index + 6) };
  }),
];
export const tenants = rows.map((row, index) => ({
  ...row,
  id: 'TEN' + String(index + 1).padStart(3, '0'),
  domain: row.name.toLowerCase().replaceAll(' ', '') + '.example',
}));
export type Tenant = (typeof tenants)[number];
