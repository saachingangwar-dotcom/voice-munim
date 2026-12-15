"use client";

import { useEffect, useState } from "react";
import { supabase } from "../supabase";

export default function LoginBar({ onLogin }: { onLogin: () => void }) {
  const [email, setEmail] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setEmail(data.user?.email ?? null);
      if (data.user) onLogin();
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setEmail(session?.user?.email ?? null);
      if (session?.user) onLogin();
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const login = () =>
    supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.origin },
    });

  const logout = async () => {
    await supabase.auth.signOut();
    setEmail(null);
  };

  return (
    <div className="w-full max-w-md text-center">
      {email ? (
        <p className="text-sm">
          ☁️ Backup chalu: {email}{" "}
          <button onClick={logout} className="underline text-gray-600">Logout</button>
        </p>
      ) : (
        <button onClick={login} className="bg-white border-2 border-black rounded-xl px-4 py-2 font-bold">
          🔐 Google se login karein (backup)
        </button>
      )}
    </div>
  );
}
