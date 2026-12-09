export type Parsed = {
  name: string;
  amount: number | null;
  type: "UDHAAR" | "JAMA" | "CASH_SALE" | null;
};

// Hindi digits ko English digits mein badlo (५०० -> 500)
function normalizeDigits(s: string) {
  return s.replace(/[०-९]/g, (d) => String("०१२३४५६७८९".indexOf(d)));
}

const UDHAAR_WORDS = ["udhaar", "udhar", "उधार", "उधर", "credit", "baki", "बाकी"];
const JAMA_WORDS = ["jama", "जमा", "diye", "diya", "दिए", "दिया", "received", "wapas", "वापस", "paid"];
const CASH_WORDS = ["cash", "नकद", "galla", "गल्ला", "bikri", "बिक्री", "sale"];

// Naam ke baad aane wale words (inse pehle ka hissa naam hai)
const NAME_STOP = ["ke", "ka", "ki", "ne", "को", "के", "का", "की", "ने"];

export function parseText(raw: string): Parsed {
  const text = normalizeDigits(raw.trim());
  const lower = text.toLowerCase();

  // Amount: pehla number
  const numMatch = lower.match(/\d+(\.\d+)?/);
  const amount = numMatch ? Number(numMatch[0]) : null;

  // Type
  let type: Parsed["type"] = null;
  if (UDHAAR_WORDS.some((w) => lower.includes(w))) type = "UDHAAR";
  else if (CASH_WORDS.some((w) => lower.includes(w))) type = "CASH_SALE";
  else if (JAMA_WORDS.some((w) => lower.includes(w))) type = "JAMA";

  // Name: shuru ke words jab tak "ke/ka/ki/ne" ya number na aaye
  const words = text.split(/\s+/);
  const nameParts: string[] = [];
  for (const w of words) {
    if (NAME_STOP.includes(w.toLowerCase()) || /\d/.test(w)) break;
    nameParts.push(w);
  }
  const name = nameParts.join(" ");

  return { name, amount, type };
}