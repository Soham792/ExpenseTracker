"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronRight,
  Download,
  Eye,
  EyeOff,
  IndianRupee,
  KeyRound,
  LogOut,
  Palette,
  RefreshCw,
  RotateCcw,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Tags,
  Upload,
  UserRound,
  Wifi,
  WifiOff,
} from "lucide-react";
import { PageTransition } from "@/components/vault/page-transition";
import { GlassCard } from "@/components/vault/glass-card";
import { VaultLogo } from "@/components/vault/vault-logo";
import { PwaInstallButton } from "@/components/pwa/pwa-install-button";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { GlassSheetModal } from "@/components/ui/dialog";
import { useVault } from "@/context/vault-context";
import { usePwa } from "@/context/pwa-context";
import { ALL_EXPENSE_CATEGORIES, CATEGORY_META } from "@/lib/categories";
import { cn } from "@/lib/utils";
import { toast } from "@/stores/toast-store";
import type { ThemeAccent } from "@/types/vault";

const THEME_OPTIONS: Array<{
  id: ThemeAccent;
  label: string;
  swatch: string;
}> = [
  { id: "violet", label: "Midnight Violet", swatch: "bg-violet-500" },
  { id: "cyan", label: "Arctic Cyan", swatch: "bg-cyan-400" },
  { id: "emerald", label: "Obsidian Emerald", swatch: "bg-emerald-400" },
];

const MAX_BACKUP_BYTES = 15 * 1024 * 1024;

export default function SettingsPage() {
  const router = useRouter();
  const {
    user,
    settings,
    toggleHideBalance,
    setThemeAccent,
    toggleCategoryVisibility,
    resetVaultData,
    exportEncryptedBackup,
    importEncryptedBackup,
    logout,
  } = useVault();

  const {
    isMounted: pwaReady,
    isOnline,
    isStandalone,
    canInstall,
    isIOS,
    updateAvailable,
    isApplyingUpdate,
    swStatus,
    applyUpdate,
    checkForUpdates,
  } = usePwa();

  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [isCheckingUpdates, setIsCheckingUpdates] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  const [exportOpen, setExportOpen] = useState(false);
  const [exportPassword, setExportPassword] = useState("");
  const [exportConfirm, setExportConfirm] = useState("");
  const [showExportPassword, setShowExportPassword] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const [importOpen, setImportOpen] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importPassword, setImportPassword] = useState("");
  const [showImportPassword, setShowImportPassword] = useState(false);
  const [importConfirmed, setImportConfirmed] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [isImporting, setIsImporting] = useState(false);

  const [logoutOpen, setLogoutOpen] = useState(false);

  const activeCategoryCount =
    ALL_EXPENSE_CATEGORIES.length - settings.hiddenCategories.length;

  const resetExportDialog = () => {
    setExportPassword("");
    setExportConfirm("");
    setExportError(null);
    setShowExportPassword(false);
    setIsExporting(false);
  };

  const resetImportDialog = () => {
    setImportFile(null);
    setImportPassword("");
    setImportConfirmed(false);
    setImportError(null);
    setShowImportPassword(false);
    setIsImporting(false);
  };

  const handleExportOpenChange = (open: boolean) => {
    if (isExporting) return;
    setExportOpen(open);
    if (!open) resetExportDialog();
  };

  const handleImportOpenChange = (open: boolean) => {
    if (isImporting) return;
    setImportOpen(open);
    if (!open) resetImportDialog();
  };

  const handleExport = async (event: React.FormEvent) => {
    event.preventDefault();
    setExportError(null);

    if (exportPassword.length < 8) {
      setExportError("Use a backup password of at least 8 characters.");
      return;
    }
    if (exportPassword !== exportConfirm) {
      setExportError("Backup passwords do not match.");
      return;
    }

    setIsExporting(true);
    try {
      const backup = await exportEncryptedBackup(exportPassword);
      const blob = new Blob([JSON.stringify(backup, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      const date = new Date().toISOString().slice(0, 10);
      link.href = url;
      link.download = `vault-backup-${date}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);

      toast("Encrypted backup exported", {
        description: "Store the file and its backup password safely.",
        variant: "success",
      });
      setExportOpen(false);
      resetExportDialog();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unable to export backup.";
      setExportError(message);
      toast("Backup export failed", { description: message, variant: "error" });
    } finally {
      setIsExporting(false);
    }
  };

  const handleImportFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    setImportError(null);

    if (file && file.size > MAX_BACKUP_BYTES) {
      setImportFile(null);
      setImportError("Backup file is too large (maximum 15 MB).");
      event.target.value = "";
      return;
    }

    setImportFile(file);
    // Allow selecting the same file again after closing/reopening the dialog.
    event.target.value = "";
  };

  const handleImport = async (event: React.FormEvent) => {
    event.preventDefault();
    setImportError(null);

    if (!importFile) {
      setImportError("Choose a VAULT backup file first.");
      return;
    }
    if (!importPassword) {
      setImportError("Enter the password used when this backup was exported.");
      return;
    }
    if (!importConfirmed) {
      setImportError("Confirm that the import will replace your local data.");
      return;
    }

    setIsImporting(true);
    try {
      const raw = await importFile.text();
      await importEncryptedBackup(raw, importPassword);

      toast("Backup restored", {
        description: "Your wallet and transactions were re-encrypted locally.",
        variant: "success",
      });
      setImportOpen(false);
      resetImportDialog();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unable to import backup.";
      setImportError(message);
      toast("Backup import failed", { description: message, variant: "error" });
    } finally {
      setIsImporting(false);
    }
  };

  const handleReset = async () => {
    setIsResetting(true);
    try {
      await resetVaultData();
      toast("Vault data reset", {
        description: "Transactions were removed and savings set to ₹0.00.",
        variant: "success",
      });
      setResetOpen(false);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unable to reset vault data.";
      toast("Reset failed", { description: message, variant: "error" });
    } finally {
      setIsResetting(false);
    }
  };

  const handleLogout = () => {
    logout();
    setLogoutOpen(false);
    toast("Signed out", {
      description: "Your encrypted records remain on this device.",
      variant: "info",
    });
    router.replace("/login");
  };

  const handleCheckForUpdates = async () => {
    setIsCheckingUpdates(true);
    try {
      const result = await checkForUpdates();
      if (result === "update") {
        toast("A new VAULT version is ready", {
          description: "Refresh when convenient to apply the update.",
          variant: "info",
        });
      } else if (result === "current") {
        toast("VAULT is up to date", {
          description: "You already have the latest offline app shell.",
          variant: "success",
        });
      } else {
        toast("Update check unavailable", {
          description: "Connect to the internet and try again.",
          variant: "error",
        });
      }
    } finally {
      setIsCheckingUpdates(false);
    }
  };

  const offlineStatusCopy =
    swStatus === "ready"
      ? "Public app shell cached. Unlock and use your vault without a connection."
      : swStatus === "registering"
        ? "Preparing the public app shell for offline use."
        : swStatus === "error"
          ? "Offline shell could not be prepared. Reload while online to retry."
          : "Offline caching is enabled in production builds.";

  return (
    <PageTransition>
      <header>
        <h1 className="text-2xl font-semibold tracking-tight text-white">
          Settings
        </h1>
        <p className="mt-0.5 text-sm text-slate-400">
          Manage your local account, backups, and vault preferences
        </p>
      </header>

      {/* Account */}
      <section className="space-y-2.5">
        <h2 className="px-1 text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
          Account
        </h2>

        <GlassCard padding="lg" highlight="violet">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3.5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-violet-400/25 bg-gradient-to-br from-violet-500/25 to-cyan-500/15 text-violet-100">
                <UserRound className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-white">
                  {user?.fullName ?? "Local account"}
                </p>
                <p className="truncate text-xs text-slate-400">
                  {user?.email ?? "Stored on this device"}
                </p>
              </div>
            </div>
            <Badge variant="emerald">This device only</Badge>
          </div>

          <p className="mt-4 rounded-2xl border border-white/[0.07] bg-white/[0.025] px-3.5 py-2.5 text-[11px] leading-relaxed text-slate-400">
            VAULT accounts are browser and device-specific. They are not synced
            to a server, so signing in on another browser or device requires a
            separate account and a backup import.
          </p>

          <Button
            type="button"
            variant="glass"
            size="sm"
            className="mt-4"
            onClick={() => setLogoutOpen(true)}
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign out
          </Button>
        </GlassCard>
      </section>

      {/* Preferences */}
      <section className="space-y-2.5">
        <h2 className="px-1 text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
          Preferences
        </h2>

        <GlassCard padding="none" className="divide-y divide-white/[0.06]">
          {/* Currency */}
          <div className="flex items-center justify-between gap-4 px-4 sm:px-5 py-4">
            <div className="flex items-center gap-3.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05] text-slate-200">
                <IndianRupee className="h-4 w-4" />
              </span>
              <div>
                <p className="text-sm font-medium text-white">Currency</p>
                <p className="text-xs text-slate-400">
                  Primary display currency
                </p>
              </div>
            </div>
            <Badge variant="violet">INR ₹</Badge>
          </div>

          {/* Balance Visibility */}
          <div className="flex items-center justify-between gap-4 px-4 sm:px-5 py-4">
            <div className="flex items-center gap-3.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05] text-slate-200">
                {settings.hideBalance ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </span>
              <div>
                <p className="text-sm font-medium text-white">
                  Hide balances
                </p>
                <p className="text-xs text-slate-400">
                  Mask savings and transaction amounts
                </p>
              </div>
            </div>
            <Switch
              checked={settings.hideBalance}
              onCheckedChange={toggleHideBalance}
              aria-label="Toggle balance visibility"
            />
          </div>

          {/* Theme Appearance */}
          <div className="px-4 sm:px-5 py-4 space-y-3">
            <div className="flex items-center gap-3.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05] text-slate-200">
                <Palette className="h-4 w-4" />
              </span>
              <div>
                <p className="text-sm font-medium text-white">
                  Theme appearance
                </p>
                <p className="text-xs text-slate-400">
                  Dark glass ambient glow palette
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-1">
              {THEME_OPTIONS.map((opt) => {
                const selected = settings.themeAccent === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setThemeAccent(opt.id)}
                    className={cn(
                      "flex items-center justify-center gap-2 rounded-2xl border px-2.5 py-2.5 text-xs font-medium transition-all cursor-pointer",
                      selected
                        ? "border-white/25 bg-white/[0.1] text-white"
                        : "border-white/[0.07] bg-white/[0.03] text-slate-400 hover:bg-white/[0.07] hover:text-slate-200"
                    )}
                  >
                    <span className={cn("h-2.5 w-2.5 rounded-full", opt.swatch)} />
                    <span className="truncate">{opt.label.split(" ")[1]}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Manage Categories */}
          <button
            type="button"
            onClick={() => setCategoriesOpen(true)}
            className="flex w-full items-center justify-between gap-4 px-4 sm:px-5 py-4 text-left transition-colors hover:bg-white/[0.03] cursor-pointer"
          >
            <div className="flex items-center gap-3.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05] text-slate-200">
                <Tags className="h-4 w-4" />
              </span>
              <div>
                <p className="text-sm font-medium text-white">
                  Manage categories
                </p>
                <p className="text-xs text-slate-400">
                  {activeCategoryCount} of {ALL_EXPENSE_CATEGORIES.length}{" "}
                  expense categories active
                </p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 text-slate-500" />
          </button>
        </GlassCard>
      </section>

      {/* Backup & Data */}
      <section className="space-y-2.5">
        <h2 className="px-1 text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
          Backup &amp; data
        </h2>

        <GlassCard padding="none" className="divide-y divide-white/[0.06]">
          <div className="flex flex-col gap-3 px-4 sm:px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-emerald-400/20 bg-emerald-500/10 text-emerald-300">
                <Download className="h-4 w-4" />
              </span>
              <div>
                <p className="text-sm font-medium text-white">
                  Export encrypted backup
                </p>
                <p className="text-xs text-slate-400">
                  Download an AES-GCM encrypted JSON copy of your vault
                </p>
              </div>
            </div>
            <Button
              type="button"
              variant="emerald"
              size="sm"
              className="shrink-0"
              onClick={() => setExportOpen(true)}
            >
              Export
            </Button>
          </div>

          <div className="flex flex-col gap-3 px-4 sm:px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-cyan-400/20 bg-cyan-500/10 text-cyan-300">
                <Upload className="h-4 w-4" />
              </span>
              <div>
                <p className="text-sm font-medium text-white">
                  Import backup
                </p>
                <p className="text-xs text-slate-400">
                  Restore an encrypted backup and replace current local data
                </p>
              </div>
            </div>
            <Button
              type="button"
              variant="glass"
              size="sm"
              className="shrink-0"
              onClick={() => setImportOpen(true)}
            >
              Import
            </Button>
          </div>

          <div className="flex flex-col gap-3 px-4 sm:px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-rose-400/20 bg-rose-500/10 text-rose-300">
                <RotateCcw className="h-4 w-4" />
              </span>
              <div>
                <p className="text-sm font-medium text-white">
                  Reset vault data
                </p>
                <p className="text-xs text-slate-400">
                  Delete all transactions and reset initial savings to ₹0.00
                </p>
              </div>
            </div>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              className="shrink-0"
              onClick={() => setResetOpen(true)}
            >
              Reset
            </Button>
          </div>
        </GlassCard>
      </section>

      {/* App & offline */}
      <section className="space-y-2.5">
        <h2 className="px-1 text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
          App &amp; offline
        </h2>

        <GlassCard padding="none" className="divide-y divide-white/[0.06]">
          <div className="flex flex-col gap-3 px-4 sm:px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-violet-400/20 bg-violet-500/10 text-violet-300">
                <Smartphone className="h-4 w-4" />
              </span>
              <div>
                <p className="text-sm font-medium text-white">Install VAULT</p>
                <p className="text-xs text-slate-400">
                  {isStandalone
                    ? "VAULT is installed and running in standalone mode."
                    : canInstall
                      ? "Add VAULT to this device for a faster, app-like launch."
                      : isIOS
                        ? "Use Safari's Share menu to add VAULT to your Home Screen."
                        : "Use your browser's install or Add to Home Screen option."}
                </p>
              </div>
            </div>
            <div className="shrink-0">
              {!pwaReady ? null : isStandalone || canInstall || isIOS ? (
                <PwaInstallButton />
              ) : (
                <Badge variant="muted">Browser menu</Badge>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-3 px-4 sm:px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-cyan-400/20 bg-cyan-500/10 text-cyan-300">
                {isOnline ? (
                  <Wifi className="h-4 w-4" />
                ) : (
                  <WifiOff className="h-4 w-4" />
                )}
              </span>
              <div>
                <p className="text-sm font-medium text-white">Offline access</p>
                <p className="text-xs text-slate-400">{offlineStatusCopy}</p>
              </div>
            </div>
            <Badge
              variant={swStatus === "ready" ? "emerald" : "muted"}
              className="shrink-0"
            >
              {swStatus === "ready"
                ? "Offline ready"
                : swStatus === "registering"
                  ? "Preparing"
                  : swStatus === "error"
                    ? "Needs retry"
                    : "Production only"}
            </Badge>
          </div>

          <div className="flex flex-col gap-3 px-4 sm:px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-amber-400/20 bg-amber-500/10 text-amber-300">
                <RefreshCw className="h-4 w-4" />
              </span>
              <div>
                <p className="text-sm font-medium text-white">App updates</p>
                <p className="text-xs text-slate-400">
                  {updateAvailable
                    ? "A new version is ready. IndexedDB records are preserved."
                    : "Updates wait for your approval before refreshing."}
                </p>
              </div>
            </div>
            {updateAvailable ? (
              <Button
                type="button"
                size="sm"
                className="shrink-0"
                onClick={applyUpdate}
                disabled={isApplyingUpdate}
              >
                <RefreshCw
                  className={cn(
                    "h-3.5 w-3.5",
                    isApplyingUpdate && "animate-spin"
                  )}
                />
                {isApplyingUpdate ? "Updating..." : "Refresh"}
              </Button>
            ) : (
              <Button
                type="button"
                variant="glass"
                size="sm"
                className="shrink-0"
                onClick={() => void handleCheckForUpdates()}
                disabled={isCheckingUpdates || swStatus !== "ready"}
              >
                <RefreshCw
                  className={cn(
                    "h-3.5 w-3.5",
                    isCheckingUpdates && "animate-spin"
                  )}
                />
                {isCheckingUpdates ? "Checking..." : "Check"}
              </Button>
            )}
          </div>
        </GlassCard>

        <div className="flex items-start gap-2.5 px-1 pt-0.5 text-[11px] leading-relaxed text-slate-500">
          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-300/70" />
          <p>
            Offline caches store only the public app shell, icons, and fonts.
            Passwords, encryption keys, decrypted records, transaction data, and
            backup files are never written to Cache Storage.
          </p>
        </div>
      </section>

      {/* Security */}
      <section className="space-y-2.5">
        <h2 className="px-1 text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
          Security
        </h2>

        <GlassCard padding="lg">
          <div className="space-y-3.5 text-xs leading-relaxed text-slate-400">
            <div className="flex items-start gap-3">
              <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-violet-300" />
              <p>
                Your password derives a non-extractable AES-256 key with
                PBKDF2-SHA256 and a unique random salt. The key is held in memory
                only and is never written to IndexedDB, localStorage, or a
                backup.
              </p>
            </div>
            <div className="flex items-start gap-3">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
              <p>
                If you forget your password, your encrypted financial records may
                be permanently unrecoverable. VAULT cannot reset it or recover
                your data for you.
              </p>
            </div>
            <div className="flex items-start gap-3">
              <RotateCcw className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" />
              <p>
                Clearing this browser&apos;s site data or IndexedDB permanently
                deletes local accounts and records. Export an encrypted backup
                before clearing browser storage or moving to another device.
              </p>
            </div>
          </div>
        </GlassCard>
      </section>

      {/* About VAULT */}
      <section className="space-y-2.5">
        <h2 className="px-1 text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
          About VAULT
        </h2>

        <GlassCard padding="lg" highlight="violet">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <VaultLogo showSubtitle />
            <Badge variant="muted">v1.0 • Local Encrypted Vault</Badge>
          </div>
          <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-white/[0.07] bg-white/[0.025] p-3.5 text-xs text-slate-400">
            <Shield className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" />
            <p>
              Your transactions and preferences stay in this browser&apos;s
              IndexedDB. No external servers, cloud databases, or APIs are
              connected.
            </p>
          </div>
        </GlassCard>
      </section>

      {/* Manage Categories Sheet */}
      <GlassSheetModal
        open={categoriesOpen}
        onOpenChange={setCategoriesOpen}
        title="Manage Categories"
        description="Choose which expense categories appear in your Add Expense sheet."
      >
        <div className="space-y-2">
          {ALL_EXPENSE_CATEGORIES.map((cat) => {
            const meta = CATEGORY_META[cat];
            const Icon = meta.icon;
            const isActive = !settings.hiddenCategories.includes(cat);
            return (
              <div
                key={cat}
                className="flex items-center justify-between gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.03] px-3.5 py-2.5"
              >
                <div className="flex items-center gap-3">
                  <span
                    className={cn(
                      "flex h-8 w-8 items-center justify-center rounded-xl border",
                      meta.badgeBg,
                      meta.badgeText,
                      meta.badgeBorder
                    )}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="text-sm font-medium text-slate-100">
                    {cat}
                  </span>
                </div>
                <Switch
                  checked={isActive}
                  onCheckedChange={() => toggleCategoryVisibility(cat)}
                  aria-label={`Toggle ${cat} category`}
                />
              </div>
            );
          })}
        </div>
        <div className="mt-5">
          <Button
            type="button"
            variant="glass"
            className="w-full"
            onClick={() => setCategoriesOpen(false)}
          >
            Done
          </Button>
        </div>
      </GlassSheetModal>

      {/* Export Backup Sheet */}
      <GlassSheetModal
        open={exportOpen}
        onOpenChange={handleExportOpenChange}
        title="Export encrypted backup"
        description="Protect a portable copy of your wallet with a backup password."
      >
        <form onSubmit={handleExport} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="backup-export-password">Backup password</Label>
            <div className="relative">
              <Input
                id="backup-export-password"
                type={showExportPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="At least 8 characters"
                value={exportPassword}
                onChange={(event) => {
                  setExportPassword(event.target.value);
                  if (exportError) setExportError(null);
                }}
                className="pr-11"
              />
              <button
                type="button"
                onClick={() => setShowExportPassword((prev) => !prev)}
                aria-label={
                  showExportPassword ? "Hide password" : "Show password"
                }
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
              >
                {showExportPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="backup-export-confirm">Confirm password</Label>
            <Input
              id="backup-export-confirm"
              type={showExportPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Re-enter backup password"
              value={exportConfirm}
              onChange={(event) => {
                setExportConfirm(event.target.value);
                if (exportError) setExportError(null);
              }}
            />
          </div>

          <div className="flex items-start gap-2.5 rounded-2xl border border-amber-400/20 bg-amber-500/[0.07] p-3 text-[11px] leading-relaxed text-amber-100/90">
            <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
            <span>
              The downloaded file is encrypted with this backup password, not
              your account password. If you lose this password, the backup
              cannot be recovered.
            </span>
          </div>

          {exportError ? (
            <p className="rounded-2xl border border-rose-400/25 bg-rose-500/12 px-3.5 py-2.5 text-xs text-rose-200">
              {exportError}
            </p>
          ) : null}

          <div className="flex items-center gap-3 pt-1">
            <Button
              type="button"
              variant="glass"
              className="flex-1"
              onClick={() => handleExportOpenChange(false)}
              disabled={isExporting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="emerald"
              className="flex-1"
              disabled={isExporting}
            >
              <Download className="h-4 w-4" />
              {isExporting ? "Encrypting..." : "Download Backup"}
            </Button>
          </div>
        </form>
      </GlassSheetModal>

      {/* Import Backup Sheet */}
      <GlassSheetModal
        open={importOpen}
        onOpenChange={handleImportOpenChange}
        title="Import encrypted backup"
        description="Restore a VAULT backup into the currently signed-in local account."
      >
        <form onSubmit={handleImport} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Backup file</Label>
            <label
              className={cn(
                "flex cursor-pointer items-center gap-3 rounded-2xl border border-dashed px-3.5 py-3 text-xs transition-colors",
                importFile
                  ? "border-cyan-400/35 bg-cyan-500/[0.08] text-cyan-100"
                  : "border-white/[0.14] bg-white/[0.03] text-slate-400 hover:bg-white/[0.06]"
              )}
            >
              <Upload className="h-4 w-4 shrink-0" />
              <span className="min-w-0 truncate">
                {importFile
                  ? importFile.name
                  : "Choose an encrypted VAULT .json backup"}
              </span>
              <input
                type="file"
                accept=".json,application/json"
                onChange={handleImportFile}
                className="sr-only"
                aria-label="Choose encrypted backup file"
              />
            </label>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="backup-import-password">Backup password</Label>
            <div className="relative">
              <Input
                id="backup-import-password"
                type={showImportPassword ? "text" : "password"}
                autoComplete="off"
                placeholder="Password used when exporting"
                value={importPassword}
                onChange={(event) => {
                  setImportPassword(event.target.value);
                  if (importError) setImportError(null);
                }}
                className="pr-11"
              />
              <button
                type="button"
                onClick={() => setShowImportPassword((prev) => !prev)}
                aria-label={
                  showImportPassword ? "Hide password" : "Show password"
                }
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
              >
                {showImportPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 rounded-2xl border border-rose-400/20 bg-rose-500/[0.06] p-3 text-[11px] leading-relaxed text-rose-100/90">
            <input
              type="checkbox"
              checked={importConfirmed}
              onChange={(event) => {
                setImportConfirmed(event.target.checked);
                if (importError) setImportError(null);
              }}
              className="mt-0.5 h-3.5 w-3.5 shrink-0 accent-rose-400"
            />
            <span>
              I understand that importing replaces all transactions and wallet
              settings for this account. Export a backup first if you need the
              current data.
            </span>
          </label>

          {importError ? (
            <p className="rounded-2xl border border-rose-400/25 bg-rose-500/12 px-3.5 py-2.5 text-xs text-rose-200">
              {importError}
            </p>
          ) : null}

          <div className="flex items-center gap-3 pt-1">
            <Button
              type="button"
              variant="glass"
              className="flex-1"
              onClick={() => handleImportOpenChange(false)}
              disabled={isImporting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="default"
              className="flex-1"
              disabled={isImporting}
            >
              <Upload className="h-4 w-4" />
              {isImporting ? "Decrypting..." : "Restore Backup"}
            </Button>
          </div>
        </form>
      </GlassSheetModal>

      {/* Reset Confirmation */}
      <GlassSheetModal
        open={resetOpen}
        onOpenChange={(open) => {
          if (!isResetting) setResetOpen(open);
        }}
        title="Reset vault data"
        description="This permanently removes all transactions for this account."
      >
        <div className="space-y-4">
          <div className="flex items-start gap-2.5 rounded-2xl border border-rose-400/25 bg-rose-500/[0.08] p-3.5 text-xs leading-relaxed text-rose-100/90">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
            <span>
              Initial savings will be set to ₹0.00 and every transaction will be
              deleted. Your account and password remain unchanged. This action
              cannot be undone.
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="glass"
              className="flex-1"
              onClick={() => setResetOpen(false)}
              disabled={isResetting}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              className="flex-1"
              onClick={handleReset}
              disabled={isResetting}
            >
              {isResetting ? "Resetting..." : "Reset Vault"}
            </Button>
          </div>
        </div>
      </GlassSheetModal>

      {/* Logout Confirmation */}
      <GlassSheetModal
        open={logoutOpen}
        onOpenChange={setLogoutOpen}
        title="Sign out of this device?"
        description="Your encrypted records stay in this browser."
      >
        <div className="space-y-4">
          <p className="rounded-2xl border border-white/[0.07] bg-white/[0.03] px-3.5 py-2.5 text-xs leading-relaxed text-slate-400">
            The in-memory encryption key and temporary session indicator will be
            cleared. You will need your password to unlock your records next
            time.
          </p>

          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="glass"
              className="flex-1"
              onClick={() => setLogoutOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              className="flex-1"
              onClick={handleLogout}
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </Button>
          </div>
        </div>
      </GlassSheetModal>

    </PageTransition>
  );
}
