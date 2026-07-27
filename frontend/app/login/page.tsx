"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { ErrorBox } from "@/components/ui";
import { useT } from "@/lib/i18n/useT";

export default function LoginPage() {
  const { login, user } = useAuth();
  const router = useRouter();
  const t = useT();
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("admin123");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) router.replace("/dashboard");
  }, [user, router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await login(username, password);
      router.replace("/dashboard");
    } catch (err: any) {
      setError(err.message || t("auth.loginFailed"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-brand-dark to-brand p-4">
      <div className="card w-full max-w-md p-8">
        <div className="mb-6 text-center">
          <img
            src="/somtech-logo.png"
            alt="SOMTECH"
            className="mx-auto mb-4 h-20 w-20 rounded-2xl object-cover shadow-sm ring-1 ring-black/5"
          />
          <h1 className="text-2xl font-semibold text-gray-900">{t("auth.loginTitle")}</h1>
          <p className="mt-1 text-sm text-gray-500">{t("auth.loginSubtitle")}</p>
        </div>

        {error && (
          <div className="mb-4">
            <ErrorBox message={error} />
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label">{t("auth.username")}</label>
            <input
              className="input"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
            />
          </div>
          <div>
            <label className="label">{t("auth.password")}</label>
            <input
              className="input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
            />
          </div>
          <button type="submit" className="btn-primary w-full" disabled={loading}>
            {loading ? t("auth.signingIn") : t("auth.signIn")}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-gray-400">{t("auth.defaultHint")}</p>
      </div>
    </div>
  );
}
