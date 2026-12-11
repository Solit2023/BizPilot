"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export interface BusinessInfo {
  id: string;
  name: string;
  base_currency: string;
}

/**
 * Loads the signed-in user's primary business workspace.
 * Shared by the app shell and pages so the auth -> membership -> business
 * chain lives in one place.
 */
export function useBusiness() {
  const [business, setBusiness] = useState<BusinessInfo | null>(null);
  const [userEmail, setUserEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const supabase = createClient();
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();
      if (cancelled) return;
      if (userError || !user) {
        setError("Please sign in to continue.");
        setLoading(false);
        return;
      }
      setUserEmail(user.email ?? "");
      const { data: membership, error: membershipError } = await supabase
        .from("business_members")
        .select("business_id")
        .eq("user_id", user.id)
        .limit(1)
        .maybeSingle();
      if (cancelled) return;
      if (membershipError || !membership) {
        setError("No business workspace found.");
        setLoading(false);
        return;
      }
      const { data, error: businessError } = await supabase
        .from("businesses")
        .select("id, name, base_currency")
        .eq("id", membership.business_id)
        .single();
      if (cancelled) return;
      if (businessError || !data) {
        setError("Could not load your business.");
        setLoading(false);
        return;
      }
      setBusiness(data as BusinessInfo);
      setLoading(false);
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  return { business, userEmail, loading, error };
}

/** Minor-unit money formatting that never throws on unknown currencies. */
export function formatMinor(amountMinor: number, currency?: string | null): string {
  const code = (currency || "KES").toUpperCase();
  try {
    return new Intl.NumberFormat("en-KE", {
      style: "currency",
      currency: code,
    }).format(amountMinor / 100);
  } catch {
    return `${code} ${(amountMinor / 100).toLocaleString("en-KE", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }
}

export function formatMinorPlain(amountMinor: number): string {
  return (amountMinor / 100).toLocaleString("en-KE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}
