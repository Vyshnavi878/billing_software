const BUSINESS_ID_PREFIX = 'BUS-';
const LEGACY_TENANT_REGEX = /^tenant-(\d+)$/i;
const BUSINESS_ID_REGEX = /^bus-(\d+)$/i;

/**
 * Normalizes a numeric business sequence into 4-digit zero-padded BUS-XXXX format.
 */
export const formatBusinessSequence = (seq: number): string => {
  const safeSeq = Math.max(1, Math.floor(seq));
  return `${BUSINESS_ID_PREFIX}${String(safeSeq).padStart(4, '0')}`;
};

/**
 * Converts legacy IDs (e.g. "tenant-1", "TENANT-1") or BUS IDs into canonical "BUS-0001".
 * Returns uppercased input if it does not match a known sequential pattern.
 */
export const formatBusinessId = (rawId: string | undefined | null): string => {
  if (!rawId) return '—';
  const trimmed = rawId.trim();
  const busMatch = BUSINESS_ID_REGEX.exec(trimmed);
  if (busMatch) {
    return formatBusinessSequence(Number(busMatch[1]));
  }
  const legacyMatch = LEGACY_TENANT_REGEX.exec(trimmed);
  if (legacyMatch) {
    return formatBusinessSequence(Number(legacyMatch[1]));
  }
  return trimmed.toUpperCase();
};

/**
 * Generates the next unique sequential Business ID (e.g. "BUS-0010")
 * by scanning all existing BUS-XXXX and legacy tenant-N identifiers.
 */
export const generateNextBusinessId = (existingIds: string[]): string => {
  const used = new Set<string>();
  let maxSeq = 0;

  for (const id of existingIds) {
    if (!id) continue;
    const trimmed = id.trim();
    used.add(trimmed.toUpperCase());

    const busMatch = BUSINESS_ID_REGEX.exec(trimmed);
    if (busMatch) {
      const n = Number(busMatch[1]);
      if (Number.isFinite(n) && n > maxSeq) maxSeq = n;
      used.add(formatBusinessSequence(n));
      continue;
    }

    const legacyMatch = LEGACY_TENANT_REGEX.exec(trimmed);
    if (legacyMatch) {
      const n = Number(legacyMatch[1]);
      if (Number.isFinite(n) && n > maxSeq) maxSeq = n;
      used.add(formatBusinessSequence(n));
    }
  }

  let candidateSeq = maxSeq + 1;
  let candidate = formatBusinessSequence(candidateSeq);
  while (used.has(candidate)) {
    candidateSeq += 1;
    candidate = formatBusinessSequence(candidateSeq);
  }
  return candidate;
};

/**
 * Case-insensitive search helper that matches canonical BUS-0001, raw IDs,
 * numeric suffixes, and legacy tenant-N aliases.
 */
export const matchesBusinessIdSearch = (id: string | undefined | null, query: string): boolean => {
  if (!id || !query) return false;
  const q = query.trim().toLowerCase();
  if (!q) return false;
  const formatted = formatBusinessId(id).toLowerCase();
  return id.toLowerCase().includes(q) || formatted.includes(q);
};
