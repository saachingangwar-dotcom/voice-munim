
import { supabase } from "./supabase";

export type Txn = {
  id: string;
  name: string;
  amount: number;
  type: "UDHAAR" | "JAMA" | "CASH_SALE";
  date: string;
};

const KEY = "vm-txns";

// Get local transactions
export function loadTxns(): Txn[] {
  try {
    const raw = localStorage.getItem(KEY);

    if (!raw) return [];

    const parsed = JSON.parse(raw);

    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error("Load transactions error:", error);
    return [];
  }
}

// Save transactions locally
function writeTxns(list: Txn[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch (error) {
    console.error("Save transactions error:", error);
  }
}

// Push transaction to Supabase
export async function cloudPush(t: Txn): Promise<void> {
  try {
    const { data, error: authError } =
      await supabase.auth.getUser();

    if (authError) throw authError;
    if (!data.user) return;

    const { error } = await supabase
      .from("transactions")
      .upsert({
        id: t.id,
        user_id: data.user.id,
        name: t.name,
        amount: t.amount,
        type: t.type,
        date: t.date,
      });

    if (error) throw error;

  } catch (error) {
    console.error("Cloud push error:", error);
  }
}

// Delete transaction from Supabase
export async function cloudDelete(id: string): Promise<void> {
  try {
    const { data, error: authError } =
      await supabase.auth.getUser();

    if (authError) throw authError;
    if (!data.user) return;

    const { error } = await supabase
      .from("transactions")
      .delete()
      .eq("id", id)
      .eq("user_id", data.user.id);

    if (error) throw error;

  } catch (error) {
    console.error("Cloud delete error:", error);
  }
}

// Save a new transaction
export function saveTxn(
  t: Omit<Txn, "id" | "date">
): Txn[] {
  const newTxn: Txn = {
    ...t,
    id: crypto.randomUUID(),
    date: new Date().toISOString(),
  };

  const updated = [newTxn, ...loadTxns()];

  writeTxns(updated);

  void cloudPush(newTxn);

  return updated;
}

// Delete a transaction
export function deleteTxn(id: string): Txn[] {
  const updated = loadTxns().filter(
    (t) => t.id !== id
  );

  writeTxns(updated);

  void cloudDelete(id);

  return updated;
}

// Sync local and cloud transactions
export async function cloudSync(): Promise<Txn[]> {
  try {
    const { data, error: authError } =
      await supabase.auth.getUser();

    if (authError) throw authError;

    if (!data.user) {
      return loadTxns();
    }

    const userId = data.user.id;
    const local = loadTxns();

    const { data: remote, error } = await supabase
      .from("transactions")
      .select("*")
      .eq("user_id", userId);

    if (error) throw error;

    const remoteList: Txn[] = (remote || []).map(
      (r: any) => ({
        id: r.id,
        name: r.name,
        amount: Number(r.amount),
        type: r.type,
        date: r.date,
      })
    );

    const remoteIds = new Set(
      remoteList.map((t) => t.id)
    );

    const missing = local.filter(
      (t) => !remoteIds.has(t.id)
    );

    if (missing.length > 0) {
      const { error: uploadError } = await supabase
        .from("transactions")
        .upsert(
          missing.map((t) => ({
            id: t.id,
            user_id: userId,
            name: t.name,
            amount: t.amount,
            type: t.type,
            date: t.date,
          }))
        );

      if (uploadError) throw uploadError;
    }

    const map = new Map<string, Txn>();

    local.forEach((t) => map.set(t.id, t));

    remoteList.forEach((t) => map.set(t.id, t));

    const merged = Array.from(map.values()).sort(
      (a, b) =>
        new Date(b.date).getTime() -
        new Date(a.date).getTime()
    );

    writeTxns(merged);

    return merged;

  } catch (error) {
    console.error("Cloud sync error:", error);
    return loadTxns();
  }
}

// Phone number storage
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
  } catch (error) {
    console.error("Phone save error:", error);
  }
}

// Shop name storage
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
  } catch (error) {
    console.error("Shop save error:", error);
  }
}
