"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  loadTxns,
  deleteTxn,
  getPhone,
  setPhone,
  getShop,
  setShop,
} from "../store";
import type { Txn } from "../store";

type Customer = { key: string; name: string; balance: number; txns: Txn[] };

function buildCustomers(txns: Txn[]): Customer[] {
  const map = new Map<string, Customer>();
  for (const t of txns) {
    if (t.type === "CASH_SALE") continue;
    const key = t.name.trim().toLowerCase();
    if (!map.has(key))
      map.set(key, { key, name: t.name.trim(), balance: 0, txns: [] });
    const c = map.get(key)!;
    c.balance += t.type === "UDHAAR" ? t.amount : -t.amount;
    c.txns.push(t);
  }
  return Array.from(map.values()).sort((a, b) => b.balance - a.balance);
}

export default function Khata() {
  const [txns, setTxns] = useState<Txn[]>([]);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    setTxns(loadTxns());
  }, []);

  const customers = buildCustomers(txns).filter((c) =>
    c.name.toLowerCase().includes(search.toLowerCase())
  );
  const current = buildCustomers(txns).find((c) => c.key === selected);

  const handleDelete = (id: string) => {
    if (!confirm("Ye entry hata dein?")) return;
    setTxns(deleteTxn(id));
  };

  const sendReminder = (c: Customer) => {
    let phone = getPhone(c.key);
    if (!phone) {
      const input = prompt(`${c.name} ka mobile number (10 digit):`);
      if (!input) return;
      phone = input.replace(/\D/g, "").slice(-10);
      if (phone.length !== 10) {
        alert("10 digit ka number daalein.");
        return;
      }
      setPhone(c.key, phone);
    }

    let shop = getShop();
    if (!shop) {
      const input = prompt("Aapki dukaan ka naam:");
      if (!input) return;
      shop = input.trim();
      setShop(shop);
    }

    const msg = `Namaste ${c.name} ji, ${shop} se yaad dila rahe hain ki aapka ₹${c.balance} baaki hai. Kripya jab suvidha ho tab de dijiye. Dhanyavaad 🙏`;
    window.open(
      `https://wa.me/91${phone}?text=${encodeURIComponent(msg)}`,
      "_blank"
    );
  };

  return (
    <main className="min-h-screen flex flex-col items-center gap-4 p-6">
      <div className="w-full max-w-md flex items-center justify-between">
        <Link href="/" className="text-blue-600 text-lg">
          ← Wapas
        </Link>
        <h1 className="text-2xl font-bold">Customer Khata</h1>
      </div>

      {!current && (
        <>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Naam khojein..."
            className="w-full max-w-md border rounded p-3 text-lg"
          />
          <div className="w-full max-w-md space-y-2">
            {customers.length === 0 && (
              <p className="text-gray-500 text-center">
                Abhi koi customer nahi.
              </p>
            )}
            {customers.map((c) => (
              <button
                key={c.key}
                onClick={() => setSelected(c.key)}
                className="w-full flex justify-between bg-white border rounded p-4 text-lg"
              >
                <span>{c.name}</span>
                <span
                  className={
                    c.balance > 0
                      ? "text-red-600 font-bold"
                      : "text-green-600 font-bold"
                  }
                >
                  ₹{Math.abs(c.balance)}{" "}
                  {c.balance > 0 ? "baaki" : c.balance < 0 ? "advance" : ""}
                </span>
              </button>
            ))}
          </div>
        </>
      )}

      {current && (
        <div className="w-full max-w-md space-y-3">
          <button
            onClick={() => setSelected(null)}
            className="text-blue-600 text-lg"
          >
            ← Sab customers
          </button>

          <div className="bg-gray-100 rounded p-4">
            <p className="text-xl font-bold">{current.name}</p>
            <p className="text-lg">
              Pending: <b className="text-red-600">₹{current.balance}</b>
            </p>
          </div>

          {current.balance > 0 && (
            <button
              onClick={() => sendReminder(current)}
              className="w-full bg-green-600 text-white rounded p-3 text-lg"
            >
              💬 WhatsApp Reminder bhejein
            </button>
          )}

          {current.txns.map((t) => (
            <div
              key={t.id}
              className="flex justify-between items-center bg-white border rounded p-3"
            >
              <span>
                {new Date(t.date).toLocaleDateString("en-IN")} ·{" "}
                {t.type === "UDHAAR" ? "Udhaar" : "Jama"}
              </span>
              <span className="flex items-center gap-3">
                <span
                  className={
                    t.type === "UDHAAR" ? "text-red-600" : "text-green-600"
                  }
                >
                  {t.type === "UDHAAR" ? "+" : "-"}₹{t.amount}
                </span>
                <button
                  onClick={() => handleDelete(t.id)}
                  className="text-gray-400 text-xl"
                  aria-label="Hatao"
                >
                  🗑️
                </button>
              </span>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}