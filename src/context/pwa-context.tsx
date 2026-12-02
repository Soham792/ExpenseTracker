"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

const INSTALL_DISMISS_KEY = "vault_pwa_install_dismissed_v1";

type ServiceWorkerStatus = "unsupported" | "registering" | "ready" | "error";
type InstallPromptOutcome = "accepted" | "dismissed" | "unavailable";
type UpdateCheckResult = "update" | "current" | "unavailable";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{
    outcome: "accepted" | "dismissed";
    platform: string;
  }>;
}

interface PwaContextValue {
  isMounted: boolean;
  isOnline: boolean;
  isStandalone: boolean;
  isIOS: boolean;
  isIOSSafari: boolean;
  canInstall: boolean;
  installBannerDismissed: boolean;
  updateAvailable: boolean;
  updateDismissed: boolean;
  isApplyingUpdate: boolean;
  swStatus: ServiceWorkerStatus;
  promptInstall: () => Promise<InstallPromptOutcome>;
  dismissInstallBanner: () => void;
  applyUpdate: () => void;
  dismissUpdate: () => void;
  checkForUpdates: () => Promise<UpdateCheckResult>;
}

const PwaContext = createContext<PwaContextValue | null>(null);

function detectIOS(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent;
  const classicIOS = /iPad|iPhone|iPod/.test(ua);
  const iPadOS =
    navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
  return classicIOS || iPadOS;
}

function detectIOSSafari(): boolean {
  if (!detectIOS()) return false;
  const ua = navigator.userAgent;
  return /Safari/.test(ua) && !/(CriOS|FxiOS|EdgiOS|OPiOS|DuckDuckGo)/.test(ua);
}

function detectStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const iosStandalone = (
    window.navigator as Navigator & { standalone?: boolean }
  ).standalone;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    window.matchMedia("(display-mode: fullscreen)").matches ||
    iosStandalone === true
  );
}

function readInstallDismissed(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(INSTALL_DISMISS_KEY) === "1";
  } catch {
    return false;
  }
}

const emptySubscribe = () => () => {};
const getHydratedSnapshot = () => true;
const getServerHydratedSnapshot = () => false;

function subscribeOnline(callback: () => void) {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

function getOnlineSnapshot() {
  return navigator.onLine;
}

function subscribeDisplayMode(callback: () => void) {
  const standaloneQuery = window.matchMedia("(display-mode: standalone)");
  const fullscreenQuery = window.matchMedia("(display-mode: fullscreen)");
  standaloneQuery.addEventListener("change", callback);
  fullscreenQuery.addEventListener("change", callback);
  return () => {
    standaloneQuery.removeEventListener("change", callback);
    fullscreenQuery.removeEventListener("change", callback);
  };
}

function getStandaloneSnapshot() {
  return detectStandalone();
}

export function PwaProvider({ children }: { children: React.ReactNode }) {
  const isMounted = useSyncExternalStore(
    emptySubscribe,
    getHydratedSnapshot,
    getServerHydratedSnapshot
  );
  const isOnline = useSyncExternalStore(
    subscribeOnline,
    getOnlineSnapshot,
    () => true
  );
  const isIOS = useSyncExternalStore(emptySubscribe, detectIOS, () => false);
  const isIOSSafari = useSyncExternalStore(emptySubscribe, detectIOSSafari, () => false);
  const displayModeStandalone = useSyncExternalStore(
    subscribeDisplayMode,
    getStandaloneSnapshot,
    () => false
  );
  const [appInstalled, setAppInstalled] = useState(false);
  const isStandalone = displayModeStandalone || appInstalled;
  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [installBannerDismissed, setInstallBannerDismissed] = useState(
    readInstallDismissed
  );
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [updateDismissed, setUpdateDismissed] = useState(false);
  const [isApplyingUpdate, setIsApplyingUpdate] = useState(false);
  const [swStatus, setSwStatus] = useState<ServiceWorkerStatus>(
    process.env.NODE_ENV === "production" ? "registering" : "unsupported"
  );

  const registrationRef = useRef<ServiceWorkerRegistration | null>(null);
  const installPromptRef = useRef<BeforeInstallPromptEvent | null>(null);
  const updateRequestedRef = useRef(false);
  const lastUpdateCheckRef = useRef(0);

  const canInstall = Boolean(installPrompt) && !isStandalone;

  useEffect(() => {
    const handleInstallPrompt = (event: Event) => {
      event.preventDefault();
      const promptEvent = event as BeforeInstallPromptEvent;
      installPromptRef.current = promptEvent;
      setInstallPrompt(promptEvent);
    };

    const handleInstalled = () => {
      installPromptRef.current = null;
      setInstallPrompt(null);
      setAppInstalled(true);
      try {
        window.localStorage.removeItem(INSTALL_DISMISS_KEY);
      } catch {
        // Ignore storage failures in private mode.
      }
    };

    window.addEventListener("beforeinstallprompt", handleInstallPrompt);
    window.addEventListener("appinstalled", handleInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleInstallPrompt);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  useEffect(() => {
    if (process.env.NODE_ENV !== "production") {
      return;
    }
    if (!("serviceWorker" in navigator)) {
      queueMicrotask(() => setSwStatus("unsupported"));
      return;
    }

    let cancelled = false;
    let registration: ServiceWorkerRegistration | null = null;

    const watchForUpdate = (reg: ServiceWorkerRegistration) => {
      reg.addEventListener("updatefound", () => {
        const installing = reg.installing;
        if (!installing) return;

        installing.addEventListener("statechange", () => {
          if (
            installing.state === "installed" &&
            navigator.serviceWorker.controller
          ) {
            setUpdateAvailable(true);
            setUpdateDismissed(false);
          }
        });
      });
    };

    const register = async () => {
      setSwStatus("registering");
      try {
        const reg = await navigator.serviceWorker.register("/sw.js", {
          scope: "/",
        });
        if (cancelled) return;
        registration = reg;
        registrationRef.current = reg;
        watchForUpdate(reg);

        if (reg.waiting && navigator.serviceWorker.controller) {
          setUpdateAvailable(true);
          setUpdateDismissed(false);
        }

        await navigator.serviceWorker.ready;
        if (cancelled) return;

        setSwStatus("ready");
        if (reg.waiting && navigator.serviceWorker.controller) {
          setUpdateAvailable(true);
          setUpdateDismissed(false);
        }
      } catch {
        if (!cancelled) setSwStatus("error");
      }
    };

    const handleLoad = () => {
      void register();
    };

    if (document.readyState === "complete") {
      void register();
    } else {
      window.addEventListener("load", handleLoad, { once: true });
    }

    return () => {
      cancelled = true;
      window.removeEventListener("load", handleLoad);
      if (registration) {
        registrationRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;

    const handleControllerChange = () => {
      if (!updateRequestedRef.current) return;
      updateRequestedRef.current = false;
      window.location.reload();
    };

    navigator.serviceWorker.addEventListener(
      "controllerchange",
      handleControllerChange
    );
    return () => {
      navigator.serviceWorker.removeEventListener(
        "controllerchange",
        handleControllerChange
      );
    };
  }, []);

  useEffect(() => {
    if (swStatus !== "ready") return;

    const checkQuietly = () => {
      if (typeof document !== "undefined" && document.visibilityState !== "visible") {
        return;
      }
      const now = Date.now();
      if (now - lastUpdateCheckRef.current < 15 * 60 * 1000) return;
      lastUpdateCheckRef.current = now;
      registrationRef.current?.update().catch(() => {
        // Updates are retried on the next interval or manual check.
      });
    };

    const interval = window.setInterval(checkQuietly, 60 * 60 * 1000);
    document.addEventListener("visibilitychange", checkQuietly);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", checkQuietly);
    };
  }, [swStatus]);

  const promptInstall = useCallback(async (): Promise<InstallPromptOutcome> => {
    const prompt = installPromptRef.current;
    if (!prompt) return "unavailable";

    installPromptRef.current = null;
    setInstallPrompt(null);

    try {
      await prompt.prompt();
      const choice = await prompt.userChoice;
      if (choice.outcome === "accepted") {
        setInstallBannerDismissed(true);
        return "accepted";
      }
      return "dismissed";
    } catch {
      return "unavailable";
    }
  }, []);

  const dismissInstallBanner = useCallback(() => {
    setInstallBannerDismissed(true);
    try {
      window.localStorage.setItem(INSTALL_DISMISS_KEY, "1");
    } catch {
      // Ignore storage failures in private mode.
    }
  }, []);

  const applyUpdate = useCallback(() => {
    const registration = registrationRef.current;
    const waiting = registration?.waiting;
    updateRequestedRef.current = true;
    setIsApplyingUpdate(true);

    if (!waiting) {
      window.location.reload();
      return;
    }

    waiting.postMessage({ type: "SKIP_WAITING" });

    // Fallback for browsers that do not emit controllerchange promptly.
    window.setTimeout(() => {
      if (updateRequestedRef.current) window.location.reload();
    }, 4000);
  }, []);

  const dismissUpdate = useCallback(() => {
    setUpdateDismissed(true);
  }, []);

  const checkForUpdates = useCallback(async (): Promise<UpdateCheckResult> => {
    if (!("serviceWorker" in navigator)) return "unavailable";

    let registration: ServiceWorkerRegistration | undefined =
      registrationRef.current ?? undefined;
    if (!registration) {
      try {
        registration = await navigator.serviceWorker.getRegistration();
      } catch {
        return "unavailable";
      }
    }
    if (!registration) return "unavailable";

    try {
      await registration.update();
    } catch {
      return "unavailable";
    }

    const installing = registration.installing;
    if (installing) {
      await new Promise<void>((resolve) => {
        const timeout = window.setTimeout(resolve, 15_000);
        const onStateChange = () => {
          if (installing.state === "installed" || installing.state === "redundant") {
            window.clearTimeout(timeout);
            installing.removeEventListener("statechange", onStateChange);
            resolve();
          }
        };
        installing.addEventListener("statechange", onStateChange);
      });
    }

    if (registration.waiting) {
      setUpdateAvailable(true);
      setUpdateDismissed(false);
      return "update";
    }

    return "current";
  }, []);

  const value = useMemo<PwaContextValue>(
    () => ({
      isMounted,
      isOnline,
      isStandalone,
      isIOS,
      isIOSSafari,
      canInstall,
      installBannerDismissed,
      updateAvailable,
      updateDismissed,
      isApplyingUpdate,
      swStatus,
      promptInstall,
      dismissInstallBanner,
      applyUpdate,
      dismissUpdate,
      checkForUpdates,
    }),
    [
      isMounted,
      isOnline,
      isStandalone,
      isIOS,
      isIOSSafari,
      canInstall,
      installBannerDismissed,
      updateAvailable,
      updateDismissed,
      isApplyingUpdate,
      swStatus,
      promptInstall,
      dismissInstallBanner,
      applyUpdate,
      dismissUpdate,
      checkForUpdates,
    ]
  );

  return <PwaContext.Provider value={value}>{children}</PwaContext.Provider>;
}

export function usePwa(): PwaContextValue {
  const context = useContext(PwaContext);
  if (!context) {
    throw new Error("usePwa must be used within a PwaProvider.");
  }
  return context;
}
