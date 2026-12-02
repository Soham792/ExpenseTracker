"use client";

import React, { useEffect } from "react";
import { useVaultStore } from "@/stores/vault-store";

export function VaultProvider({ children }: { children: React.ReactNode }) {
  const initializeAuth = useVaultStore((s) => s.initializeAuth);

  useEffect(() => {
    void initializeAuth();
  }, [initializeAuth]);

  return <>{children}</>;
}

export function useVault() {
  return useVaultStore();
}
