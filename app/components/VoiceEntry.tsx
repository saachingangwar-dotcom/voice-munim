"use client";

import { useState, useRef, useEffect } from "react";
import { parseText } from "../parse";
import { saveTxn } from "../store";
import type { Txn } from "../store";

const LANGUAGES = [
  { code: "hi-IN", label: "हिन्दी (Hindi)" },
  { code: "en-IN", label: "English / Hinglish" },
  { code: "mr-IN", label: "मराठी (Marathi)" },
  { code: "gu-IN", label: "ગુજરાતી (Gujarati)" },
  { code: "bn-IN", label: "বাংলা (Bengali)" },
  { code: "pa-IN", label: "ਪੰਜਾਬੀ (Punjabi)" },
  { code: "ta-IN", label: "தமிழ் (Tamil)" },
  { code: "te-IN", label: "తెలుగు (Telugu)" },
  { code: "kn-IN", label: "ಕನ್ನಡ (Kannada)" },
];

export default function VoiceEntry({
  onSaved,
}: {
  onSaved: (all: Txn[]) => void;
}) {
  const [listening, setListening] = useState(false);
  const [text, setText] = useState("");
  const [lang, setLang] = useState("hi-IN");
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [type, setType] = useState("UDHAAR");
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("vm-lang");
      if (saved) setLang(saved);
    } catch {}
  }, []);

  const changeLang = (value: string) => {
    setLang(value);
    try {
      localStorage.setItem("vm-lang", value);
    } catch {}
  };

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
      alert(
        isCash ? "Amount sahi bharein." : "Naam aur amount sahi bharein."
      );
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
      alert("Is browser mein voice support nahi hai. Chrome use karein.");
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
    <div className="flex flex-col items-center gap-6 w-full">
      <select
        value={lang}
        onChange={(e) => changeLang(e.target.value)}
        className="border rounded-lg p-3 text-lg"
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
          listening ? "bg-red-500" : "bg-green-600"
        }`}
      >
        🎤
      </button>

            <p className="text-xl font-bold text-black">
        {listening ? "सुन रहा हूँ..." : "बोलकर लिखें (Tap & Speak)"}
      </p>

      {text && (
        <div className="bg-gray-100 p-4 rounded-lg w-full max-w-md space-y-3">
                   <p className="text-gray-900 text-base font-semibold">Aapne bola: {text}</p>

          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Naam"
            className="w-full border rounded p-2 text-lg"
          />
          <input
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Amount"
            inputMode="numeric"
            className="w-full border rounded p-2 text-lg"
          />
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="w-full border rounded p-2 text-lg"
          >
            <option value="UDHAAR">Udhaar (diya)</option>
            <option value="JAMA">Jama (mila)</option>
            <option value="CASH_SALE">Cash Sale</option>
          </select>

          <div className="flex gap-3">
            <button
              onClick={handleSave}
              className="flex-1 bg-green-600 text-white rounded p-3 text-lg"
            >
              ✅ सेव करें
            </button>
            <button
              onClick={() => setText("")}
              className="flex-1 bg-gray-300 rounded p-3 text-lg"
            >
              ❌ रद्द करें
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
