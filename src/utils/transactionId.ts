const TXN_ID_PREFIX = 'TXN-';
const LEGACY_SUB_PAY_REGEX = /^sub-pay-(\d+)$/i;
const TXN_ID_REGEX = /^txn-(\d+)$/i;

export const formatTransactionSequence = (seq: number): string => {
  const safeSeq = Math.max(1, Math.floor(seq));
  return `${TXN_ID_PREFIX}${String(safeSeq).padStart(4, '0')}`;
};

/**
 * Converts legacy subscription payment IDs (e.g. "sub-pay-1", "SUB-PAY-1")
 * or canonical IDs into 4-digit zero-padded "TXN-0001".
 */
export const formatTransactionId = (rawId: string | undefined | null): string => {
  if (!rawId) return '—';
  const trimmed = rawId.trim();
  const txnMatch = TXN_ID_REGEX.exec(trimmed);
  if (txnMatch) {
    return formatTransactionSequence(Number(txnMatch[1]));
  }
  const legacyMatch = LEGACY_SUB_PAY_REGEX.exec(trimmed);
  if (legacyMatch) {
    return formatTransactionSequence(Number(legacyMatch[1]));
  }
  return trimmed.toUpperCase();
};

/**
 * Generates the next unique sequential Transaction ID (e.g. "TXN-0008").
 */
export const generateNextTransactionId = (existingIds: string[]): string => {
  const used = new Set<string>();
  let maxSeq = 0;

  for (const id of existingIds) {
    if (!id) continue;
    const trimmed = id.trim();
    used.add(trimmed.toUpperCase());

    const txnMatch = TXN_ID_REGEX.exec(trimmed);
    if (txnMatch) {
      const n = Number(txnMatch[1]);
      if (Number.isFinite(n) && n > maxSeq) maxSeq = n;
      used.add(formatTransactionSequence(n));
      continue;
    }

    const legacyMatch = LEGACY_SUB_PAY_REGEX.exec(trimmed);
    if (legacyMatch) {
      const n = Number(legacyMatch[1]);
      if (Number.isFinite(n) && n > maxSeq) maxSeq = n;
      used.add(formatTransactionSequence(n));
    }
  }

  let candidateSeq = maxSeq + 1;
  let candidate = formatTransactionSequence(candidateSeq);
  while (used.has(candidate)) {
    candidateSeq += 1;
    candidate = formatTransactionSequence(candidateSeq);
  }
  return candidate;
};

/**
 * Case-insensitive search helper matching TXN-0001, raw ID, numeric suffix, or legacy alias.
 */
export const matchesTransactionIdSearch = (id: string | undefined | null, query: string): boolean => {
  if (!id || !query) return false;
  const q = query.trim().toLowerCase();
  if (!q) return false;
  return id.toLowerCase().includes(q) || formatTransactionId(id).toLowerCase().includes(q);
};
