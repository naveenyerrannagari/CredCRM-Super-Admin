import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { mockAdmin } from '../features/auth/auth.mock';
import { isSignedIn, startSession } from '../features/auth/session';
import { QueryClientProvider } from '@tanstack/react-query';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, expect, it } from 'vitest';
import { routes } from './routes';
import { createQueryClient } from './queryClient';
afterEach(() => {
  cleanup();
  sessionStorage.clear();
});
function openRoute(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <QueryClientProvider client={createQueryClient()}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return router;
}
it.each([
  '/',
  '/dashboard',
  '/tenants',
  '/tenants/new',
  '/subscriptions',
  '/plans',
  '/renewals',
  '/billing',
  '/activity-logs',
  '/demos',
  '/missing',
])('protects %s without mounting the admin layout', async (path) => {
  const router = openRoute(path);
  await screen.findByRole('heading', { name: 'Sign In to Admin Portal' });
  expect(router.state.location.pathname).toBe('/login');
  expect(screen.queryByRole('navigation')).toBeNull();
});
it('validates input, rejects bad credentials and signs in only after success', async () => {
  const router = openRoute('/login');
  const submit = await screen.findByRole('button', { name: 'Sign In to Portal' });
  fireEvent.click(submit);
  await screen.findByText('Enter your work email.');
  await screen.findByText('Enter your password.');
  const email = screen.getByLabelText('Work Email or Username');
  const password = screen.getByLabelText('Password');
  fireEvent.change(email, { target: { value: 'bad' } });
  fireEvent.change(password, { target: { value: 'incorrect' } });
  fireEvent.click(submit);
  await screen.findByText('Enter a valid email address.');
  fireEvent.change(email, { target: { value: mockAdmin.email } });
  fireEvent.click(submit);
  expect((await screen.findByText('Signing in…')).hasAttribute('disabled')).toBe(true);
  await screen.findByRole('alert', {}, { timeout: 2000 });
  expect(screen.getByText('Invalid email or password.')).toBeTruthy();
  expect(router.state.location.pathname).toBe('/login');
  expect(sessionStorage.length).toBe(0);
  fireEvent.change(password, { target: { value: mockAdmin.password } });
  fireEvent.click(screen.getByRole('checkbox'));
  fireEvent.click(submit);
  await screen.findByText('Signed in successfully.', {}, { timeout: 2500 });
  expect(router.state.location.pathname).toBe('/dashboard');
  expect(isSignedIn()).toBe(true);
  expect(JSON.stringify(sessionStorage).includes(mockAdmin.password)).toBe(false);
  fireEvent.click(screen.getByRole('button', { name: 'Log out' }));
  expect((await screen.findByLabelText<HTMLInputElement>('Work Email or Username')).value).toBe(
    mockAdmin.email,
  );
  expect(screen.getByLabelText<HTMLInputElement>('Password').value).toBe('');
  expect(router.state.location.pathname).toBe('/login');
  expect(isSignedIn()).toBe(false);
});
it.each(['/login', '/dashboard', '/'])('restores a signed-in session from %s', async (path) => {
  startSession(mockAdmin.email, false);
  const router = openRoute(path);
  await screen.findByRole('heading', { name: 'Tenant Dashboard' });
  expect(router.state.location.pathname).toBe('/dashboard');
  expect(screen.queryByRole('status')).toBeNull();
  expect(screen.getByRole('navigation', { name: 'Main' })).toBeTruthy();
  expect(screen.getByRole('banner')).toBeTruthy();
});
it('provides a route back from unknown paths', () => {
  startSession(mockAdmin.email, false);
  openRoute('/missing');
  expect(screen.getByRole('link', { name: 'Return home' }).getAttribute('href')).toBe('/');
});
it('searches tenant domains and combines table filters with pagination', async () => {
  startSession(mockAdmin.email, false);
  openRoute('/dashboard');
  await screen.findByText('ABC Finance (TEN001)');
  const search = screen.getByLabelText('Search by tenant name, ID, or domain');
  fireEvent.change(search, { target: { value: 'abcfinance.example' } });
  expect(screen.getByText('Showing 1–1 of 1 tenants')).toBeTruthy();
  fireEvent.change(screen.getByLabelText('All Plans'), { target: { value: 'Basic' } });
  expect(screen.getByText('No tenants match your search or filters.')).toBeTruthy();
  fireEvent.change(search, { target: { value: '' } });
  expect(screen.getByText('Showing 1–5 of 100 tenants')).toBeTruthy();
  fireEvent.click(screen.getByLabelText('Next page'));
  expect(screen.getByText('Showing 6–10 of 100 tenants')).toBeTruthy();
  fireEvent.change(screen.getByLabelText('Rows per page'), { target: { value: '10' } });
  expect(screen.getByText('Showing 1–10 of 100 tenants')).toBeTruthy();
  fireEvent.change(screen.getByLabelText('Search tenants'), { target: { value: 'ten002' } });
  expect(screen.getByText('Smart Loans (TEN002)')).toBeTruthy();
  expect(screen.getByText('Showing 1–1 of 1 tenants')).toBeTruthy();
});
it('changes the growth period and toggles displayed tenant columns', async () => {
  startSession(mockAdmin.email, false);
  openRoute('/dashboard');
  await screen.findByText('Tenant Growth & Onboarding');
  fireEvent.click(screen.getByLabelText('Jul: 132 tenants'));
  expect(screen.getByText('132 tenants')).toBeTruthy();
  fireEvent.change(screen.getByLabelText('Growth period'), { target: { value: '3' } });
  expect(screen.queryByText('Jul')).toBeNull();
  expect(screen.getByText('250 tenants')).toBeTruthy();
  fireEvent.click(screen.getByText('Column view'));
  fireEvent.click(screen.getByLabelText('Monthly Revenue'));
  expect(screen.queryByText('₹1,797')).toBeNull();
});

it('opens Tenants in list view and preserves pagination and selection across view switches', async () => {
  startSession(mockAdmin.email, false);
  const router = openRoute('/dashboard');
  await screen.findByRole('heading', { name: 'Tenant Dashboard' });
  fireEvent.click(screen.getByRole('link', { name: 'Tenants' }));
  await screen.findByRole('table', { name: 'Tenant accounts' });
  expect(router.state.location.pathname).toBe('/tenants');
  expect(screen.getByText('List View').getAttribute('aria-pressed')).toBe('true');
  fireEvent.click(screen.getByLabelText('Next page'));
  fireEvent.click(screen.getByLabelText('Select Smart Loans'));
  fireEvent.click(screen.getByText('Grid View'));
  expect(screen.queryByRole('table')).toBeNull();
  expect(screen.getAllByRole('article')).toHaveLength(2);
  expect(screen.getByLabelText('Select Smart Loans').getAttribute('aria-pressed')).toBe('true');
  fireEvent.click(screen.getByText('List View'));
  expect(screen.getByLabelText<HTMLInputElement>('Select Smart Loans').checked).toBe(true);
  fireEvent.click(screen.getByText('Grid View'));
  fireEvent.click(screen.getByRole('link', { name: 'Tenants' }));
  await screen.findByRole('table');
});
it('applies tenant filters in both views and resets an empty result', async () => {
  startSession(mockAdmin.email, false);
  openRoute('/tenants');
  await screen.findByText('Shivam Loans');
  fireEvent.change(screen.getByLabelText('Billing cycle'), { target: { value: 'Yearly' } });
  fireEvent.click(screen.getByText('Apply'));
  await screen.findByText('Showing 1–1 of 1 tenants');
  fireEvent.click(screen.getByText('Grid View'));
  expect(screen.getByText('Summit Credit')).toBeTruthy();
  fireEvent.change(screen.getByLabelText('Search name or ID'), { target: { value: 'TEN-8042' } });
  fireEvent.click(screen.getByText('Apply'));
  fireEvent.click(await screen.findByText('Reset filters'));
  expect(screen.getAllByRole('article')).toHaveLength(10);
  fireEvent.change(screen.getByLabelText('Search by tenant name or ID'), {
    target: { value: 'TEN-8042' },
  });
  expect(screen.getAllByRole('article')).toHaveLength(1);
  expect(screen.getByText('Shivam Loans')).toBeTruthy();
});

it('validates onboarding from Dashboard and shows the new pending tenant with confirmation', async () => {
  startSession(mockAdmin.email, false);
  const router = openRoute('/dashboard');
  fireEvent.click(await screen.findByText('Add Tenant'));
  const create = await screen.findByText('Create Tenant Account');
  expect(router.state.location.pathname).toBe('/tenants/new');
  fireEvent.click(create);
  await screen.findByText('Enter a 10-digit mobile number.');
  expect(screen.queryByText('Tenant Account is Created')).toBeNull();
  for (const [label, value] of Object.entries({
    'Business Name': 'Sample Lending',
    'Primary Contact Person': 'Sample Contact',
    'Mobile Number': '9999999999',
    'Email Address': 'sample@example.com',
    GSTIN: '22ABCDE1234A1Z5',
    City: 'Gaya',
    State: 'Bihar',
    'Registered Address': 'Example Road',
    'Initial Wallet Deposit (₹)': '500',
  })) {
    fireEvent.change(screen.getByLabelText(label, { exact: false }), { target: { value } });
  }
  fireEvent.click(screen.getByLabelText('Pending Approval / On Hold'));
  fireEvent.click(create);
  await screen.findByText('Tenant Account is Created');
  expect(router.state.location.pathname).toBe('/tenants');
  expect(screen.getByText('Sample Lending')).toBeTruthy();
  expect(screen.getByText('14 tenants')).toBeTruthy();
  fireEvent.click(screen.getByLabelText('Dismiss notification'));
  expect(screen.queryByText('Tenant Account is Created')).toBeNull();
  fireEvent.click(screen.getByText('Add New Tenant'));
  fireEvent.click(await screen.findByText('Cancel'));
  await screen.findByText('Tenant Accounts');
  expect(screen.getByText('14 tenants')).toBeTruthy();
});

it('opens Tenant Profile when clicking a tenant and updates wallet and add-ons', async () => {
  startSession(mockAdmin.email, false);
  const router = openRoute('/tenants');
  fireEvent.click(await screen.findByRole('link', { name: /Shivam Loans/i }));
  await screen.findByRole('heading', { name: 'ShivamLoans Financial Services' });
  expect(router.state.location.pathname).toBe('/tenants/TEN-8042');
  expect(screen.getByText('2071893')).toBeTruthy();
  expect(screen.getByText('5 of 7 enabled')).toBeTruthy();

  // Toggle an add-on and save
  fireEvent.click(screen.getByRole('switch', { name: 'GST verification' }));
  expect(screen.getByText('6 of 7 enabled')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Save add-on settings' }));
  await screen.findByText('Add-on settings saved.');

  // Recharge wallet and verify it appears in Wallet Transactions tab
  fireEvent.change(screen.getByLabelText('Amount (₹)'), { target: { value: '500' } });
  fireEvent.change(screen.getByLabelText('Reason for wallet adjustment'), {
    target: { value: 'Initial top-up' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Recharge wallet' }));
  await screen.findByText('Wallet recharged by ₹500.00.');
  expect(screen.getByText('Balance ₹500.00')).toBeTruthy();

  fireEvent.click(screen.getByRole('tab', { name: 'Wallet Transactions' }));
  expect(screen.getByText('Initial top-up')).toBeTruthy();
});

it('shows a not-found state for an unknown tenant profile ID', async () => {
  startSession(mockAdmin.email, false);
  openRoute('/tenants/TEN-UNKNOWN');
  await screen.findByRole('heading', { name: 'Tenant not found' });
  expect(screen.getByRole('link', { name: /Back to Tenants/i }).getAttribute('href')).toBe(
    '/tenants',
  );
});

it('navigates to Subscriptions, switches date range and tabs, filters, and links to tenant profile', async () => {
  startSession(mockAdmin.email, false);
  const router = openRoute('/dashboard');
  fireEvent.click(await screen.findByRole('link', { name: 'Subscriptions' }));
  await screen.findByRole('heading', { name: 'Subscriptions' });
  expect(router.state.location.pathname).toBe('/subscriptions');

  // Switch to All dates to see all 13 mock subscriptions
  fireEvent.click(screen.getByRole('button', { name: 'All' }));
  expect(screen.getByText('Showing 1–10 of 13 subscriptions')).toBeTruthy();

  // Filter by Cashfree gateway
  fireEvent.change(screen.getByLabelText('All gateways'), { target: { value: 'Cashfree' } });
  fireEvent.click(screen.getByRole('button', { name: 'Apply filters' }));
  expect(screen.getByText('Showing 1–4 of 4 subscriptions')).toBeTruthy();

  // Reset and switch to Wallet transactions tab
  fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
  fireEvent.click(screen.getByRole('tab', { name: /Wallet transactions/i }));
  await screen.findByRole('heading', { name: 'Wallet Transactions' });
  await screen.findByRole('table', { name: 'Wallet transactions' });
  expect(screen.getByText('Showing 1–10 of 13 transactions')).toBeTruthy();
  expect(screen.getByText('Total credits')).toBeTruthy();
  expect(screen.getByText('Top funding gateway')).toBeTruthy();

  // Filter wallet transactions by Failed status
  fireEvent.change(screen.getByLabelText('Transaction status'), { target: { value: 'Failed' } });
  fireEvent.click(screen.getByRole('button', { name: 'Apply filters' }));
  expect(screen.getByText('Showing 1–3 of 3 transactions')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Reset' }));

  // Back to Subscriptions tab and navigate to Tenant Profile via business link
  fireEvent.click(screen.getByRole('tab', { name: /Subscriptions/i }));
  fireEvent.click(screen.getByRole('link', { name: /Shivam Loans/i }));
  await screen.findByRole('heading', { name: 'ShivamLoans Financial Services' });
  expect(router.state.location.pathname).toBe('/tenants/TEN-8042');
});

it('navigates to Plans & Pricing, filters tiers, and routes to Create and Edit Plan pages', async () => {
  startSession(mockAdmin.email, false);
  const router = openRoute('/dashboard');
  fireEvent.click(await screen.findByRole('link', { name: 'Plans & Pricing' }));
  await screen.findByRole('heading', { name: 'Plans & Pricing' });
  expect(router.state.location.pathname).toBe('/plans');
  expect(screen.getByText('Showing 1–7 of 7 pricing tiers')).toBeTruthy();

  // Filter by Yearly cycle
  fireEvent.click(screen.getByRole('button', { name: 'Yearly' }));
  expect(screen.getByText('Showing 1–3 of 3 pricing tiers')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
  expect(screen.getByText('Showing 1–7 of 7 pricing tiers')).toBeTruthy();

  // Navigate to Create New Plan, verify live preview & GST calc, save and see it in table
  fireEvent.click(screen.getByRole('button', { name: /Create New Plan/i }));
  await screen.findByRole('heading', { name: 'Create New Plan' });
  expect(router.state.location.pathname).toBe('/plans/new');
  expect(screen.getByText('₹2,948.82 / month')).toBeTruthy();

  fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));
  await screen.findByRole('heading', { name: 'Plans & Pricing' });
  expect(screen.getByText('Showing 1–8 of 8 pricing tiers')).toBeTruthy();
  expect(screen.getByText('Enterprise Plan')).toBeTruthy();

  // Open Edit Plan directly from Basic Plan summary card
  fireEvent.click(screen.getByRole('link', { name: 'Edit Basic Plan' }));
  await screen.findByRole('heading', { name: 'Edit Plan · Basic' });
  expect(router.state.location.pathname).toBe('/plans/PLN-002/edit');
  expect(screen.getByText('₹588.82 / month')).toBeTruthy();
  expect(screen.getByText('Live Preview')).toBeTruthy();
});

it('navigates to Renewals, filters tabs, sends reminders, and links to tenant profile', async () => {
  startSession(mockAdmin.email, false);
  const router = openRoute('/dashboard');
  fireEvent.click(await screen.findByRole('link', { name: 'Renewals' }));
  await screen.findByRole('heading', { name: 'Renewals & expiring plans' });
  expect(router.state.location.pathname).toBe('/renewals');
  expect(screen.getByText('₹27,112.86')).toBeTruthy();

  // Switch to Trials ending tab
  fireEvent.click(screen.getByRole('tab', { name: 'Trials ending (3)' }));
  expect(screen.getByText('3 of 8 records shown · 0 selected')).toBeTruthy();

  // Send a bulk reminder to un-notified trials
  fireEvent.click(screen.getByRole('button', { name: 'Send bulk reminder' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Send via WhatsApp' }));
  await screen.findByText(/Reminder sent via WhatsApp/i);

  // Switch back to All plans and click a business link
  fireEvent.click(screen.getByRole('tab', { name: /All plans/i }));
  fireEvent.click(screen.getByRole('link', { name: /Shivam Loans/i }));
  await screen.findByRole('heading', { name: 'ShivamLoans Financial Services' });
  expect(router.state.location.pathname).toBe('/tenants/TEN-8042');
});

it('navigates to Billing & Invoices, switches range, filters, generates invoice, and links to tenant profile', async () => {
  startSession(mockAdmin.email, false);
  const router = openRoute('/dashboard');
  fireEvent.click(await screen.findByRole('link', { name: 'Billing & Invoices' }));
  await screen.findByRole('heading', { name: 'Billing & Invoices' });
  expect(router.state.location.pathname).toBe('/billing');
  expect(screen.getByText('Total invoiced')).toBeTruthy();
  expect(screen.getByText('Showing 1–10 of 10 invoices')).toBeTruthy();

  // Switch to All dates to see all 12 mock invoices
  fireEvent.click(screen.getByRole('button', { name: 'All' }));
  expect(screen.getByText('Showing 1–10 of 12 invoices')).toBeTruthy();

  // Generate a new invoice
  fireEvent.click(screen.getByRole('button', { name: /Generate Invoice/i }));
  fireEvent.click(await screen.findByRole('button', { name: 'Create Invoice' }));
  await screen.findByText(/CRD-2026-27-63 created/i);
  expect(screen.getByText('Showing 1–10 of 13 invoices')).toBeTruthy();

  // Navigate to Tenant Profile via business link
  fireEvent.click(screen.getAllByRole('link', { name: /Shivam Loans/i })[0]!);
  await screen.findByRole('heading', { name: 'ShivamLoans Financial Services' });
  expect(router.state.location.pathname).toBe('/tenants/TEN-8042');
});

it('navigates to Activity Logs, switches tabs and sort order, opens details, and links to tenant profile', async () => {
  startSession(mockAdmin.email, false);
  const router = openRoute('/dashboard');
  fireEvent.click(await screen.findByRole('link', { name: 'Activity Logs' }));
  await screen.findByRole('heading', { name: 'Activity Logs' });
  expect(router.state.location.pathname).toBe('/activity-logs');
  expect(screen.getByText('Showing 1–10 of 10 activity logs')).toBeTruthy();

  // Switch to Wallet tab
  fireEvent.click(screen.getByRole('tab', { name: 'Wallet (5)' }));
  expect(screen.getByText('Showing 1–5 of 5 activity logs')).toBeTruthy();

  // Back to All activity, switch date range to All
  fireEvent.click(screen.getByRole('tab', { name: /All activity/i }));
  fireEvent.click(screen.getByRole('button', { name: 'All' }));
  expect(screen.getByText('Showing 1–10 of 12 activity logs')).toBeTruthy();

  // Open detail modal and navigate to Tenant Profile
  fireEvent.click(screen.getByRole('button', { name: 'View AUD-1012' }));
  await screen.findByText('Audit summary');
  fireEvent.click(screen.getByRole('link', { name: 'View Tenant Profile' }));
  await screen.findByRole('heading', { name: 'ShivamLoans Financial Services' });
  expect(router.state.location.pathname).toBe('/tenants/TEN-8042');
});

it('navigates to Demos, switches tabs, schedules a demo, and preserves back navigation from Tenant Profile', async () => {
  startSession(mockAdmin.email, false);
  const router = openRoute('/dashboard');
  fireEvent.click(await screen.findByRole('link', { name: 'Demos' }));
  await screen.findByRole('heading', { name: 'Demos & Product Walkthroughs' });
  expect(router.state.location.pathname).toBe('/demos');
  expect(screen.getByText('Showing 1–10 of 12 demos')).toBeTruthy();

  // Switch to Ready to Convert tab
  fireEvent.click(screen.getByRole('tab', { name: 'Ready to Convert (4)' }));
  expect(screen.getByText('Showing 1–4 of 4 demos')).toBeTruthy();

  // Schedule a new demo and verify total updates
  fireEvent.click(screen.getByRole('tab', { name: /All Demos/i }));
  fireEvent.click(screen.getByRole('button', { name: /Schedule Demo/i }));
  const submitButtons = await screen.findAllByRole('button', { name: 'Schedule Demo' });
  fireEvent.click(submitButtons[submitButtons.length - 1]!);
  await screen.findByText(/Demo scheduled for/i);
  expect(screen.getByText('Showing 1–10 of 13 demos')).toBeTruthy();

  // Open Tenant Profile from Demos and confirm back link returns to Demos
  fireEvent.click(screen.getAllByRole('link', { name: /Shivam Loans/i })[0]!);
  await screen.findByRole('heading', { name: 'ShivamLoans Financial Services' });
  expect(screen.getByRole('link', { name: 'Back to Demos' }).getAttribute('href')).toBe('/demos');
});
