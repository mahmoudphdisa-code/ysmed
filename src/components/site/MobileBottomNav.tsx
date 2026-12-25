import { Link, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Home, Sparkles, Factory, Cpu, User } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

export function MobileBottomNav() {
  const { t, lang } = useI18n();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [hasSession, setHasSession] = useState(false);

  useEffect(() => {
    let active = true;
    supabase.auth
      .getSession()
      .then(({ data: { session } }) => {
        if (active) setHasSession(!!session);
      })
      .catch(() => {});

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setHasSession(!!session);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  // Hide on admin dashboard so data tables keep full mobile screen height
  if (pathname.startsWith("/admin")) {
    return null;
  }

  const items = [
    {
      to: "/" as const,
      label: t("home"),
      icon: Home,
      isActive: pathname === "/",
    },
    {
      to: "/smart-homes" as const,
      label: lang === "ar" ? "الذكية" : "Smart",
      icon: Sparkles,
      isActive: pathname.startsWith("/smart-homes"),
    },
    {
      to: "/products" as const,
      label: t("products"),
      icon: Factory,
      isActive: pathname.startsWith("/products"),
    },
    {
      to: "/solutions" as const,
      label: lang === "ar" ? "الحلول" : "Solutions",
      icon: Cpu,
      isActive: pathname.startsWith("/solutions"),
    },
    {
      to: (hasSession ? "/account" : "/auth") as "/account" | "/auth",
      label: hasSession ? (lang === "ar" ? "حسابي" : "Account") : lang === "ar" ? "دخول" : "Login",
      icon: User,
      isActive: pathname.startsWith("/account") || pathname.startsWith("/auth"),
    },
  ];

  return (
    <nav
      aria-label={lang === "ar" ? "التنقل الرئيسي" : "Mobile Navigation"}
      className="fixed inset-x-0 bottom-0 z-50 md:hidden border-t border-border/80 bg-background/92 backdrop-blur-2xl shadow-[0_-8px_30px_rgba(0,0,0,0.22)]"
      style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
    >
      <div className="mx-auto grid h-16 max-w-lg grid-cols-5 items-center px-1">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={cn(
                "relative flex h-full flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[10px] font-semibold transition-all active:scale-95",
                item.isActive
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {item.isActive && (
                <span className="absolute top-0 h-0.5 w-8 rounded-full bg-primary shadow-glow" />
              )}
              <span
                className={cn(
                  "flex size-7 items-center justify-center rounded-xl transition-all",
                  item.isActive ? "bg-primary/15 text-primary" : ""
                )}
              >
                <Icon className="size-4.5" strokeWidth={item.isActive ? 2.4 : 1.9} />
              </span>
              <span className="truncate max-w-full leading-tight">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
