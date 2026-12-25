import { useEffect, useRef } from "react";
import { useRouter } from "@tanstack/react-router";
import { Capacitor } from "@capacitor/core";
import { toast } from "sonner";
import { useTheme } from "@/lib/theme";
import { useI18n } from "@/lib/i18n";

export function NativeAppBridge() {
  const router = useRouter();
  const { theme } = useTheme();
  const { lang } = useI18n();

  const langRef = useRef(lang);
  langRef.current = lang;

  const wasConnectedRef = useRef<boolean | null>(null);

  // 1. Register PWA Service Worker on web (skipped inside native Capacitor WebView)
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (Capacitor.isNativePlatform()) return;
    if (!("serviceWorker" in navigator)) return;

    const register = () => {
      navigator.serviceWorker.register("/sw.js").catch((err) => {
        console.warn("SW registration skipped:", err);
      });
    };

    if (document.readyState === "complete") {
      register();
    } else {
      window.addEventListener("load", register, { once: true });
    }
  }, []);

  // 2. Sync native Android StatusBar colors with active Light/Dark theme
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    (async () => {
      try {
        const { StatusBar, Style } = await import("@capacitor/status-bar");
        const isDark = theme === "dark";
        await StatusBar.setStyle({ style: isDark ? Style.Dark : Style.Light });
        await StatusBar.setBackgroundColor({ color: isDark ? "#080D16" : "#F8FAFC" });
      } catch (err) {
        console.warn("StatusBar sync error:", err);
      }
    })();
  }, [theme]);

  // 3. Configure native Android SplashScreen, hardware back button, and network listener once
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    let removeBack: (() => void) | undefined;
    let removeNet: (() => void) | undefined;
    let cancelled = false;

    (async () => {
      try {
        const { SplashScreen } = await import("@capacitor/splash-screen");
        await SplashScreen.hide();
      } catch {
        // ignore if plugin unavailable
      }

      try {
        const { App } = await import("@capacitor/app");
        const handle = await App.addListener("backButton", ({ canGoBack }) => {
          const path = window.location.pathname;
          if (path === "/" || !canGoBack) {
            App.exitApp();
          } else {
            router.history.back();
          }
        });
        if (cancelled) {
          handle.remove();
        } else {
          removeBack = () => handle.remove();
        }
      } catch (err) {
        console.warn("App backButton listener error:", err);
      }

      try {
        const { Network } = await import("@capacitor/network");

        // Seed initial connection status so startup / network-type changes
        // (e.g. Wi-Fi <-> 4G) never spam "Back online"
        const initialStatus = await Network.getStatus();
        wasConnectedRef.current = initialStatus.connected;

        const handle = await Network.addListener("networkStatusChange", (status) => {
          const prev = wasConnectedRef.current;
          wasConnectedRef.current = status.connected;

          // Ignore initial emit or duplicate connected/disconnected events
          if (prev === null || prev === status.connected) return;

          const isAr = langRef.current === "ar";
          if (!status.connected) {
            toast.error(
              isAr ? "انقطع الاتصال بالإنترنت" : "You are offline. Check your connection.",
              { id: "ysmed-network-status" }
            );
          } else {
            toast.success(
              isAr ? "تمت استعادة الاتصال بالإنترنت" : "Back online",
              { id: "ysmed-network-status", duration: 2500 }
            );
          }
        });
        if (cancelled) {
          handle.remove();
        } else {
          removeNet = () => handle.remove();
        }
      } catch {
        // ignore if plugin unavailable
      }
    })();

    return () => {
      cancelled = true;
      removeBack?.();
      removeNet?.();
    };
  }, [router]);

  return null;
}
