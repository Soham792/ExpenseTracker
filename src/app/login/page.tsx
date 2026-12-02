"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowRight, Eye, EyeOff, Lock, ShieldAlert } from "lucide-react";
import { GlassCard } from "@/components/vault/glass-card";
import { VaultLogo } from "@/components/vault/vault-logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { loginSchema } from "@/lib/validation/schemas";
import { useVaultStore } from "@/stores/vault-store";
import { toast } from "@/stores/toast-store";

export default function LoginPage() {
  const router = useRouter();
  const login = useVaultStore((s) => s.login);
  const isBusy = useVaultStore((s) => s.isBusy);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{
    email?: string;
    password?: string;
    form?: string;
  }>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      const nextErrors: { email?: string; password?: string } = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (key === "email" && !nextErrors.email) nextErrors.email = issue.message;
        if (key === "password" && !nextErrors.password) {
          nextErrors.password = issue.message;
        }
      }
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    try {
      await login(parsed.data);
      const nextStatus = useVaultStore.getState().authStatus;
      toast("Welcome back", {
        description:
          nextStatus === "needs_onboarding"
            ? "Finish setting up your initial savings."
            : "Encrypted vault unlocked.",
        variant: "success",
      });
      router.replace(nextStatus === "needs_onboarding" ? "/onboarding" : "/");
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unable to sign in.";
      setErrors({ form: message });
      toast("Sign in failed", { description: message, variant: "error" });
    }
  };

  return (
    <div className="min-h-dvh flex items-center justify-center px-4 py-10">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-md space-y-6"
      >
        <div className="flex flex-col items-center text-center gap-2">
          <VaultLogo showSubtitle />
        </div>

        <GlassCard padding="lg" highlight="violet">
          <div className="mb-5">
            <h1 className="text-xl font-semibold tracking-tight text-white">
              Sign in to VAULT
            </h1>
            <p className="mt-1 text-xs text-slate-400">
              Enter your credentials to decrypt your local financial records.
            </p>
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="login-email">Email</Label>
              <Input
                id="login-email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errors.email || errors.form) {
                    setErrors((p) => ({ ...p, email: undefined, form: undefined }));
                  }
                }}
                aria-invalid={Boolean(errors.email)}
              />
              {errors.email ? (
                <p className="text-xs text-rose-300">{errors.email}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="login-password">Password</Label>
              <div className="relative">
                <Input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errors.password || errors.form) {
                      setErrors((p) => ({
                        ...p,
                        password: undefined,
                        form: undefined,
                      }));
                    }
                  }}
                  className="pr-11"
                  aria-invalid={Boolean(errors.password)}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {errors.password ? (
                <p className="text-xs text-rose-300">{errors.password}</p>
              ) : null}
            </div>

            {errors.form ? (
              <div className="flex items-start gap-2 rounded-2xl border border-rose-400/25 bg-rose-500/12 px-3.5 py-2.5 text-xs text-rose-200">
                <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{errors.form}</span>
              </div>
            ) : null}

            <Button type="submit" className="w-full" disabled={isBusy}>
              <Lock className="h-4 w-4" />
              {isBusy ? "Decrypting Vault..." : "Unlock & Sign In"}
            </Button>
          </form>

          <div className="mt-5 pt-4 border-t border-white/[0.07] flex items-center justify-between text-xs text-slate-400">
            <span>New to VAULT on this device?</span>
            <Link
              href="/signup"
              className="inline-flex items-center gap-1 font-medium text-violet-300 hover:text-violet-200"
            >
              Create account
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </GlassCard>

        <p className="text-center text-[11px] leading-relaxed text-slate-500 px-2">
          Local-device authentication only. Accounts and AES-GCM encrypted
          records live exclusively inside this browser&apos;s IndexedDB.
        </p>
      </motion.div>
    </div>
  );
}
