"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type AccountType = "developer" | "individual";

export default function AuthForm({ mode, accountType = "individual" }: { mode: "login" | "signup"; accountType?: AccountType }) {
  const router = useRouter();
  const [email,setEmail] = useState("");
  const [password,setPassword] = useState("");
  const [name,setName] = useState("");
  const [error,setError] = useState("");
  const [message,setMessage] = useState("");
  const [busy,setBusy] = useState(false);

  const isDeveloper = accountType === "developer";

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setError(""); setMessage(""); setBusy(true);
    try {
      const supabase = createClient();
      if (!supabase) throw new Error("Supabase is not configured yet. Add the environment variables and redeploy.");
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: name,
              account_type: accountType,
              signup_source: "taskflow_website"
            },
            emailRedirectTo: \`\${window.location.origin}/auth/callback\`
          }
        });
        if (error) throw error;
        if (!data.session) {
          setMessage("Check your email to confirm your account, then sign in.");
        } else {
          router.push("/dashboard"); router.refresh();
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        router.push("/dashboard"); router.refresh();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed. Please try again.");
    } finally { setBusy(false); }
  }

  return <main className="auth-wrap"><section className="auth-card">
    <Link href="/" className="brand">XURELY<span>.</span><span className="brand-sub">TASKFLOW AI</span></Link>
    <h1 style={{fontSize:30,margin:"30px 0 8px"}}>{mode === "signup" ? (isDeveloper ? "Create your developer account" : "Create your personal account") : "Welcome back"}</h1>
    <p className="muted">{mode === "signup" ? (isDeveloper ? "A workspace for developers building with their own AI providers." : "A personal workspace for organising your AI-powered work.") : "Sign in to manage your executions."}</p>
    {mode === "signup" && <div className="account-type-switch" aria-label="Choose account type"><Link className={isDeveloper ? "account-type-option selected" : "account-type-option"} href="/signup?type=developer">Developer</Link><Link className={!isDeveloper ? "account-type-option selected" : "account-type-option"} href="/signup?type=individual">Individual</Link></div>}
    <form onSubmit={submit}>
      {mode === "signup" && <div className="field"><label htmlFor="name">Your name</label><input id="name" value={name} onChange={e=>setName(e.target.value)} autoComplete="name" required /></div>}
      <div className="field"><label htmlFor="email">Email</label><input id="email" type="email" value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email" required /></div>
      <div className="field"><label htmlFor="password">Password</label><input id="password" type="password" minLength={8} value={password} onChange={e=>setPassword(e.target.value)} autoComplete={mode === "signup" ? "new-password" : "current-password"} required /></div>
      {error && <p className="error" role="alert">{error}</p>}
      {message && <p className="success" role="status">{message}</p>}
      <button className="btn btn-primary" style={{width:"100%",marginTop:12}} disabled={busy}>{busy ? "Please wait…" : mode === "signup" ? "Create account ↗" : "Sign in ↗"}</button>
    </form>
    <p className="muted" style={{marginTop:20}}>{mode === "signup" ? "Already have an account? " : "New to TaskFlow? "}<Link className="lime" href={mode === "signup" ? "/login" : "/signup"}>{mode === "signup" ? "Sign in" : "Create account"}</Link></p>
    <Link className="muted" href="/" style={{display:"block",marginTop:22}}>← Back to Xurely</Link>
  </section></main>;
}