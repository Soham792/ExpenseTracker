"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowRight,
  Eye,
  EyeOff,
  ShieldCheck,
} from "lucide-react";
import { GlassCard } from "@/components/vault/glass-card";
import { VaultLogo } from "@/components/vault/vault-logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { signupSchema } from "@/lib/validation/schemas";
import { useVaultStore } from "@/stores/vault-store";
import { toast } from "@/stores/toast-store";

export default function SignupPage() {
  const router = useRouter();
  const signup = useVaultStore((s) => s.signup);
  const isBusy = useVaultStore((s) => s.isBusy);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [errors, setErrors] = useState<{
    fullName?: string;
    email?: string;
    password?: string;
    confirmPassword?: string;
    form?: string;
  }>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = signupSchema.safeParse({
      fullName,
      email,
      password,
      confirmPassword,
    });

    if (!parsed.success) {
      const nextErrors: {
        fullName?: string;
        email?: string;
        password?: string;
        confirmPassword?: string;
      } = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (field === "fullName" && !nextErrors.fullName) {
          nextErrors.fullName = issue.message;
        } else if (field === "email" && !nextErrors.email) {
          nextErrors.email = issue.message;
        } else if (field === "password" && !nextErrors.password) {
          nextErrors.password = issue.message;
        } else if (field === "confirmPassword" && !nextErrors.confirmPassword) {
          nextErrors.confirmPassword = issue.message;
        }
      }
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    try {
      await signup(parsed.data);
      toast("Account created", {
        description: "Let's set up your starting vault balance.",
        variant: "success",
      });
      router.replace("/onboarding");
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unable to create account.";
      setErrors({ form: message });
      toast("Signup failed", { description: message, variant: "error" });
    }
  };

  return (
    <div className="flex min-h-dvh items-center justify-center px-4 py-10">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-md space-y-5"
      >
        <div className="flex flex-col items-center gap-2 text-center">
          <VaultLogo showSubtitle />
        </div>

        <GlassCard padding="lg" className="bg-card shadow-brutal-lg">
          <div className="mb-5">
            <h1 className="text-xl font-extrabold tracking-tight text-ink">
              Create your local VAULT
            </h1>
            <p className="mt-1 text-xs font-medium leading-relaxed text-ink-soft">
              Your password derives an AES-GCM encryption key stored in memory
              only.
            </p>
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
            <div className="space-y-1.5">
              <Label htmlFor="signup-name">Full name</Label>
              <Input
                id="signup-name"
                type="text"
                autoComplete="name"
                placeholder="Aarav Sharma"
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  if (errors.fullName) {
                    setErrors((p) => ({ ...p, fullName: undefined }));
                  }
                }}
                aria-invalid={Boolean(errors.fullName)}
              />
              {errors.fullName ? (
                <p className="text-xs font-medium text-blush-ink">
                  {errors.fullName}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="signup-email">Email</Label>
              <Input
                id="signup-email"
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
                <p className="text-xs font-medium text-blush-ink">
                  {errors.email}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="signup-password">Password</Label>
              <div className="relative">
                <Input
                  id="signup-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Minimum 8 characters"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errors.password) {
                      setErrors((p) => ({ ...p, password: undefined }));
                    }
                  }}
                  className="pr-11"
                  aria-invalid={Boolean(errors.password)}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted transition-colors hover:text-ink cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {errors.password ? (
                <p className="text-xs font-medium text-blush-ink">
                  {errors.password}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="signup-confirm">Confirm password</Label>
              <div className="relative">
                <Input
                  id="signup-confirm"
                  type={showConfirm ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Re-enter password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (errors.confirmPassword) {
                      setErrors((p) => ({ ...p, confirmPassword: undefined }));
                    }
                  }}
                  className="pr-11"
                  aria-invalid={Boolean(errors.confirmPassword)}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((prev) => !prev)}
                  aria-label={
                    showConfirm
                      ? "Hide confirm password"
                      : "Show confirm password"
                  }
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted transition-colors hover:text-ink cursor-pointer"
                >
                  {showConfirm ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {errors.confirmPassword ? (
                <p className="text-xs font-medium text-blush-ink">
                  {errors.confirmPassword}
                </p>
              ) : null}
            </div>

            {errors.form ? (
              <p className="rounded-xl border-2 border-ink bg-blush px-3.5 py-2.5 text-xs font-medium text-blush-ink">
                {errors.form}
              </p>
            ) : null}

            <div className="flex items-start gap-2.5 rounded-xl border-[1.5px] border-ink/25 bg-butter/60 p-3 text-[11px] font-medium leading-relaxed text-butter-ink">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>
                Accounts are browser & device-specific. Because VAULT encrypts
                your data locally without storing your password, forgetting it
                may make encrypted financial data unrecoverable.
              </span>
            </div>

            <Button type="submit" className="w-full" disabled={isBusy}>
              <ShieldCheck className="h-4 w-4" />
              {isBusy ? "Creating Encrypted Vault..." : "Create Account"}
            </Button>
          </form>

          <div className="mt-5 flex items-center justify-between gap-2 border-t-[1.5px] border-ink/10 pt-4 text-xs font-medium text-ink-soft">
            <span>Already have a local account?</span>
            <Link
              href="/login"
              className="inline-flex items-center gap-1 rounded-full px-1 font-bold text-lavender-ink transition-colors hover:text-ink"
            >
              Sign in
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </GlassCard>
      </motion.div>
    </div>
  );
}
