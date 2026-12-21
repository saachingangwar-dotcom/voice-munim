import { NextRequest, NextResponse } from "next/server";

export const maxDuration = 60;

const MODELS = [
  "gemini-4-hydrogen",
  "gemini-flash-latest",
  "gemini-flash-lite-latest",
];

export async function POST(req: NextRequest) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    return NextResponse.json({ error: "no key" }, { status: 500 });
  }

  try {
    const { audio, mimeType, lang } = await req.json();
    if (!audio) {
      return NextResponse.json({ error: "no audio" }, { status: 400 });
    }

    const prompt = `You are an assistant for an Indian shopkeeper's credit ledger (udhaar khata).
Listen to the audio (language hint: ${lang}). It may be Hindi, Hinglish, or another Indian language.
Reply with ONLY this JSON, no extra text:
{"text": "<transcription>", "name": "<customer name, empty if none>", "amount": <number or null>, "type": "UDHAAR" | "JAMA" | "CASH_SALE" | null}
Rules:
- UDHAAR = shopkeeper gave goods/money on credit (udhaar, baaki, likh do).
- JAMA = customer paid back (jama, diye, wapas, paid).
- CASH_SALE = cash sale with no customer.
- Convert spoken numbers to digits ("paanch sau" = 500, "ek hazaar" = 1000).`;

    const parts = [
      { text: prompt },
      {
        inline_data: {
          mime_type: (mimeType || "audio/webm").split(";")[0],
          data: audio,
        },
      },
    ];

    let lastError = "AI abhi busy hai, thodi der baad try karein";

    for (let i = 0; i < MODELS.length; i++) {
      const model = MODELS[i];
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 15000);

      const generationConfig: Record<string, unknown> = {
        responseMimeType: "application/json",
      };
      if (i === 0) {
        generationConfig.thinkingConfig = { thinkingLevel: "low" };
      }

      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
          {
            method: "POST",
            signal: controller.signal,
            headers: {
              "Content-Type": "application/json",
              "x-goog-api-key": key,
            },
            body: JSON.stringify({
              contents: [{ parts }],
              generationConfig,
            }),
          }
        );
        clearTimeout(timer);

        const data = await res.json();
        if (res.ok) {
          const raw =
            data?.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
          return NextResponse.json(JSON.parse(raw));
        }

        lastError = data?.error?.message || lastError;
        console.error("gemini error", model, JSON.stringify(data));
      } catch (err) {
        clearTimeout(timer);
        console.error("gemini fail", model, err);
      }
    }

    return NextResponse.json({ error: lastError }, { status: 502 });
  } catch (e: any) {
    console.error("parse error", e);
    return NextResponse.json(
      { error: String(e?.message || e) },
      { status: 500 }
    );
  }
}
