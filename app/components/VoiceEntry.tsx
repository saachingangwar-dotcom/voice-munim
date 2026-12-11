 "use client";

import { useState, useRef } from "react";
import { parseText } from "../parse";
import { saveTxn } from "../store";
import type { Txn } from "../store";
import { LANGUAGES, tr } from "../i18n";

export default function VoiceEntry({
  lang,
  onLangChange,
  onSaved,
}: {
  lang: string;
  onLangChange: (code: string) => void;
  onSaved: (all: Txn[]) => void;
}) {
  const t = tr(lang);
  const [listening, setListening] = useState(false);
  const [text, setText] = useState("");
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [type, setType] = useState("UDHAAR");
  const recognitionRef = useRef<any>(null);

  const handleResult = (spoken: string) => {
    setText(spoken);
    const p = parseText(spoken);
    setName(p.type === "CASH_SALE" ? "" : p.name);
    setAmount(p.amount ? String(p.amount) : "");
    setType(p.type ?? "UDHAAR");
  };

  const handleSave = () => {
    const isCash = type === "CASH_SALE";
    if (!Number(amount) || (!isCash && !name.trim())) {
      alert(isCash ? t.alertCash : t.alertFill);
      return;
    }
    const updated = saveTxn({
      name: isCash ? name.trim() || "Cash Sale" : name.trim(),
      amount: Number(amount),
      type: type as Txn["type"],
    });
    onSaved(updated);
    setText("");
    setName("");
    setAmount("");
  };

  const startListening = () => {
    const SpeechRecognition =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert(t.noSupport);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = lang;
    recognition.interimResults = false;

    recognition.onstart = () => setListening(true);
    recognition.onend = () => setListening(false);
    recognition.onerror = () => setListening(false);
    recognition.onresult = (event: any) => {
      handleResult(event.results[0][0].transcript);
    };

    recognitionRef.current = recognition;
    recognition.start();
  };

  return (
    <div className="flex flex-col items-center gap-5 w-full">
      <select
        value={lang}
        onChange={(e) => onLangChange(e.target.value)}
        className="border-2 border-black rounded-xl p-3 text-lg font-semibold"
      >
        {LANGUAGES.map((l) => (
          <option key={l.code} value={l.code}>
            {l.label}
          </option>
        ))}
      </select>

      <button
        onClick={startListening}
        className={`w-44 h-44 rounded-full text-7xl text-white shadow-lg ${
          listening ? "bg-red-600" : "bg-green-700"
        }`}
      >
        🎤
      </button>

      <p className="text-xl font-bold text-black">
        {listening ? t.listening : t.speak}
      </p>

      {text && (
        <div className="bg-gray-100 p-4 rounded-xl w-full max-w-md space-y-3">
          <p className="text-gray-900 text-base font-semibold">
            {t.said}: {text}
          </p>

          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t.name}
            className="w-full border-2 border-gray-400 rounded p-2 text-lg"
          />
          <input
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder={t.amount}
            inputMode="numeric"
            className="w-full border-2 border-gray-400 rounded p-2 text-lg"
          />
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="w-full border-2 border-gray-400 rounded p-2 text-lg"
          >
            <option value="UDHAAR">{t.optUdhaar}</option>
            <option value="JAMA">{t.optJama}</option>
            <option value="CASH_SALE">{t.optCash}</option>
          </select>

          <div className="flex gap-3">
            <button
              onClick={handleSave}
              className="flex-1 bg-green-700 text-white rounded-xl p-3 text-lg font-bold"
            >
              ✅ {t.save}
            </button>
            <button
              onClick={() => setText("")}
              className="flex-1 bg-gray-300 text-black rounded-xl p-3 text-lg font-bold"
            >
              ❌ {t.cancel}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
