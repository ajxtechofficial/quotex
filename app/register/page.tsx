"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

export default function RegisterPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleRegister(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");

    try {
      const supabase = createSupabaseBrowserClient();
      const { data, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
      });

      if (signUpError) {
        throw new Error(signUpError.message);
      }

      if (!data.session) {
        setMessage("Registration successful. Check your email to verify your account, then log in.");
        return;
      }

      const syncResponse = await fetch("/api/auth/sync", { method: "POST" });
      if (!syncResponse.ok) {
        throw new Error("Registration succeeded, but your application account could not be loaded.");
      }

      const meResponse = await fetch("/api/auth/me");
      const { user } = await meResponse.json();
      router.push(user?.role === "ADMIN" ? "/admin" : user?.status === "APPROVED" ? "/" : "/onboarding");
      router.refresh();
    } catch (registrationError) {
      setError(
        registrationError instanceof Error ? registrationError.message : "Unable to create your account."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main>
      <h1>Create account</h1>
      <form onSubmit={handleRegister}>
        <label>
          Email
          <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
        </label>
        <label>
          Password
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            minLength={8}
            required
          />
        </label>
        {error && <p role="alert">{error}</p>}
        {message && <p role="status">{message}</p>}
        <button type="submit" disabled={loading}>
          {loading ? "Creating account..." : "Create account"}
        </button>
      </form>
    </main>
  );
}
