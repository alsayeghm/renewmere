"use client";

import { useEffect } from "react";

/** Stores ?partner=<tag> in localStorage so signup/checkout can attribute the referral. No cookies. */
export function PartnerCapture() {
  useEffect(() => {
    try {
      const p = new URLSearchParams(window.location.search).get("partner");
      if (p && /^[a-z0-9_-]{1,40}$/i.test(p)) localStorage.setItem("rm_partner", p);
    } catch {
      /* storage unavailable */
    }
  }, []);
  return null;
}
