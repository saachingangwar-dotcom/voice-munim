"use client";

import { useState, useRef } from "react";
import { parseText } from "../parse";
import { saveTxn } from "../store";
import type { Txn } from "../store";
import { LANGUAGES, tr } from "../i18n";

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onloadend = () => resolve(String(r.result).split(",")[1] || "");
    r.onerror = reject;
    r.readAsDataURL(blob);
  });
}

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
  const [recording, setRecording] = useState(false);
  const [busy, setBusy] = useState(false);
  const [text, setText] = useState("");
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [type, setType] = useState("UDHAAR");
  const [msg, setMsg] = useState("");
  const [typed, setTyped] = useState("");
  const handleTyped = () => {
    const v = typed.trim();
    if (!v) return;
    const p = parseText(v);
    fillFromParsed(v, p);
    setTyped("");
  };
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);

  const fillFromParsed = (spoken: string, p: { name?: string; amount?: number | null; type?: string | null }) => {
    setText(spoken);
    const isCash = p.type === "CASH_SALE";
    setName(isCash ? "" : p.name || "");
    setAmount(p.amount ? String(p.amount) : "");
    setType(p.type || "UDHAAR");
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
    setMsg("");
  };

  const sendToAI = async (blob: Blob) => {
    setBusy(true);
    setMsg("");
    try {
      const audio = await blobToBase64(blob);
       const res = await fetch("/api/parse", {
        method: "POST",
        signal: AbortSignal.timeout(30000),
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ audio, mimeType: blob.type || "audio/webm", lang }),
      });
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error || "AI error");
      fillFromParsed(data.text || "", data);
       } catch (e: any) {
      setMsg("AI abhi busy hai. Browser wala mic chala raha hoon...");
      startBrowserMic();
    } finally {
      setBusy(false);
    }
  };
   const startRecording = async () => {
    try {
      streamRef.current?.getTracks().forEach((tk) => tk.stop());
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      const rec = new MediaRecorder(stream, { audioBitsPerSecond: 16000 });
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      rec.onstop = () => {
        streamRef.current?.getTracks().forEach((tk) => tk.stop());
        const blob = new Blob(chunksRef.current, { type: rec.mimeType || "audio/webm" });
        sendToAI(blob);
      };
      recorderRef.current = rec;
      rec.start();
      setRecording(true);
      setTimeout(() => {
        if (recorderRef.current?.state === "recording") stopRecording();
      }, 8000);
    } catch (e: any) {
      const n = e?.name || "";
      if (n === "NotAllowedError") {
        setMsg("Mic block hai. Address bar ke 🔒 par dabake Microphone ko Allow karein, phir page refresh karein.");
      } else if (n === "NotFoundError") {
        setMsg("Is device mein mic nahi mila.");
      } else if (n === "NotReadableError") {
        setMsg("Mic kisi aur tab/app mein chal raha hai. Use band karke dobara try karein.");
      } else {
        setMsg("Mic nahi chala: " + n);
      }
    }
  };

  const stopRecording = () => {
    if (recorderRef.current?.state === "recording") recorderRef.current.stop();
    setRecording(false);
  };

  const onMicClick = () => {
    if (busy) return;
    if (recording) stopRecording();
    else startRecording();
  };

  // Purana browser wala mic (backup)
  const startBrowserMic = () => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) {
      alert(t.noSupport);
      return;
    }
    const r = new SR();
    r.lang = lang;
    r.interimResults = false;
    r.onresult = (e: any) => {
      const spoken = e.results[0][0].transcript;
      const p = parseText(spoken);
      fillFromParsed(spoken, p);
    };
    r.start();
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
        onClick={onMicClick}
        className={`w-44 h-44 rounded-full text-white shadow-lg flex items-center justify-center ${
          recording ? "bg-red-600" : "bg-green-700"
        }`}
      >
        <span className="text-8xl">{busy ? "⏳" : recording ? "⏹" : "🎤"}</span>
      </button>

      <p className="text-xl font-bold text-black text-center">
        {busy ? "समझ रहा हूँ..." : recording ? t.listening + " (दबाकर रोकें)" : t.speak}
      </p>

      {msg && <p className="text-red-700 font-semibold text-center">{msg}</p>}

      <button onClick={startBrowserMic} className="text-sm text-gray-600 underline">
        Backup mic (Chrome)
      </button>
            <div className="w-full max-w-md flex gap-2">
        <input
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleTyped()}
          placeholder={t.typePlaceholder}
          className="flex-1 border-2 border-black rounded-xl p-3 text-lg"
        />
        <button
          onClick={handleTyped}
          className="bg-blue-700 text-white rounded-xl px-4 font-bold text-lg"
        >
          {t.understand}
        </button>
      </div>

      {text !== "" || name || amount ? (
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
              onClick={() => {
                setText("");
                setName("");
                setAmount("");
              }}
              className="flex-1 bg-gray-300 text-black rounded-xl p-3 text-lg font-bold"
            >
              ❌ {t.cancel}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
