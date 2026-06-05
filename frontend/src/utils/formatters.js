/**
 * formatters.js  –  Number and string formatting helpers used across the UI.
 */

/**
 * Format a number as Indian rupees with lakh/crore suffix.
 * Examples:  8500000 → "₹85.0 L"   15000000 → "₹1.5 Cr"
 *
 * @param {number} value  raw price in INR
 * @returns {string}
 */
export function formatINR(value) {
  if (!value && value !== 0) return '—';
  if (value >= 10_000_000) return `₹${(value / 10_000_000).toFixed(2)} Cr`;
  if (value >= 100_000)    return `₹${(value / 100_000).toFixed(1)} L`;
  return `₹${value.toLocaleString('en-IN')}`;
}

/**
 * Format a raw INR value to a full locale string with ₹ prefix.
 * Example:  8500000 → "₹85,00,000"
 *
 * @param {number} value
 * @returns {string}
 */
export function formatINRFull(value) {
  if (!value && value !== 0) return '—';
  return `₹${Math.round(value).toLocaleString('en-IN')}`;
}

/**
 * Format a decimal as a percentage.
 * Example:  0.7259 → "72.6%"
 *
 * @param {number} value  0–1
 * @returns {string}
 */
export function formatPercent(value) {
  if (value === null || value === undefined) return '—';
  return `${(value * 100).toFixed(1)}%`;
}
