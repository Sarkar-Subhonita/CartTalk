"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { MessageSquare, ShieldCheck, ShoppingBag, Sparkles } from "lucide-react";
import { fetchHealth } from "@/lib/api";
import type { HealthStatus } from "@/lib/types";

const NAV_ITEMS = [
  { href: "/", label: "Assistant & Audit", icon: MessageSquare },
  { href: "/catalog", label: "Homestead Catalog", icon: ShoppingBag },
  { href: "/evals", label: "Injection Evals", icon: ShieldCheck },
];

export function Navbar() {
  const pathname = usePathname();
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    let active = true;
    fetchHealth()
      .then((h) => {
        if (active) {
          setHealth(h);
          setOffline(false);
        }
      })
      .catch(() => {
        if (active) setOffline(true);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-linen/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-espresso text-linen shadow-sm">
              <Sparkles className="h-4 w-4 text-amber-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-semibold tracking-tight text-espresso">
                  CartTalk
                </span>
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-900">
                  Homestead
                </span>
              </div>
              <p className="text-xs text-stone-500">
                Gated Agentic Commerce • Razorpay Test Mode
              </p>
            </div>
          </Link>
        </div>

        <nav className="flex items-center gap-1 rounded-xl border border-stone-200 bg-white/80 p-1 shadow-sm">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                  active
                    ? "bg-espresso text-linen shadow-sm"
                    : "text-stone-600 hover:bg-stone-100 hover:text-espresso"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2 text-xs lg:flex">
          {offline ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-2.5 py-1 font-medium text-red-700">
              <span className="h-2 w-2 rounded-full bg-red-500" />
              API Offline (run python api_server.py)
            </span>
          ) : health ? (
            <>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-medium text-emerald-800">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                {health.product_count} SKUs • Cap ₹{health.value_cap_inr.toLocaleString("en-IN")}
              </span>
              <span className="rounded-full border border-stone-200 bg-white px-2.5 py-1 font-mono text-[11px] text-stone-600">
                Gemini keys: {health.gemini_keys_configured}
              </span>
            </>
          ) : (
            <span className="rounded-full border border-stone-200 bg-white px-2.5 py-1 text-stone-400">
              Connecting...
            </span>
          )}
        </div>
      </div>
    </header>
  );
}
