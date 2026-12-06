"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function syncAndContinue() {
    const response = await fetch("/api/auth/sync", { method: "POST" });

    if (!response.ok) {
      throw new Error("Authentication succeeded, but your application account could not be loaded.");
    }

    const { user } = await response.json();
    router.push(user.role === "ADMIN" ? "/admin" : user.status === "APPROVED" ? "/" : "/onboarding");
    router.refresh();
  }

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      const supabase = createSupabaseBrowserClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });

      if (signInError) {
        throw new Error(signInError.message);
      }

      await syncAndContinue();
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : "Unable to log in.");
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleLogin() {
    setLoading(true);
    setError("");

    try {
      const supabase = createSupabaseBrowserClient();
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${window.location.origin}/auth/callback` },
      });

      if (oauthError) {
        throw new Error(oauthError.message);
      }
    } catch (oauthError) {
      setError(oauthError instanceof Error ? oauthError.message : "Unable to start Google sign-in.");
      setLoading(false);
    }
  }

  return (
    <main className="glass-panel mx-auto my-auto grid w-[min(26rem,calc(100%-2rem))] gap-4 p-6">
      <h1 className="text-2xl font-bold">Log in</h1>
      <form onSubmit={handleLogin}>
        <label className="form-group">
          Email
          <input className="modal-input" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
        </label>
        <label className="form-group">
          Password
          <input className="modal-input" type="password" value={password} onChange={(event) => setPassword(event.target.value)} required />
        </label>
        {error && <p className="mb-4 text-[var(--red)]" role="alert">{error}</p>}
        <button className="primary-button w-full" type="submit" disabled={loading}>
          {loading ? "Logging in..." : "Log in"}
        </button>
      </form>
      <button className="secondary-button w-full" type="button" onClick={handleGoogleLogin} disabled={loading}>
        Continue with Google
      </button>
    </main>
  );
}
