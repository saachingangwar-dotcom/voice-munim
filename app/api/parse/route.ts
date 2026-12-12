import { NextRequest, NextResponse } from "next/server";

export const maxDuration = 30;

const MODEL = "gemini-4-hydrogen";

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

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 28000);

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
      {
        method: "POST",
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": key,
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt },
                {
                  inline_data: {
                    mime_type: (mimeType || "audio/webm").split(";")[0],
                    data: audio,
                  },
                },
              ],
            },
          ],
                  generationConfig: {
            responseMimeType: "application/json",
            thinkingConfig: { thinkingLevel: "low" },
          },
        }),
      }
    );
    clearTimeout(timer);

    const data = await res.json();
    if (!res.ok) {
      console.error("gemini error", JSON.stringify(data));
      return NextResponse.json(
        { error: data?.error?.message || "gemini error" },
        { status: 502 }
      );
    }

    const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
    return NextResponse.json(JSON.parse(raw));
  } catch (e: any) {
    console.error("parse error", e);
    const timedOut = e?.name === "AbortError";
    return NextResponse.json(
      {
        error: timedOut
          ? "Gemini ne jawab nahi diya (timeout)"
          : String(e?.message || e),
      },
      { status: 500 }
    );
  }
}
