import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.ysmed.app",
  appName: "YSMED",
  webDir: "capacitor-dist",
  backgroundColor: "#080D16",
  server: {
    url: "https://ysmed-company.vercel.app",
    cleartext: false,
    androidScheme: "https",
    errorPath: "offline.html",
    allowNavigation: [
      "ysmed-company.vercel.app",
      "*.ysmed-company.vercel.app",
      "ysmed-46td.vercel.app",
      "*.ysmed.com",
      "*.supabase.co",
    ],
  },
  android: {
    backgroundColor: "#080D16",
    allowMixedContent: false,
    captureInput: false,
    webContentsDebuggingEnabled: false,
    initialFocus: true,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1400,
      launchAutoHide: true,
      backgroundColor: "#080D16",
      androidScaleType: "CENTER_CROP",
      showSpinner: false,
      splashFullScreen: true,
      splashImmersive: false,
    },
    StatusBar: {
      style: "DARK",
      backgroundColor: "#080D16",
      overlaysWebView: false,
    },
  },
};

export default config;
