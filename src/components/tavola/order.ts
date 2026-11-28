"use client";

import { useSyncExternalStore } from "react";
import { DISHES, MENU } from "../../config";

/**
 * The order, shared by the table at the top and the menu below it.
 * A line is a dish ("d0" is the first entry of DISHES) or a side
 * or drink ("s0" is the first item of MENU.more, counting through
 * its groups), and how many of it. Lines stay in the
 * order they were first added.
 */
export type Line = { key: string; qty: number };

/** every side and drink in one list, in the order they are written */
export const MORE = MENU.more.flatMap((g) => g.items);

let lines: Line[] = [];
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const none: Line[] = [];

export const MAX_EACH = 9;

export function addToOrder(key: string, qty = 1) {
  const at = lines.findIndex((l) => l.key === key);
  lines = at < 0
    ? [...lines, { key, qty: Math.min(MAX_EACH, qty) }]
    : lines.map((l, i) => (i === at ? { ...l, qty: Math.min(MAX_EACH, l.qty + qty) } : l));
  emit();
}

export function takeFromOrder(key: string) {
  lines = lines.flatMap((l) => (l.key !== key ? [l] : l.qty > 1 ? [{ ...l, qty: l.qty - 1 }] : []));
  emit();
}

export function clearOrder() { lines = []; emit(); }

export function useOrder() {
  return useSyncExternalStore(
    (l) => { listeners.add(l); return () => { listeners.delete(l); }; },
    () => lines,
    () => none,
  );
}

/** what a line is: its name, its price and its picture */
export function lineInfo(key: string) {
  const i = Number(key.slice(1));
  if (key[0] === "d") {
    const d = DISHES[i];
    return { name: d.name.join(" "), price: d.price, file: d.file as string };
  }
  const s = MORE[i];
  return { name: s.name, price: s.price, file: s.file as string };
}

export const orderCount = (ls: Line[]) => ls.reduce((n, l) => n + l.qty, 0);
export const orderTotal = (ls: Line[]) => ls.reduce((n, l) => n + l.qty * lineInfo(l.key).price, 0);
