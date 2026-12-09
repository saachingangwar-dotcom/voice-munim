"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import VoiceEntry from "./components/VoiceEntry";
import { loadTxns } from "./store";
import type { Txn } from "./store";

function isToday(iso: string) {
  return new Date(iso).toDateString() === new Date().toDateString();
}

function summarize(txns: Txn[]) {
  let gala = 0;
  let jamaToday = 0;
  let receivable = 0;
  for (const t of txns) {
    if (t.type === "CASH_SALE" && isToday(t.date)) gala += t.amount;
    if (t.type === "JAMA" && isToday(t.date)) jamaToday += t.amount;
    if (t.type === "UDHAAR") receivable += t.amount;
    if (t.type === "JAMA") receivable -= t.amount;
  }
  return { gala, jamaToday, receivable: Math.max(receivable, 0) };
}
export default function Home() {
  const [txns, setTxns] = useState<Txn[]>([]);

  useEffect(() => {
    setTxns(loadTxns());
  }, []);

  return (
    <main className="min-h-screen flex flex-col items-center gap-6 p-6">
      <h1 className="text-3xl font-bold">Voice Munim</h1>
            {(() => {
        const s = summarize(txns);
        return (
          <div className="w-full max-w-md grid grid-cols-3 gap-2 text-center">
            <div className="bg-green-100 rounded p-2">
              <p className="text-xs">Aaj ka Gala</p>
              <p className="font-bold text-lg">₹{s.gala}</p>
            </div>
            <div className="bg-red-100 rounded p-2">
              <p className="text-xs">Kul Udhaar Lena Hai</p>
              <p className="font-bold text-lg">₹{s.receivable}</p>
            </div>
            <div className="bg-blue-100 rounded p-2">
              <p className="text-xs">Aaj Jama Hua</p>
              <p className="font-bold text-lg">₹{s.jamaToday}</p>
            </div>
          </div>
        );
      })()}

      <VoiceEntry onSaved={setTxns} />

      <Link
        href="/khata"
        className="w-full max-w-md text-center bg-blue-600 text-white rounded p-3 text-lg"
      >
        📒 Customer Khata dekhein
      </Link>

      {txns.length > 0 && (
        <div className="w-full max-w-md space-y-2">
          <h2 className="font-bold text-xl">Recent</h2>
          {txns.slice(0, 5).map((t) => (
            <div
              key={t.id}
              className="flex justify-between bg-white border rounded p-3"
            >
              <span>{t.name}</span>
              <span
                className={
                  t.type === "UDHAAR" ? "text-red-600" : "text-green-600"
                }
              >
                {t.type === "UDHAAR" ? "-" : "+"}₹{t.amount}
              </span>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}