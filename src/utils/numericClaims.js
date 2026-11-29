// Conservative lexical checks, not semantic fact verification. Keep original
// formatting (apart from case/spacing) so conversions are never inferred.
const units = 'milliseconds?|seconds?|minutes?|hours?|days?|weeks?|months?|years?|ms|secs?|mins?|hrs?|percent|percentage|million|billion|thousand|users?|customers?|requests?|projects?|teams?|people|employees?|engineers?|USD|EUR|GBP|INR';
const pattern = new RegExp(`(?:[$€£₹]\\s*)?[+−-]?\\d+(?:[.,]\\d+)*(?:[%+]|[kKmMbB](?![a-zA-Z]))?(?:\\s*(?:${units})\\b)?`, 'gi');
export function numericClaims(text) {
  if (typeof text !== 'string') return [];
  // A numbered list marker is layout, not an achievement claim.
  return (text.replace(/^\s*\d+[.)]\s+/gm, '').match(pattern) || [])
    .map(value => value.toLowerCase().replace(/\s+/g, ''));
}
export function supportedNumericClaims(proposed, evidence) {
  const available = new Set(numericClaims(evidence));
  return numericClaims(proposed).every(claim => available.has(claim));
}
export function sameNumericClaims(before, proposed) {
  return JSON.stringify(numericClaims(before).sort()) === JSON.stringify(numericClaims(proposed).sort());
}
export const NUMERIC_CLAIM_ERROR = 'Numerical claims must match the source, including units, currency and qualifiers. Correct the wording or reject the suggestion.';
