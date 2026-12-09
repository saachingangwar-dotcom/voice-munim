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