"use client";

import React, { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Eye, EyeOff, Lock, LogOut, ShieldCheck } from "lucide-react";
import { AmbientBackground } from "@/components/vault/ambient-background";
import { AppShell } from "@/components/vault/app-shell";
import { GlassCard } from "@/components/vault/glass-card";
import { VaultLogo } from "@/components/vault/vault-logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Toaster } from "@/components/ui/toast";
import { toast } from "@/stores/toast-store";
import { useVaultStore } from "@/stores/vault-store";

const PUBLIC_AUTH_ROUTES = ["/login", "/signup"];

function isRouteMatch(pathname: string, routes: string[]): boolean {
  return routes.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );
}

function UnlockVaultScreen() {
  const user = useVaultStore((s) => s.user);
  const unlockWithPassword = useVaultStore((s) => s.unlockWithPassword);
  const logout = useVaultStore((s) => s.logout);
  const isBusy = useVaultStore((s) => s.isBusy);

  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!password) {
      setError("Enter your password to unlock your encrypted vault.");
      return;
    }
    try {
      await unlockWithPassword(password);
      toast("Vault unlocked", {
        description: "Your encrypted records are ready.",
        variant: "success",
      });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Incorrect password.";
      setError(msg);
    }
  };

  return (
    <div className="relative min-h-dvh flex items-center justify-center px-4 py-10 text-slate-100">
      <AmbientBackground />
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-md"
      >
        <div className="mb-6 flex justify-center">
          <VaultLogo showSubtitle />
        </div>

        <GlassCard padding="lg" highlight="violet">
          <div className="flex items-center gap-3 mb-4">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl border border-violet-400/30 bg-violet-500/18 text-violet-200">
              <Lock className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-lg font-semibold text-white">
                Unlock Your Vault
              </h1>
              <p className="text-xs text-slate-400">
                Signed in as{" "}
                <span className="text-slate-200 font-medium">
                  {user?.fullName}
                </span>{" "}
                ({user?.email})
              </p>
            </div>
          </div>

          <p className="mb-4 rounded-2xl border border-white/[0.07] bg-white/[0.03] px-3.5 py-2.5 text-xs text-slate-400">
            For security, your encryption key stays in memory only and clears on
            page reload. Re-enter your password to decrypt your local records.
          </p>

          <form onSubmit={handleUnlock} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="unlock-password">Password</Label>
              <div className="relative">
                <Input
                  id="unlock-password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="Enter your password"
                  className="pr-11"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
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
              {error ? <p className="text-xs text-rose-300">{error}</p> : null}
            </div>

            <Button type="submit" className="w-full" disabled={isBusy}>
              <ShieldCheck className="h-4 w-4" />
              {isBusy ? "Decrypting..." : "Unlock Vault"}
            </Button>

            <button
              type="button"
              onClick={logout}
              className="flex w-full items-center justify-center gap-1.5 py-1.5 text-xs text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              Log out and switch account
            </button>
          </form>
        </GlassCard>
      </motion.div>
    </div>
  );
}

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const authStatus = useVaultStore((s) => s.authStatus);

  const isPublicAuth = isRouteMatch(pathname, PUBLIC_AUTH_ROUTES);
  const isOnboarding = isRouteMatch(pathname, ["/onboarding"]);

  useEffect(() => {
    if (authStatus === "initializing") return;

    if (authStatus === "unauthenticated") {
      if (!isPublicAuth) {
        router.replace("/login");
      }
      return;
    }

    if (authStatus === "needs_onboarding") {
      if (!isOnboarding) {
        router.replace("/onboarding");
      }
      return;
    }

    if (authStatus === "authenticated") {
      if (isPublicAuth || isOnboarding) {
        router.replace("/");
      }
    }
  }, [authStatus, isPublicAuth, isOnboarding, router]);

  if (authStatus === "initializing") {
    return (
      <div className="relative min-h-dvh flex items-center justify-center px-4 text-slate-100">
        <AmbientBackground />
        <div className="w-full max-w-md space-y-4">
          <div className="flex justify-center">
            <VaultLogo showSubtitle />
          </div>
          <Skeleton className="h-48 w-full rounded-3xl" />
        </div>
        <Toaster />
      </div>
    );
  }

  // Unauthenticated viewing login/signup
  if (authStatus === "unauthenticated") {
    if (!isPublicAuth) {
      return (
        <div className="relative min-h-dvh flex items-center justify-center px-4 text-slate-100">
          <AmbientBackground />
          <Toaster />
        </div>
      );
    }
    return (
      <div className="relative min-h-dvh text-slate-100">
        <AmbientBackground />
        {children}
        <Toaster />
      </div>
    );
  }

  // Session exists from same tab refresh, needs password to re-derive in-memory key
  if (authStatus === "locked") {
    if (isPublicAuth) {
      return (
        <div className="relative min-h-dvh text-slate-100">
          <AmbientBackground />
          {children}
          <Toaster />
        </div>
      );
    }
    return (
      <>
        <UnlockVaultScreen />
        <Toaster />
      </>
    );
  }

  // Needs one-time initial savings setup
  if (authStatus === "needs_onboarding") {
    if (!isOnboarding) {
      return (
        <div className="relative min-h-dvh flex items-center justify-center px-4 text-slate-100">
          <AmbientBackground />
          <Toaster />
        </div>
      );
    }
    return (
      <div className="relative min-h-dvh text-slate-100">
        <AmbientBackground />
        {children}
        <Toaster />
      </div>
    );
  }

  // Authenticated
  if (isPublicAuth || isOnboarding) {
    return (
      <div className="relative min-h-dvh flex items-center justify-center px-4 text-slate-100">
        <AmbientBackground />
        <Toaster />
      </div>
    );
  }

  return (
    <>
      <AppShell>{children}</AppShell>
      <Toaster />
    </>
  );
}
