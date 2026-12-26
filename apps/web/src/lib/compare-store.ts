'use client';

export type CompareItem = { id: string; slug: string; nameFa: string };

const KEY = 'looma_compare';
const EVENT = 'looma-compare-changed';
export const MAX_COMPARE = 3;

export function loadCompare(): CompareItem[] {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? (JSON.parse(raw) as CompareItem[]) : [];
    return Array.isArray(parsed) ? parsed.slice(0, MAX_COMPARE) : [];
  } catch {
    return [];
  }
}

export function saveCompare(items: CompareItem[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(items.slice(0, MAX_COMPARE)));
  } catch {
    // storage unavailable — compare tray simply will not persist
  }
  window.dispatchEvent(new Event(EVENT));
}

export function toggleCompare(item: CompareItem): CompareItem[] {
  const current = loadCompare();
  const exists = current.some((i) => i.id === item.id);
  const next = exists
    ? current.filter((i) => i.id !== item.id)
    : [...current, item].slice(-MAX_COMPARE);
  saveCompare(next);
  return next;
}

export function clearCompare() {
  saveCompare([]);
}

export { EVENT as COMPARE_EVENT };
