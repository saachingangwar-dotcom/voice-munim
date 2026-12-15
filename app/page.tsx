"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import VoiceEntry from "./components/VoiceEntry";
import LoginBar from "./components/LoginBar";
import { loadTxns, cloudSync } from "./store";
import type { Txn } from "./store";
import { tr } from "./i18n";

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
  const [lang, setLang] = useState("hi-IN");

  useEffect(() => {
    setTxns(loadTxns());
    try {
      const saved = localStorage.getItem("vm-lang");
      if (saved) setLang(saved);
    } catch {}
  }, []);

  const changeLang = (code: string) => {
    setLang(code);
    try {
      localStorage.setItem("vm-lang", code);
    } catch {}
  };

  const t = tr(lang);
  const s = summarize(txns);

  return (
    <main className="min-h-screen flex flex-col items-center gap-5 p-4 bg-white text-black">
      <h1 className="text-3xl font-extrabold">{t.title}</h1>

      <LoginBar onLogin={async () => setTxns(await cloudSync())} />

      <div className="w-full max-w-md grid grid-cols-3 gap-2 text-center">
        <div className="bg-green-700 text-white rounded-xl p-3">
          <p className="text-sm font-semibold">{t.gala}</p>
          <p className="font-bold text-2xl">₹{s.gala}</p>
        </div>
        <div className="bg-red-700 text-white rounded-xl p-3">
          <p className="text-sm font-semibold">{t.udhaar}</p>
          <p className="font-bold text-2xl">₹{s.receivable}</p>
        </div>
        <div className="bg-blue-700 text-white rounded-xl p-3">
          <p className="text-sm font-semibold">{t.jama}</p>
          <p className="font-bold text-2xl">₹{s.jamaToday}</p>
        </div>
      </div>

      <VoiceEntry lang={lang} onLangChange={changeLang} onSaved={setTxns} />

      <Link
        href="/khata"
        className="w-full max-w-md text-center bg-blue-700 text-white rounded-xl p-4 text-xl font-bold"
      >
        📒 {t.khata}
      </Link>

      {txns.length > 0 && (
        <div className="w-full max-w-md space-y-2">
          <h2 className="font-bold text-xl">{t.recent}</h2>
          {txns.slice(0, 5).map((x) => (
            <div
              key={x.id}
              className="flex justify-between bg-white border-2 border-gray-300 rounded-xl p-3 text-lg"
            >
              <span>{x.name}</span>
              <span
                className={
                  x.type === "UDHAAR"
                    ? "text-red-700 font-bold"
                    : "text-green-700 font-bold"
                }
              >
                {x.type === "UDHAAR" ? "-" : "+"}₹{x.amount}
              </span>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
