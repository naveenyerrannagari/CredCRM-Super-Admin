const storageKey = 'credcrm.tenant.logos';

function readMap(): Record<string, string> {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, string>) : {};
  } catch {
    return {};
  }
}

export function getTenantLogo(tenantId: string): string | undefined {
  return readMap()[tenantId];
}

export function saveTenantLogo(tenantId: string, file: File): Promise<void> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        try {
          const map = readMap();
          map[tenantId] = reader.result;
          localStorage.setItem(storageKey, JSON.stringify(map));
        } catch {
          // Ignore storage quota errors so tenant creation still succeeds.
        }
      }
      resolve();
    };
    reader.onerror = () => resolve();
    reader.readAsDataURL(file);
  });
}
