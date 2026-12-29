function showNoRowsToast() {
  if (typeof document === 'undefined') return;
  document.getElementById('csv-empty-toast')?.remove();
  const toast = document.createElement('div');
  toast.id = 'csv-empty-toast';
  toast.setAttribute('role', 'status');
  toast.textContent = 'No rows found to export.';
  Object.assign(toast.style, {
    position: 'fixed',
    top: '20px',
    right: '24px',
    zIndex: '1000',
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '12px 16px',
    background: '#fff4f2',
    color: '#912018',
    border: '1px solid #fecdca',
    borderLeft: '4px solid #d92d20',
    borderRadius: '8px',
    boxShadow: '0 8px 24px rgba(16, 24, 40, 0.14)',
    font: '500 13px/1.4 system-ui, -apple-system, sans-serif',
  });
  const close = document.createElement('button');
  close.type = 'button';
  close.setAttribute('aria-label', 'Dismiss message');
  close.textContent = '×';
  Object.assign(close.style, {
    border: '0',
    background: 'transparent',
    color: 'inherit',
    fontSize: '18px',
    lineHeight: '1',
    cursor: 'pointer',
    padding: '0 2px',
  });
  close.onclick = () => toast.remove();
  toast.appendChild(close);
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 3500);
}

export function downloadCsv(rows: (string | number)[][], filename: string): boolean {
  if (rows.length <= 1) {
    showNoRowsToast();
    return false;
  }
  const csv = rows
    .map((row) =>
      row
        .map(
          (value) =>
            '"' +
            String(value)
              .replace(/^([=+@\-\t\r])/, "'$1")
              .replaceAll('"', '""') +
            '"',
        )
        .join(','),
    )
    .join('\r\n');
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }));
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  return true;
}
