export type Txn = {
  id: string;
  name: string;
  amount: number;
  type: "UDHAAR" | "JAMA" | "CASH_SALE";
  date: string;
};

const KEY = "vm-txns";

export function loadTxns(): Txn[] {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function writeTxns(list: Txn[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {}
}

export function saveTxn(t: Omit<Txn, "id" | "date">): Txn[] {
  const newTxn: Txn = {
    ...t,
    id: String(Date.now()),
    date: new Date().toISOString(),
  };
  const updated = [newTxn, ...loadTxns()];
  writeTxns(updated);
  return updated;
}

export function deleteTxn(id: string): Txn[] {
  const updated = loadTxns().filter((t) => t.id !== id);
  writeTxns(updated);
  return updated;
}

// Customer ka phone number (naam ke hisaab se yaad rakho)
export function getPhone(key: string): string {
  try {
    return localStorage.getItem("vm-phone-" + key) || "";
  } catch {
    return "";
  }
}

export function setPhone(key: string, phone: string) {
  try {
    localStorage.setItem("vm-phone-" + key, phone);
  } catch {}
}

// Dukaan ka naam
export function getShop(): string {
  try {
    return localStorage.getItem("vm-shop") || "";
  } catch {
    return "";
  }
}

export function setShop(name: string) {
  try {
    localStorage.setItem("vm-shop", name);
  } catch {}
}
import { supabase } from "./supabase";

export async function cloudPush(t: Txn) {
  try {
    const { data } = await supabase.auth.getUser();
    if (!data.user) return;
    await supabase.from("transactions").upsert({
      id: t.id,
      name: t.name,
      amount: t.amount,
      type: t.type,
      date: t.date,
    });
  } catch {}
}

export async function cloudDelete(id: string) {
  try {
    const { data } = await supabase.auth.getUser();
    if (!data.user) return;
    await supabase.from("transactions").delete().eq("id", id);
  } catch {}
}

// Login ke baad: cloud aur phone ka data mila do
export async function cloudSync(): Promise<Txn[]> {
  try {
    const { data } = await supabase.auth.getUser();
    if (!data.user) return loadTxns();
    const local = loadTxns();
    const { data: remote } = await supabase.from("transactions").select("*");
    const remoteIds = new Set((remote || []).map((r: any) => r.id));
    const missing = local.filter((t) => !remoteIds.has(t.id));
    if (missing.length) {
      await supabase.from("transactions").upsert(
        missing.map((t) => ({ id: t.id, name: t.name, amount: t.amount, type: t.type, date: t.date }))
      );
    }
    const map = new Map<string, Txn>();
    for (const t of local) map.set(t.id, t);
    for (const r of remote || []) {
      map.set(r.id, { id: r.id, name: r.name, amount: Number(r.amount), type: r.type, date: r.date });
    }
    const merged = Array.from(map.values()).sort(
      (a, b) => +new Date(b.date) - +new Date(a.date)
    );
    localStorage.setItem("vm-txns", JSON.stringify(merged));
    return merged;
  } catch {
    return loadTxns();
  }
}

