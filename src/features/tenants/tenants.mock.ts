export const plans = ['Basic', 'Premium', 'Professional', 'Free Trial'] as const;
export const offers = [
  { plan: 'Basic', cycle: 'Monthly', base: 499, tax: 89.82 },
  { plan: 'Premium', cycle: 'Monthly', base: 999, tax: 179.82 },
  { plan: 'Professional', cycle: 'Monthly', base: 1499, tax: 269.82 },
  { plan: 'Professional', cycle: 'Yearly', base: 14990, tax: 2698.2 },
  { plan: 'Free Trial', cycle: '7 days', base: 0, tax: 0 },
] as const;
export const owners = ['C. Akhila', 'Mira Shah', 'Isha Rao', 'Neel Jain', 'Riya Sen', 'Unassigned'];
export const accountStatuses = ['Active', 'Inactive', 'Pending Approval / On Hold'] as const;
export const regions = [
  'Andaman and Nicobar Islands',
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chandigarh',
  'Chhattisgarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jammu and Kashmir',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Ladakh',
  'Lakshadweep',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Puducherry',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
];
export const remarks = [
  'New tenant',
  'Demo requested',
  'Demo scheduled',
  'No answer',
  'Test tenant',
  'Demo completed',
  'Follow-up due',
];
export interface Account {
  id: string;
  name: string;
  digits: string;
  status: (typeof accountStatuses)[number];
  details?: {
    contact: string;
    mobile: string;
    dialCode: string;
    email: string;
    gstin: string;
    city: string;
    region: string;
    address: string;
    apiAccess: boolean;
    logo?: File;
  };
  remark: string;
  offer: (typeof offers)[number];
  used: number;
  seats: number;
  owner: string;
  wallet: number;
  days: number;
}
function account(
  id: string,
  name: string,
  digits: string,
  remark: string,
  offer: Account['offer'],
  used: number,
  seats: number,
  owner: string,
  days = 0,
  wallet = 0,
  status: Account['status'] = 'Active',
): Account {
  return { id: 'TEN-' + id, name, digits, remark, offer, used, seats, owner, days, wallet, status };
}
const [basic, premium, professional, yearly, trial] = offers;
export const accounts = [
  account('8042', 'Shivam Loans', '8021', 'Demo requested', basic, 12, 15, 'Mira Shah'),
  account('8089', 'Amishree Finances', '2584', 'Demo scheduled', premium, 5, 5, 'Isha Rao'),
  account('8096', 'Gambheera Enterprises', '8847', 'No answer', trial, 22, 25, 'Neel Jain', 4),
  account('0095', 'Eimstone Loans', '3977', 'Test tenant', basic, 2, 3, 'Unassigned'),
  account('6003', 'Vistara Finserv', '3380', 'Demo completed', premium, 22, 25, 'Mira Shah'),
  account('6027', 'Aveni Loans', '6086', 'No answer', trial, 12, 25, 'Isha Rao', 2),
  account('8000', 'Lotus Advisory', '3803', 'Demo requested', basic, 2, 3, 'Riya Sen'),
  account(
    '8021',
    'Orchid Finance',
    '6912',
    'Demo completed',
    professional,
    8,
    10,
    'Neel Jain',
    0,
    500,
  ),
  account('6918', 'Summit Credit', '1325', 'Demo completed', yearly, 8, 10, 'Mira Shah'),
  account('7337', 'Riveroak Lending', '4216', 'Follow-up due', premium, 14, 20, 'Riya Sen'),
  account('8301', 'Prime Capital', '1942', 'Demo completed', professional, 22, 25, 'Isha Rao'),
  account('8302', 'Smart Loans', '3590', 'Follow-up due', basic, 5, 5, 'Riya Sen'),
  account(
    '8303',
    'Easy Credit',
    '0462',
    'No answer',
    premium,
    8,
    10,
    'Unassigned',
    0,
    0,
    'Inactive',
  ),
];
