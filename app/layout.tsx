 import type { Metadata, Viewport } from "next";
import "./globals.css";
import RegisterSW from "./components/RegisterSW";

export const metadata: Metadata = {
  metadataBase: new URL("https://voice-munim.vercel.app"),
  title: "Voice Munim - बोलकर उधार खाता लिखें | Free Udhaar Khata App",
  description:
    "दुकानदारों के लिए फ्री उधार खाता ऐप। बोलकर उधार लिखें, WhatsApp पर पेमेंट रिमाइंडर भेजें। Hindi aur Hinglish voice se digital khata.",
  keywords: [
    "udhaar khata app",
    "उधार खाता ऐप",
    "voice udhaar app",
    "digital khata",
    "kirana khata app",
    "hindi khata book",
    "बोलकर हिसाब लिखें",
    "dukan ka hisab app",
  ],
  alternates: { canonical: "/" },
  openGraph: {
    title: "Voice Munim - बोलकर उधार लिखें",
    description:
      "Hindi/Hinglish voice se udhaar likhein, WhatsApp par reminder bhejein. Free.",
    url: "https://voice-munim.vercel.app",
    siteName: "Voice Munim",
    locale: "hi_IN",
    type: "website",
  },
  robots: { index: true, follow: true },
    verification: {
    google: "BVh-smy1TnUg0o9I3bUrcI6Ue6VDaGVMcO9dDH_WZe8",
  },
};

export const viewport: Viewport = {
  themeColor: "#16a34a",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="hi">
      <body>
        {children}
        <RegisterSW />
      </body>
    </html>
  );
}
