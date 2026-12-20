"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth/client";

type AuthFormProps = { mode: "sign-in" | "sign-up" };

export default function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [signupToken, setSignupToken] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const isSignUp = mode === "sign-up";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const normalizedEmail = email.trim().toLowerCase();
    setLoading(true);
    try {
      if (isSignUp) {
        const response = await fetch("/api/auth/sign-up/email", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: normalizedEmail,
            password,
            name: name.trim() || "Nicolas",
            signupToken,
          }),
        });
        const payload = await response.json();
        if (!response.ok) {
          throw new Error(payload.message || payload.error?.message || "Création du compte impossible.");
        }
      } else {
        const result = await authClient.signIn.email({ email: normalizedEmail, password });
        if (result.error) {
          setError(result.error.message || "Authentification impossible.");
          return;
        }
      }

      router.replace("/");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Une erreur est survenue.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#080b10] px-5 py-12 text-slate-200">
      <section className="w-full max-w-md rounded-3xl border border-white/[0.08] bg-[#10151d] p-8 shadow-2xl shadow-black/30">
        <div className="mb-8 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-400 text-slate-950 text-lg font-bold">N</div>
          <div><p className="text-lg font-bold text-white">northstar<span className="text-emerald-400">.</span></p><p className="text-[10px] tracking-[0.18em] text-slate-500">ESPACE PERSONNEL</p></div>
        </div>
        <h1 className="text-2xl font-semibold text-white">{isSignUp ? "Créer ton accès" : "Bon retour"}</h1>
        <p className="mt-2 text-sm leading-6 text-slate-400">{isSignUp ? "Crée le compte propriétaire pour accéder à ton tableau de bord." : "Connecte-toi pour accéder à tes comptes et données financières."}</p>
        <form className="mt-7 space-y-4" onSubmit={handleSubmit}>
          {isSignUp && <label className="block text-sm text-slate-300">Nom<input value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" className="mt-2 w-full rounded-xl border border-white/10 bg-[#080b10] px-4 py-3 text-white outline-none focus:border-emerald-400" placeholder="Nicolas" /></label>}
          <label className="block text-sm text-slate-300">Adresse e-mail<input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" className="mt-2 w-full rounded-xl border border-white/10 bg-[#080b10] px-4 py-3 text-white outline-none focus:border-emerald-400" placeholder="nom@exemple.fr" /></label>
          {isSignUp && <label className="block text-sm text-slate-300">Code d’activation privé<input required value={signupToken} onChange={(event) => setSignupToken(event.target.value)} autoComplete="off" className="mt-2 w-full rounded-xl border border-white/10 bg-[#080b10] px-4 py-3 text-white outline-none focus:border-emerald-400" placeholder="Code défini dans Vercel" /></label>}
          <label className="block text-sm text-slate-300">Mot de passe<input required minLength={8} type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete={isSignUp ? "new-password" : "current-password"} className="mt-2 w-full rounded-xl border border-white/10 bg-[#080b10] px-4 py-3 text-white outline-none focus:border-emerald-400" placeholder="8 caractères minimum" /></label>
          {error && <p role="alert" className="rounded-xl border border-red-400/20 bg-red-400/10 px-3 py-2 text-sm text-red-300">{error}</p>}
          <button disabled={loading} className="w-full rounded-xl bg-emerald-400 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-60">{loading ? "Patiente…" : isSignUp ? "Créer mon compte" : "Se connecter"}</button>
        </form>
        <p className="mt-6 text-center text-sm text-slate-500">{isSignUp ? "Tu as déjà un compte ?" : "Première connexion ?"}{" "}<Link className="font-medium text-emerald-300 hover:text-emerald-200" href={isSignUp ? "/auth/sign-in" : "/auth/sign-up"}>{isSignUp ? "Se connecter" : "Créer le compte propriétaire"}</Link></p>
        <p className="mt-6 text-center text-xs text-slate-600">Accès privé · Les données financières ne sont pas publiques.</p>
      </section>
    </main>
  );
}
