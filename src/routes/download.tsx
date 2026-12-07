import { useState, useEffect, useRef } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { motion, AnimatePresence } from "motion/react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { toast } from "sonner";
import { Monitor, Smartphone, Apple, Chrome, Zap, FolderDown, Cloud, Bell, ArrowRight, ChevronDown, Laptop, Check, Clock, ShieldCheck, MousePointerClick, Copy, Layers, Wrench, FileText, Image as ImageIcon, Globe, Sparkles } from "lucide-react";

import { buildPageMeta, buildBreadcrumbsSchema } from "@/lib/seo";

export const Route = createFileRoute("/download")({
  head: () => {
    const softwareSchema = {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: "bg.tools - AI Background Remover Apps & Extensions",
      operatingSystem: "Windows, macOS, Linux, Android, iOS, ChromeOS",
      applicationCategory: "DesignApplication",
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
        priceValidUntil: "2027-12-31",
        availability: "https://schema.org/InStock",
      },
    };

    return buildPageMeta({
      title: "Download Desktop & Mobile Apps, Chrome Extension — bg.tools",
      description:
        "Official bg.tools applications for Windows, macOS, Linux, Android, iOS, and Google Chrome Extension. Powered by neural AI models with real-time cloud sync.",
      path: "/download",
      keywords: [
        "bg.tools app",
        "background remover app",
        "chrome extension background remover",
        "download bg tools",
        "ai image editor desktop app",
      ],
      jsonLd: [
        buildBreadcrumbsSchema([
          { name: "Home", path: "/" },
          { name: "Download", path: "/download" },
        ]),
        softwareSchema,
      ],
    });
  },
  component: DownloadPage,
});

type CorePlatform = "windows" | "mac" | "linux" | "android" | "ios" | "chrome";
type Platform = CorePlatform | "pdf-windows" | "pdf-mobile" | "jpg-windows" | "jpg-mobile";
type DownloadTab = "suite" | "tools" | "browser";

interface SystemReq {
  os: string;
  ram: string;
  connection: string;
  storage: string;
}

const SYSTEM_REQS: Record<CorePlatform, SystemReq> = {
  windows: {
    os: "Windows 10 / 11 (64-bit, v1903 or later)",
    ram: "4 GB RAM minimum",
    connection: "High-speed broadband / WiFi for cloud AI processing",
    storage: "120 MB free disk space",
  },
  mac: {
    os: "macOS 12.0 (Monterey) or later (Apple Silicon M1-M4 & Intel)",
    ram: "4 GB Unified Memory minimum",
    connection: "High-speed broadband / WiFi for cloud AI processing",
    storage: "110 MB free disk space",
  },
  linux: {
    os: "Ubuntu 20.04+, Debian 11+, Fedora 36+, Arch Linux",
    ram: "4 GB RAM minimum",
    connection: "Broadband connection for cloud AI sync",
    storage: "100 MB free disk space",
  },
  android: {
    os: "Android 9.0 (Pie) or newer with Google Play Services",
    ram: "3 GB RAM minimum",
    connection: "4G / 5G / WiFi internet access",
    storage: "35 MB free space",
  },
  ios: {
    os: "iOS 16.0 or iPadOS 16.0 or newer",
    ram: "iPhone 11 or later / iPad (9th gen) or later",
    connection: "4G / 5G / WiFi internet access",
    storage: "40 MB free space",
  },
  chrome: {
    os: "Google Chrome, Microsoft Edge, Brave, Opera, Vivaldi (Manifest V3)",
    ram: "2 GB RAM minimum",
    connection: "Broadband / WiFi connection for cloud AI sync",
    storage: "< 5 MB installation size",
  },
};

const FAQS = [
  {
    q: "How will the bg.tools Chrome Extension work on any webpage?",
    a: "Once installed from the Chrome Web Store, you can simply right-click on any image on the web (e-commerce, social media, blogs) and select 'Remove Background with bg.tools'. Our cloud AI processes it in seconds and lets you copy or download a clean transparent PNG directly without leaving your tab. It also works seamlessly in Microsoft Edge, Brave, and Opera.",
  },
  {
    q: "Are the bg.tools apps and extension online or offline?",
    a: "All bg.tools apps and the Chrome Extension are 100% online cloud-powered! This means all image processing is computed on our high-speed GPU cloud infrastructure. You get the full accuracy of our top AI models (Karudi, Ganga, Brahmaputra, Narmada, Saraswati) without slowing down your phone or computer.",
  },
  {
    q: "When will the Desktop, Mobile apps, and Chrome Extension launch?",
    a: "Our Desktop (Windows, macOS, Linux), Mobile (Android, iOS) apps, and Chrome Extension are in active development and coming very soon! Sign up below to be notified the minute the public beta and store releases go live.",
  },
  {
    q: "Will my cloud account tokens sync across Web, Desktop, Mobile, and Extension?",
    a: "Yes! Everything connects directly to your bg.tools account. Your free daily tokens, purchase packs, subscription limits, and processing history sync automatically across every device and browser.",
  },
  {
    q: "Can I process batch images in the desktop app?",
    a: "Yes! The online desktop app lets you drag and drop entire folders of images. The images are queued and processed simultaneously via our multi-threaded cloud pipeline for maximum speed.",
  },
  {
    q: "Will there be a free tier on the apps and extension?",
    a: "Yes! All native apps and the Chrome extension will include your free 10 daily tokens just like the web version, so you can edit and remove backgrounds daily at zero cost.",
  },
];

const NOTIFY_PLATFORMS: {
  id: Platform;
  label: string;
  icon: any;
  tag: string;
}[] = [
  { id: "windows", label: "bg. Suite — Windows Desktop", icon: Monitor, tag: "Win 10/11" },
  { id: "mac", label: "bg. Suite — macOS Desktop", icon: Apple, tag: "Apple Silicon & Intel" },
  { id: "linux", label: "bg. Suite — Linux Desktop", icon: Laptop, tag: "Ubuntu / Debian" },
  { id: "ios", label: "bg. Suite — iOS (App Store)", icon: Apple, tag: "iPhone & iPad" },
  { id: "android", label: "bg. Suite — Android (Play Store)", icon: Smartphone, tag: "Android 9+" },
  { id: "pdf-windows", label: "PDF Tools — Windows App", icon: FileText, tag: "Dedicated PDF Desktop" },
  { id: "pdf-mobile", label: "PDF Tools — Mobile App", icon: Smartphone, tag: "Android & iOS PDF" },
  { id: "jpg-windows", label: "JPG Tools — Windows App", icon: ImageIcon, tag: "Dedicated JPG Desktop" },
  { id: "jpg-mobile", label: "JPG Tools — Mobile App", icon: Smartphone, tag: "Android & iOS JPG" },
  { id: "chrome", label: "Browser Extension Tools", icon: Chrome, tag: "Chrome / Edge / Brave" },
];

function CustomPlatformSelect({
  value,
  onChange,
}: {
  value: Platform;
  onChange: (val: Platform) => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const selectedPlatform =
    NOTIFY_PLATFORMS.find((p) => p.id === value) || NOTIFY_PLATFORMS[0]!;
  const SelectedIcon = selectedPlatform.icon;

  return (
    <div ref={dropdownRef} className="relative w-full sm:w-auto">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className={`flex w-full sm:w-auto items-center justify-between gap-3 rounded-2xl border bg-background/90 px-4 py-3 text-xs font-bold text-foreground shadow-xs transition-all cursor-pointer select-none backdrop-blur-md ${
          isOpen
            ? "border-accent ring-2 ring-accent/25 shadow-md"
            : "border-border hover:border-accent/60 hover:bg-card"
        }`}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
      >
        <div className="flex items-center gap-2.5">
          <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-accent/10 text-accent shrink-0">
            <SelectedIcon className="h-3.5 w-3.5" />
          </div>
          <span className="font-semibold text-foreground truncate max-w-[170px] sm:max-w-none text-left">
            {selectedPlatform.label}
          </span>
        </div>
        <ChevronDown
          className={`h-4 w-4 text-muted-foreground transition-transform duration-200 shrink-0 ${
            isOpen ? "rotate-180 text-accent" : ""
          }`}
        />
      </button>

      {isOpen && (
        <div
          role="listbox"
          className="absolute left-0 top-full mt-2 z-50 w-full sm:w-[280px] rounded-2xl border border-border/90 bg-popover/98 p-1.5 shadow-2xl backdrop-blur-xl animate-in fade-in zoom-in-95 duration-150"
        >
          <div className="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            Select Platform
          </div>
          <div className="space-y-0.5 max-h-[300px] overflow-y-auto">
            {NOTIFY_PLATFORMS.map((item) => {
              const ItemIcon = item.icon;
              const isSelected = item.id === value;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onChange(item.id);
                    setIsOpen(false);
                  }}
                  className={`flex w-full items-center justify-between gap-2.5 rounded-xl px-2.5 py-2 text-xs font-medium transition-all cursor-pointer text-left ${
                    isSelected
                      ? "bg-accent/15 text-accent font-bold"
                      : "text-foreground hover:bg-accent/10 hover:text-accent"
                  }`}
                  role="option"
                  aria-selected={isSelected}
                >
                  <div className="flex items-center gap-2.5">
                    <div
                      className={`flex h-6 w-6 items-center justify-center rounded-lg shrink-0 ${
                        isSelected
                          ? "bg-accent text-accent-foreground shadow-xs"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      <ItemIcon className="h-3.5 w-3.5" />
                    </div>
                    <div>
                      <div className="leading-tight">{item.label}</div>
                      <div className="text-[10px] text-muted-foreground font-normal">
                        {item.tag}
                      </div>
                    </div>
                  </div>
                  {isSelected && (
                    <Check className="h-4 w-4 text-accent shrink-0" strokeWidth={2.5} />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export function DownloadPage() {
  const [activeDownloadTab, setActiveDownloadTab] = useState<DownloadTab>("suite");
  const [hoveredDownloadTab, setHoveredDownloadTab] = useState<DownloadTab | null>(null);
  const [detectedPlatform, setDetectedPlatform] = useState<CorePlatform>("windows");
  const [activeReqTab, setActiveReqTab] = useState<CorePlatform>("windows");
  const [emailNotify, setEmailNotify] = useState("");
  const [selectedNotifyOs, setSelectedNotifyOs] = useState<Platform>("windows");
  const [subscribed, setSubscribed] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const ua = window.navigator.userAgent.toLowerCase();
      if (/iphone|ipad|ipod/.test(ua)) {
        setDetectedPlatform("ios");
        setActiveReqTab("ios");
        setSelectedNotifyOs("ios");
      } else if (/android/.test(ua)) {
        setDetectedPlatform("android");
        setActiveReqTab("android");
        setSelectedNotifyOs("android");
      } else if (/macintosh|mac os x/.test(ua)) {
        setDetectedPlatform("mac");
        setActiveReqTab("mac");
        setSelectedNotifyOs("mac");
      } else if (/linux/.test(ua)) {
        setDetectedPlatform("linux");
        setActiveReqTab("linux");
        setSelectedNotifyOs("linux");
      } else {
        setDetectedPlatform("windows");
        setActiveReqTab("windows");
        setSelectedNotifyOs("windows");
      }
    }
  }, []);

  const handleNotifyAction = (platform: Platform, name: string) => {
    setSelectedNotifyOs(platform);
    const element = document.getElementById("notify-form");
    if (element) {
      element.scrollIntoView({ behavior: "smooth" });
    }
    toast.info(`${name} is Coming Soon!`, {
      description: "Enter your email below to receive instant early-access when it launches.",
    });
  };

  const handleNotifySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailNotify.trim() || !emailNotify.includes("@")) {
      toast.error("Please enter a valid email address.");
      return;
    }
    setSubscribed(true);
    toast.success(`You're on the priority launch waitlist!`, {
      description: `We'll email ${emailNotify} the instant our ${selectedNotifyOs.toUpperCase()} release goes live.`,
    });
    setEmailNotify("");
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col justify-between selection:bg-accent selection:text-white">
      <div className="w-full">
        <SiteHeader />

        {/* Full-width container with consistent edge padding (no narrow max-w-7xl) */}
        <main className="w-full px-4 sm:px-8 md:px-12 lg:px-16 xl:px-20 pt-8 sm:pt-12 pb-20">
          {/* Breadcrumbs */}
          <div className="inline-flex items-center gap-2 rounded-full border border-border/80 bg-muted/40 px-3.5 py-1 text-xs font-semibold text-muted-foreground mb-8">
            <Link to="/" className="hover:text-foreground transition-colors">
              Home
            </Link>
            <span>/</span>
            <span className="text-foreground font-bold">Download</span>
          </div>

          {/* Hero Section */}
          <section className="text-center w-full max-w-4xl mx-auto mb-16 sm:mb-20">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-4 py-1.5 text-xs font-bold text-amber-600 dark:text-amber-400 mb-6 shadow-xs animate-in fade-in duration-500">
              <Clock className="h-3.5 w-3.5 animate-pulse" />
              <span>Coming Soon • Desktop, Android, iOS & Chrome Extension</span>
            </div>

            <h1 className="font-display text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.1] text-foreground">
              Cut backgrounds at lightspeed.{" "}
              <span className="text-accent underline decoration-accent/40 decoration-wavy underline-offset-8">
                Everywhere.
              </span>
            </h1>

            <p className="mt-5 text-base sm:text-lg text-muted-foreground font-medium leading-relaxed max-w-3xl mx-auto">
              Our official apps for Windows, macOS, Linux, Android, iOS, and the Chrome Extension are in active development. Powered by online cloud AI with instant real-time account sync and heavy batch processing.
            </p>

            {/* Smart Detection Banner */}
            <div className="mt-8 inline-flex items-center gap-2.5 rounded-2xl border border-border/80 bg-card/80 backdrop-blur-md px-4 py-2 text-xs font-semibold text-foreground shadow-sm">
              <span className="flex h-2 w-2 rounded-full bg-amber-500 animate-ping" />
              <span>Detected Device:</span>
              <span className="font-bold uppercase tracking-wider text-accent bg-accent/10 px-2 py-0.5 rounded-md border border-accent/20">
                {detectedPlatform === "windows"
                  ? "Windows (64-bit)"
                  : detectedPlatform === "mac"
                  ? "macOS (Apple Silicon / Intel)"
                  : detectedPlatform === "linux"
                  ? "Linux (x86_64)"
                  : detectedPlatform === "android"
                  ? "Android OS"
                  : "iOS / iPadOS"}
              </span>
              <span className="rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30 px-2 py-0.5 text-[10px] font-extrabold uppercase">
                In Development
              </span>
            </div>
          </section>

          {/* Animated Professional Download Category Dock: bg. Suite | Tools | Browser */}
          <div className="flex justify-center mb-10 sm:mb-14">
            <div
              role="tablist"
              aria-label="Download Categories"
              onMouseLeave={() => setHoveredDownloadTab(null)}
              className="relative grid grid-cols-1 sm:grid-cols-3 gap-1.5 w-full max-w-3xl rounded-[26px] border border-border/90 bg-card/90 p-1.5 shadow-[0_18px_45px_-16px_rgba(0,0,0,0.14)] dark:shadow-[0_18px_45px_-16px_rgba(0,0,0,0.65)] backdrop-blur-xl ring-1 ring-black/[0.03] dark:ring-white/[0.05]"
            >
              {[
                {
                  id: "suite" as DownloadTab,
                  label: "bg. Suite",
                  sub: "Desktop, iOS & Mobile",
                  badge: "5 Apps",
                  icon: Sparkles,
                },
                {
                  id: "tools" as DownloadTab,
                  label: "Tools",
                  sub: "PDF & JPG Dedicated Apps",
                  badge: "4 Apps",
                  icon: Wrench,
                },
                {
                  id: "browser" as DownloadTab,
                  label: "Browser",
                  sub: "Extension Tools",
                  badge: "3 Tools",
                  icon: Globe,
                },
              ].map((tab) => {
                const TabIcon = tab.icon;
                const isActive = activeDownloadTab === tab.id;
                const isHovered = hoveredDownloadTab === tab.id && !isActive;

                return (
                  <motion.button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveDownloadTab(tab.id)}
                    onMouseEnter={() => setHoveredDownloadTab(tab.id)}
                    whileTap={{ scale: 0.985 }}
                    className="relative z-10 flex items-center gap-3.5 rounded-[20px] px-4 sm:px-5 py-3.5 text-left cursor-pointer select-none outline-none focus-visible:ring-2 focus-visible:ring-[#ff5500]"
                  >
                    {/* Magnetic Hover Pill */}
                    {isHovered && (
                      <motion.div
                        layoutId="download-tab-hover"
                        transition={{ type: "spring", stiffness: 480, damping: 36 }}
                        className="absolute inset-0 rounded-[20px] bg-muted/75 dark:bg-white/[0.06] -z-10"
                      />
                    )}

                    {/* Spring-Gliding Active Pill */}
                    {isActive && (
                      <motion.div
                        layoutId="download-tab-active"
                        transition={{ type: "spring", stiffness: 420, damping: 32, mass: 0.85 }}
                        className="absolute inset-0 rounded-[20px] bg-foreground shadow-[0_10px_28px_-8px_rgba(0,0,0,0.35)] border border-white/10 overflow-hidden -z-10"
                      >
                        {/* Subtle top specular highlight */}
                        <div className="absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-white/30 to-transparent" />
                        {/* Signature brand orange glow underline */}
                        <div className="absolute inset-x-6 bottom-0 h-[2.5px] rounded-full bg-gradient-to-r from-transparent via-[#ff5500] to-transparent" />
                      </motion.div>
                    )}

                    {/* Animated Icon Squircle */}
                    <motion.div
                      animate={
                        isActive
                          ? { scale: 1.06, rotate: [0, -8, 4, 0] }
                          : isHovered
                            ? { scale: 1.05, rotate: 0 }
                            : { scale: 1, rotate: 0 }
                      }
                      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                      className={`flex h-10 w-10 items-center justify-center rounded-2xl shrink-0 transition-colors duration-200 ${
                        isActive
                          ? "bg-gradient-to-br from-[#ff6a1a] to-[#ff5500] text-white shadow-[0_6px_18px_-4px_rgba(255,85,0,0.65)] ring-1 ring-white/25"
                          : "bg-[#ff5500]/10 text-[#ff5500] border border-[#ff5500]/15"
                      }`}
                    >
                      <TabIcon className="h-4.5 w-4.5" />
                    </motion.div>

                    {/* Labels & Micro-Badge */}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={`font-display text-sm sm:text-[15px] font-black tracking-tight leading-none transition-colors duration-200 ${
                            isActive ? "text-background" : "text-foreground"
                          }`}
                        >
                          {tab.label}
                        </span>
                        <span
                          className={`rounded-full px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider leading-none transition-colors duration-200 ${
                            isActive
                              ? "bg-[#ff5500]/20 text-[#ff7733] border border-[#ff5500]/30"
                              : "bg-muted text-muted-foreground border border-border/70"
                          }`}
                        >
                          {tab.badge}
                        </span>
                      </div>
                      <div
                        className={`text-[11px] font-medium leading-tight mt-1 truncate transition-colors duration-200 ${
                          isActive ? "text-background/70" : "text-muted-foreground"
                        }`}
                      >
                        {tab.sub}
                      </div>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </div>

          {/* Apps Showcase */}
          <section className="space-y-12 w-full">
            <AnimatePresence mode="wait">
            {/* ==================== TAB 1: bg. SUITE (Desktop BG Software + iOS & Mobile Software) ==================== */}
            {activeDownloadTab === "suite" && (
              <motion.div
                key="tab-suite"
                initial={{ opacity: 0, y: 16, scale: 0.99 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10, scale: 0.99 }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                className="space-y-10"
              >
            {/* 1. Desktop Apps Section */}
            <div className="rounded-3xl border border-border/80 bg-gradient-to-b from-card/90 to-card/50 p-6 sm:p-10 shadow-xl backdrop-blur-md w-full">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border/60 pb-6 mb-8">
                <div>
                  <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-accent mb-1.5">
                    <Monitor className="h-4 w-4" />
                    <span>Desktop Suite</span>
                  </div>
                  <h2 className="font-display text-2xl sm:text-3xl font-black text-foreground">
                    bg.tools for Windows, Mac & Linux
                  </h2>
                  <p className="text-xs sm:text-sm text-muted-foreground font-medium mt-1">
                    Direct access to all 5 cloud AI models. 100% online processing with cloud account sync.
                  </p>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30 px-3.5 py-1 text-xs font-bold">
                    <Clock className="h-3.5 w-3.5" />
                    <span>Coming Soon</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-xs font-semibold text-muted-foreground border border-border">
                    <Cloud className="h-3 w-3 text-accent" />
                    <span>Online Cloud AI</span>
                  </span>
                </div>
              </div>

              {/* Desktop Platforms Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full">
                {/* Windows Card */}
                <div
                  className={`relative flex flex-col justify-between rounded-2xl border p-6 sm:p-7 transition-all ${
                    detectedPlatform === "windows"
                      ? "border-accent bg-accent/5 ring-2 ring-accent/20 shadow-md"
                      : "border-border/80 bg-background/60 hover:border-accent/40 hover:bg-card"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-500/10 text-sky-500 border border-sky-500/25">
                      <Monitor className="h-6 w-6" />
                    </div>
                    <span className="rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider">
                      Coming Soon
                    </span>
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-display text-lg font-bold text-foreground">Windows</h3>
                      {detectedPlatform === "windows" && (
                        <span className="rounded-full bg-accent px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-white shadow-xs">
                          Your OS
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground font-medium mt-1 leading-relaxed">
                      Windows 10 & 11 (64-bit). Seamless folder drop with ultra-fast online cloud processing.
                    </p>
                    <ul className="mt-4 space-y-2 text-xs font-semibold text-muted-foreground">
                      <li className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 text-accent" />
                        <span>Windows Installer (.exe)</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 text-accent" />
                        <span>Online Cloud AI pipeline</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 text-accent" />
                        <span>Token & subscription auto-sync</span>
                      </li>
                    </ul>
                  </div>

                  <div className="mt-6 pt-4 border-t border-border/50">
                    <button
                      type="button"
                      onClick={() => handleNotifyAction("windows", "Windows App")}
                      className="w-full flex items-center justify-center gap-2 rounded-xl bg-accent py-2.5 text-xs font-extrabold text-white hover:opacity-90 active:scale-98 transition-all cursor-pointer shadow-sm"
                    >
                      <Bell className="h-3.5 w-3.5" />
                      <span>Notify Me When Ready</span>
                    </button>
                  </div>
                </div>

                {/* macOS Card */}
                <div
                  className={`relative flex flex-col justify-between rounded-2xl border p-6 sm:p-7 transition-all ${
                    detectedPlatform === "mac"
                      ? "border-accent bg-accent/5 ring-2 ring-accent/20 shadow-md"
                      : "border-border/80 bg-background/60 hover:border-accent/40 hover:bg-card"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-500/10 text-foreground border border-foreground/20">
                      <Apple className="h-6 w-6" />
                    </div>
                    <span className="rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider">
                      Coming Soon
                    </span>
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-display text-lg font-bold text-foreground">macOS</h3>
                      {detectedPlatform === "mac" && (
                        <span className="rounded-full bg-accent px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-white shadow-xs">
                          Your OS
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground font-medium mt-1 leading-relaxed">
                      Optimized for Apple Silicon (M1-M4) & Intel Macs with native macOS menus and shortcuts.
                    </p>
                    <ul className="mt-4 space-y-2 text-xs font-semibold text-muted-foreground">
                      <li className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 text-accent" />
                        <span>Universal DMG package</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 text-accent" />
                        <span>Online Cloud AI pipeline</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 text-accent" />
                        <span>Batch drag-and-drop export</span>
                      </li>
                    </ul>
                  </div>

                  <div className="mt-6 pt-4 border-t border-border/50">
                    <button
                      type="button"
                      onClick={() => handleNotifyAction("mac", "macOS App")}
                      className="w-full flex items-center justify-center gap-2 rounded-xl bg-accent py-2.5 text-xs font-extrabold text-white hover:opacity-90 active:scale-98 transition-all cursor-pointer shadow-sm"
                    >
                      <Bell className="h-3.5 w-3.5" />
                      <span>Notify Me When Ready</span>
                    </button>
                  </div>
                </div>

                {/* Linux Card */}
                <div
                  className={`relative flex flex-col justify-between rounded-2xl border p-6 sm:p-7 transition-all ${
                    detectedPlatform === "linux"
                      ? "border-accent bg-accent/5 ring-2 ring-accent/20 shadow-md"
                      : "border-border/80 bg-background/60 hover:border-accent/40 hover:bg-card"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-500 border border-amber-500/25">
                      <Laptop className="h-6 w-6" />
                    </div>
                    <span className="rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider">
                      Coming Soon
                    </span>
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-display text-lg font-bold text-foreground">Linux</h3>
                      {detectedPlatform === "linux" && (
                        <span className="rounded-full bg-accent px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-white shadow-xs">
                          Your OS
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground font-medium mt-1 leading-relaxed">
                      Compatible with Ubuntu, Debian, Fedora, Arch & all major Linux distributions.
                    </p>
                    <ul className="mt-4 space-y-2 text-xs font-semibold text-muted-foreground">
                      <li className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 text-accent" />
                        <span>Universal AppImage & .deb</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 text-accent" />
                        <span>Online Cloud AI pipeline</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 text-accent" />
                        <span>CLI & GUI batch workflows</span>
                      </li>
                    </ul>
                  </div>

                  <div className="mt-6 pt-4 border-t border-border/50">
                    <button
                      type="button"
                      onClick={() => handleNotifyAction("linux", "Linux App")}
                      className="w-full flex items-center justify-center gap-2 rounded-xl bg-accent py-2.5 text-xs font-extrabold text-white hover:opacity-90 active:scale-98 transition-all cursor-pointer shadow-sm"
                    >
                      <Bell className="h-3.5 w-3.5" />
                      <span>Notify Me When Ready</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* 2. Mobile Apps Section (Android & iOS) */}
            <div className="rounded-3xl border border-border/80 bg-gradient-to-b from-card/90 to-card/50 p-6 sm:p-10 shadow-xl backdrop-blur-md w-full">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border/60 pb-6 mb-8">
                <div>
                  <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-accent mb-1.5">
                    <Smartphone className="h-4 w-4" />
                    <span>Mobile Apps</span>
                  </div>
                  <h2 className="font-display text-2xl sm:text-3xl font-black text-foreground">
                    bg.tools for Android & iOS
                  </h2>
                  <p className="text-xs sm:text-sm text-muted-foreground font-medium mt-1">
                    Fast mobile cutout, transparent sticker export for WhatsApp & Instagram, and cloud account sync.
                  </p>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30 px-3.5 py-1 text-xs font-bold">
                    <Clock className="h-3.5 w-3.5" />
                    <span>Coming Soon</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-xs font-semibold text-muted-foreground border border-border">
                    <Cloud className="h-3 w-3 text-accent" />
                    <span>Online Cloud AI</span>
                  </span>
                </div>
              </div>

              {/* Mobile Platforms Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full">
                {/* Android Card */}
                <div
                  className={`flex flex-col justify-between rounded-2xl border p-6 sm:p-8 transition-all ${
                    detectedPlatform === "android"
                      ? "border-accent bg-accent/5 ring-2 ring-accent/20 shadow-md"
                      : "border-border/80 bg-background/60 hover:border-accent/40 hover:bg-card"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-500 border border-emerald-500/25">
                        <Smartphone className="h-7 w-7" />
                      </div>
                      <span className="rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30 px-3 py-1 text-xs font-extrabold uppercase">
                        Coming Soon
                      </span>
                    </div>

                    <h3 className="font-display text-xl font-bold text-foreground">Android App</h3>
                    <p className="text-xs sm:text-sm text-muted-foreground font-medium mt-1.5 leading-relaxed">
                      Instant photo background removal straight from your camera roll. Create transparent stickers and share to WhatsApp or Instagram stories in one tap.
                    </p>

                    <div className="mt-5 space-y-2.5 rounded-xl bg-muted/40 p-4 border border-border/60 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground font-semibold">Platform</span>
                        <span className="font-bold text-foreground">Android 9.0+</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground font-semibold">Processing Mode</span>
                        <span className="font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                          <Cloud className="h-3.5 w-3.5" />
                          <span>High-Speed Cloud AI</span>
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground font-semibold">Store Status</span>
                        <span className="font-bold text-amber-600 dark:text-amber-400">Google Play Store • Coming Soon</span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 pt-4 border-t border-border/50">
                    <button
                      type="button"
                      onClick={() => handleNotifyAction("android", "Android App")}
                      className="w-full flex items-center justify-center gap-2 rounded-xl bg-accent py-3 text-xs font-extrabold text-white hover:opacity-90 active:scale-98 transition-all cursor-pointer shadow-sm"
                    >
                      <Bell className="h-4 w-4" />
                      <span>Notify Me On Google Play Launch</span>
                    </button>
                  </div>
                </div>

                {/* iOS Card */}
                <div
                  className={`flex flex-col justify-between rounded-2xl border p-6 sm:p-8 transition-all ${
                    detectedPlatform === "ios"
                      ? "border-accent bg-accent/5 ring-2 ring-accent/20 shadow-md"
                      : "border-border/80 bg-background/60 hover:border-accent/40 hover:bg-card"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-zinc-500/10 text-foreground border border-foreground/20">
                        <Apple className="h-7 w-7" />
                      </div>
                      <span className="rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30 px-3 py-1 text-xs font-extrabold uppercase">
                        Coming Soon
                      </span>
                    </div>

                    <h3 className="font-display text-xl font-bold text-foreground">iOS App (iPhone & iPad)</h3>
                    <p className="text-xs sm:text-sm text-muted-foreground font-medium mt-1.5 leading-relaxed">
                      Deeply integrated with iOS Photos, Share Sheet, and Shortcuts. Remove backgrounds instantly with online AI processing.
                    </p>

                    <div className="mt-5 space-y-2.5 rounded-xl bg-muted/40 p-4 border border-border/60 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground font-semibold">Platform</span>
                        <span className="font-bold text-foreground">iOS 16.0+ & iPadOS</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground font-semibold">Processing Mode</span>
                        <span className="font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                          <Cloud className="h-3.5 w-3.5" />
                          <span>High-Speed Cloud AI</span>
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground font-semibold">Store Status</span>
                        <span className="font-bold text-amber-600 dark:text-amber-400">Apple App Store • Coming Soon</span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 pt-4 border-t border-border/50">
                    <button
                      type="button"
                      onClick={() => handleNotifyAction("ios", "iOS App")}
                      className="w-full flex items-center justify-center gap-2 rounded-xl bg-accent py-3 text-xs font-extrabold text-white hover:opacity-90 active:scale-98 transition-all cursor-pointer shadow-sm"
                    >
                      <Bell className="h-4 w-4" />
                      <span>Notify Me On App Store Launch</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
              </motion.div>
            )}

            {/* ==================== TAB 2: TOOLS (Dedicated PDF Tools & JPG Tools for Windows & Mobile) ==================== */}
            {activeDownloadTab === "tools" && (
              <motion.div
                key="tab-tools"
                initial={{ opacity: 0, y: 16, scale: 0.99 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10, scale: 0.99 }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                className="space-y-10"
              >
                {/* 2A. PDF TOOLS — Dedicated Windows & Mobile Software */}
                <div className="rounded-3xl border border-border/80 bg-gradient-to-b from-card/90 to-card/50 p-6 sm:p-10 shadow-xl backdrop-blur-md w-full">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border/60 pb-6 mb-8">
                    <div>
                      <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-accent mb-1.5">
                        <FileText className="h-4 w-4" />
                        <span>Dedicated Utility App</span>
                      </div>
                      <h2 className="font-display text-2xl sm:text-3xl font-black text-foreground">
                        PDF Tools — Windows &amp; Mobile
                      </h2>
                      <p className="text-xs sm:text-sm text-muted-foreground font-medium mt-1">
                        All-in-one dedicated PDF software for Merge, Split, Compress, Crop, Rotate, Watermark, Sign, and Fillable Forms.
                      </p>
                    </div>
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <Link
                        to="/pdf-tools"
                        className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background hover:border-accent px-3.5 py-1.5 text-xs font-bold text-foreground transition-colors"
                      >
                        <span>Use Online Now</span>
                        <ArrowRight className="h-3.5 w-3.5 text-accent" />
                      </Link>
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30 px-3.5 py-1 text-xs font-bold">
                        <Clock className="h-3.5 w-3.5" />
                        <span>Coming Soon</span>
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full">
                    {/* PDF Tools — Windows */}
                    <div className="flex flex-col justify-between rounded-2xl border border-border/80 bg-background/60 hover:border-accent/50 hover:bg-card p-6 sm:p-7 transition-all">
                      <div>
                        <div className="flex items-start justify-between gap-2 mb-4">
                          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#ff5500]/10 text-[#ff5500] border border-[#ff5500]/25">
                            <Monitor className="h-6 w-6" />
                          </div>
                          <span className="rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider">
                            Windows Dedicated
                          </span>
                        </div>
                        <h3 className="font-display text-xl font-bold text-foreground">
                          bg. PDF Tools for Windows
                        </h3>
                        <p className="text-xs sm:text-sm text-muted-foreground font-medium mt-1.5 leading-relaxed">
                          Native Windows 10 &amp; 11 desktop suite built for heavy bulk PDF workflows with zero file-size bottlenecks.
                        </p>
                        <ul className="mt-4 space-y-2 text-xs font-semibold text-muted-foreground">
                          <li className="flex items-center gap-2">
                            <Check className="h-3.5 w-3.5 text-accent" />
                            <span>Bulk Merge, Split, Crop, Rotate &amp; Watermark PDFs</span>
                          </li>
                          <li className="flex items-center gap-2">
                            <Check className="h-3.5 w-3.5 text-accent" />
                            <span>Target-KB PDF Compression &amp; E-Invoice Studio</span>
                          </li>
                          <li className="flex items-center gap-2">
                            <Check className="h-3.5 w-3.5 text-accent" />
                            <span>Windows Right-Click Context Menu &amp; Folder Drop</span>
                          </li>
                        </ul>
                      </div>
                      <div className="mt-6 pt-4 border-t border-border/50">
                        <button
                          type="button"
                          onClick={() => handleNotifyAction("pdf-windows", "PDF Tools for Windows")}
                          className="w-full flex items-center justify-center gap-2 rounded-xl bg-accent py-2.5 text-xs font-extrabold text-white hover:opacity-90 active:scale-98 transition-all cursor-pointer shadow-sm"
                        >
                          <Bell className="h-3.5 w-3.5" />
                          <span>Notify Me — Windows PDF App</span>
                        </button>
                      </div>
                    </div>

                    {/* PDF Tools — Mobile (Android & iOS) */}
                    <div className="flex flex-col justify-between rounded-2xl border border-border/80 bg-background/60 hover:border-accent/50 hover:bg-card p-6 sm:p-7 transition-all">
                      <div>
                        <div className="flex items-start justify-between gap-2 mb-4">
                          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-500 border border-emerald-500/25">
                            <Smartphone className="h-6 w-6" />
                          </div>
                          <span className="rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider">
                            Android &amp; iOS
                          </span>
                        </div>
                        <h3 className="font-display text-xl font-bold text-foreground">
                          bg. PDF Tools for Mobile
                        </h3>
                        <p className="text-xs sm:text-sm text-muted-foreground font-medium mt-1.5 leading-relaxed">
                          Pocket PDF toolkit for Android &amp; iOS. Sign contracts, compress attachments, crop pages, and share instantly.
                        </p>
                        <ul className="mt-4 space-y-2 text-xs font-semibold text-muted-foreground">
                          <li className="flex items-center gap-2">
                            <Check className="h-3.5 w-3.5 text-accent" />
                            <span>Touch-friendly Sign, Crop, Rotate &amp; Watermark PDF</span>
                          </li>
                          <li className="flex items-center gap-2">
                            <Check className="h-3.5 w-3.5 text-accent" />
                            <span>Compress PDFs to exact KB for mobile form uploads</span>
                          </li>
                          <li className="flex items-center gap-2">
                            <Check className="h-3.5 w-3.5 text-accent" />
                            <span>Direct WhatsApp, Mail &amp; Files app Share Sheet</span>
                          </li>
                        </ul>
                      </div>
                      <div className="mt-6 pt-4 border-t border-border/50">
                        <button
                          type="button"
                          onClick={() => handleNotifyAction("pdf-mobile", "PDF Tools for Mobile")}
                          className="w-full flex items-center justify-center gap-2 rounded-xl bg-accent py-2.5 text-xs font-extrabold text-white hover:opacity-90 active:scale-98 transition-all cursor-pointer shadow-sm"
                        >
                          <Bell className="h-3.5 w-3.5" />
                          <span>Notify Me — Mobile PDF App</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 2B. JPG TOOLS — Dedicated Windows & Mobile Software */}
                <div className="rounded-3xl border border-border/80 bg-gradient-to-b from-card/90 to-card/50 p-6 sm:p-10 shadow-xl backdrop-blur-md w-full">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border/60 pb-6 mb-8">
                    <div>
                      <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-accent mb-1.5">
                        <ImageIcon className="h-4 w-4" />
                        <span>Dedicated Image Utility App</span>
                      </div>
                      <h2 className="font-display text-2xl sm:text-3xl font-black text-foreground">
                        JPG Tools — Windows &amp; Mobile
                      </h2>
                      <p className="text-xs sm:text-sm text-muted-foreground font-medium mt-1">
                        Dedicated high-speed JPG &amp; image utility suite for Batch Compression, Resizing, Cropping, Format Conversion, and Watermarking.
                      </p>
                    </div>
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <Link
                        to="/image-tools"
                        className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background hover:border-accent px-3.5 py-1.5 text-xs font-bold text-foreground transition-colors"
                      >
                        <span>Use Online Now</span>
                        <ArrowRight className="h-3.5 w-3.5 text-accent" />
                      </Link>
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30 px-3.5 py-1 text-xs font-bold">
                        <Clock className="h-3.5 w-3.5" />
                        <span>Coming Soon</span>
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full">
                    {/* JPG Tools — Windows */}
                    <div className="flex flex-col justify-between rounded-2xl border border-border/80 bg-background/60 hover:border-accent/50 hover:bg-card p-6 sm:p-7 transition-all">
                      <div>
                        <div className="flex items-start justify-between gap-2 mb-4">
                          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-500/10 text-sky-500 border border-sky-500/25">
                            <Monitor className="h-6 w-6" />
                          </div>
                          <span className="rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider">
                            Windows Dedicated
                          </span>
                        </div>
                        <h3 className="font-display text-xl font-bold text-foreground">
                          bg. JPG Tools for Windows
                        </h3>
                        <p className="text-xs sm:text-sm text-muted-foreground font-medium mt-1.5 leading-relaxed">
                          Ultra-fast desktop JPG &amp; photo batch processor for photographers, e-commerce sellers, and studios on Windows 10/11.
                        </p>
                        <ul className="mt-4 space-y-2 text-xs font-semibold text-muted-foreground">
                          <li className="flex items-center gap-2">
                            <Check className="h-3.5 w-3.5 text-accent" />
                            <span>Batch Convert PNG, WEBP, HEIC &amp; AVIF to Crisp JPG</span>
                          </li>
                          <li className="flex items-center gap-2">
                            <Check className="h-3.5 w-3.5 text-accent" />
                            <span>Precision Target-KB Compressor, Resize &amp; Crop Presets</span>
                          </li>
                          <li className="flex items-center gap-2">
                            <Check className="h-3.5 w-3.5 text-accent" />
                            <span>Bulk Folder Watermarking &amp; EXIF Metadata Cleaner</span>
                          </li>
                        </ul>
                      </div>
                      <div className="mt-6 pt-4 border-t border-border/50">
                        <button
                          type="button"
                          onClick={() => handleNotifyAction("jpg-windows", "JPG Tools for Windows")}
                          className="w-full flex items-center justify-center gap-2 rounded-xl bg-accent py-2.5 text-xs font-extrabold text-white hover:opacity-90 active:scale-98 transition-all cursor-pointer shadow-sm"
                        >
                          <Bell className="h-3.5 w-3.5" />
                          <span>Notify Me — Windows JPG App</span>
                        </button>
                      </div>
                    </div>

                    {/* JPG Tools — Mobile (Android & iOS) */}
                    <div className="flex flex-col justify-between rounded-2xl border border-border/80 bg-background/60 hover:border-accent/50 hover:bg-card p-6 sm:p-7 transition-all">
                      <div>
                        <div className="flex items-start justify-between gap-2 mb-4">
                          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-500/10 text-violet-500 border border-violet-500/25">
                            <Smartphone className="h-6 w-6" />
                          </div>
                          <span className="rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider">
                            Android &amp; iOS
                          </span>
                        </div>
                        <h3 className="font-display text-xl font-bold text-foreground">
                          bg. JPG Tools for Mobile
                        </h3>
                        <p className="text-xs sm:text-sm text-muted-foreground font-medium mt-1.5 leading-relaxed">
                          Compress, resize, crop, and convert camera photos to exact JPG dimensions right on your Android or iPhone.
                        </p>
                        <ul className="mt-4 space-y-2 text-xs font-semibold text-muted-foreground">
                          <li className="flex items-center gap-2">
                            <Check className="h-3.5 w-3.5 text-accent" />
                            <span>Instant 20KB / 50KB / 100KB Photo Size Compressor</span>
                          </li>
                          <li className="flex items-center gap-2">
                            <Check className="h-3.5 w-3.5 text-accent" />
                            <span>HEIC &amp; WEBP to JPG Converter directly from Gallery</span>
                          </li>
                          <li className="flex items-center gap-2">
                            <Check className="h-3.5 w-3.5 text-accent" />
                            <span>Batch Rotate, Aspect-Ratio Crop &amp; Logo Watermark</span>
                          </li>
                        </ul>
                      </div>
                      <div className="mt-6 pt-4 border-t border-border/50">
                        <button
                          type="button"
                          onClick={() => handleNotifyAction("jpg-mobile", "JPG Tools for Mobile")}
                          className="w-full flex items-center justify-center gap-2 rounded-xl bg-accent py-2.5 text-xs font-extrabold text-white hover:opacity-90 active:scale-98 transition-all cursor-pointer shadow-sm"
                        >
                          <Bell className="h-3.5 w-3.5" />
                          <span>Notify Me — Mobile JPG App</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {/* ==================== TAB 3: BROWSER (Extension Tools) ==================== */}
            {activeDownloadTab === "browser" && (
              <motion.div
                key="tab-browser"
                initial={{ opacity: 0, y: 16, scale: 0.99 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10, scale: 0.99 }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                className="space-y-10"
              >
            {/* 3. Chrome Extension Section */}
            <div className="rounded-3xl border border-border/80 bg-gradient-to-b from-card/90 to-card/50 p-6 sm:p-10 shadow-xl backdrop-blur-md w-full">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border/60 pb-6 mb-8">
                <div>
                  <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-accent mb-1.5">
                    <Chrome className="h-4 w-4" />
                    <span>Browser Extension</span>
                  </div>
                  <h2 className="font-display text-2xl sm:text-3xl font-black text-foreground">
                    bg.tools for Google Chrome
                  </h2>
                  <p className="text-xs sm:text-sm text-muted-foreground font-medium mt-1">
                    Remove backgrounds from any image on any webpage in a single right-click. Also works on Edge, Brave, and Opera.
                  </p>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30 px-3.5 py-1 text-xs font-bold">
                    <Clock className="h-3.5 w-3.5" />
                    <span>Coming Soon</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-xs font-semibold text-muted-foreground border border-border">
                    <Chrome className="h-3.5 w-3.5 text-amber-500" />
                    <span>Chrome Web Store</span>
                  </span>
                </div>
              </div>

              {/* Chrome Extension Showcase Card */}
              <div className="rounded-2xl border border-border/80 bg-background/60 p-6 sm:p-8 w-full flex flex-col lg:flex-row items-center justify-between gap-8">
                <div className="flex-1 space-y-5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-500 border border-amber-500/25 shrink-0">
                      <Chrome className="h-8 w-8" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-display text-xl font-bold text-foreground">
                          1-Click Browser Image Cutout
                        </h3>
                        <span className="rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30 px-2.5 py-0.5 text-[10px] font-black uppercase">
                          Coming Soon
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground font-medium mt-0.5">
                        Compatible with Google Chrome, Microsoft Edge, Brave, Opera & Vivaldi.
                      </p>
                    </div>
                  </div>

                  {/* Feature Highlights Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
                    <div className="rounded-xl border border-border/60 bg-muted/30 p-3.5 space-y-1">
                      <div className="flex items-center gap-2 font-bold text-xs text-foreground">
                        <MousePointerClick className="h-4 w-4 text-accent" />
                        <span>Right-Click Any Web Image</span>
                      </div>
                      <p className="text-[11px] text-muted-foreground leading-relaxed">
                        Found an image on Amazon, Shopify, or Pinterest? Just right-click and remove background without saving to disk.
                      </p>
                    </div>

                    <div className="rounded-xl border border-border/60 bg-muted/30 p-3.5 space-y-1">
                      <div className="flex items-center gap-2 font-bold text-xs text-foreground">
                        <Copy className="h-4 w-4 text-emerald-500" />
                        <span>Clipboard Paste (Ctrl+V)</span>
                      </div>
                      <p className="text-[11px] text-muted-foreground leading-relaxed">
                        Take a screenshot or copy an image anywhere, click the extension icon, and paste to remove background instantly.
                      </p>
                    </div>

                    <div className="rounded-xl border border-border/60 bg-muted/30 p-3.5 space-y-1">
                      <div className="flex items-center gap-2 font-bold text-xs text-foreground">
                        <Layers className="h-4 w-4 text-violet-500" />
                        <span>Floating Mini-Studio</span>
                      </div>
                      <p className="text-[11px] text-muted-foreground leading-relaxed">
                        Preview before/after, adjust edge sharpness, and download crisp transparent PNGs right from your browser toolbar.
                      </p>
                    </div>

                    <div className="rounded-xl border border-border/60 bg-muted/30 p-3.5 space-y-1">
                      <div className="flex items-center gap-2 font-bold text-xs text-foreground">
                        <Cloud className="h-4 w-4 text-sky-500" />
                        <span>Live Account Credit Sync</span>
                      </div>
                      <p className="text-[11px] text-muted-foreground leading-relaxed">
                        Automatically logged in to your bg.tools account with your 10 free daily tokens and subscription credits.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Right Call To Action Box */}
                <div className="w-full lg:w-80 shrink-0 rounded-2xl border border-amber-500/30 bg-amber-500/5 p-6 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                      Release Pipeline
                    </span>
                    <h4 className="font-display text-base font-bold text-foreground">
                      Chrome Web Store Submission
                    </h4>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      Built with modern Chrome Manifest V3 for fast load, minimal memory consumption, and zero tracking.
                    </p>
                  </div>

                  <div className="space-y-2 pt-2 border-t border-border/50">
                    <button
                      type="button"
                      onClick={() => handleNotifyAction("chrome", "Chrome Extension")}
                      className="w-full flex items-center justify-center gap-2 rounded-xl bg-accent py-3 text-xs font-extrabold text-white hover:opacity-90 active:scale-98 transition-all cursor-pointer shadow-sm"
                    >
                      <Bell className="h-4 w-4" />
                      <span>Notify Me On Extension Launch</span>
                    </button>
                    <p className="text-center text-[10px] text-muted-foreground font-medium">
                      Free to install • Chromium compatible
                    </p>
                  </div>
                </div>
              </div>
            </div>

                {/* Additional Browser Extension Tools Grid */}
                <div className="rounded-3xl border border-border/80 bg-gradient-to-b from-card/90 to-card/50 p-6 sm:p-10 shadow-xl backdrop-blur-md w-full">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border/60 pb-6 mb-8">
                    <div>
                      <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-accent mb-1.5">
                        <Globe className="h-4 w-4" />
                        <span>Browser Extension Suite</span>
                      </div>
                      <h2 className="font-display text-2xl sm:text-3xl font-black text-foreground">
                        All-in-One Browser Extension Tools
                      </h2>
                      <p className="text-xs sm:text-sm text-muted-foreground font-medium mt-1">
                        Quick-access extensions for Chrome, Edge, Brave, Opera &amp; Firefox — process images and PDFs without switching tabs.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full">
                    <div className="flex flex-col justify-between rounded-2xl border border-border/80 bg-background/60 hover:border-accent/40 hover:bg-card p-6 transition-all">
                      <div>
                        <div className="flex items-center justify-between mb-4">
                          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#ff5500]/10 text-[#ff5500] border border-[#ff5500]/25">
                            <Sparkles className="h-5 w-5" />
                          </div>
                          <span className="rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30 px-2.5 py-0.5 text-[10px] font-black uppercase">
                            Coming Soon
                          </span>
                        </div>
                        <h3 className="font-display text-lg font-bold text-foreground">
                          BG Remover Extension
                        </h3>
                        <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
                          Right-click any image across e-commerce stores, design boards, or social feeds to remove backgrounds in one click.
                        </p>
                      </div>
                      <div className="mt-5 pt-4 border-t border-border/50">
                        <button
                          type="button"
                          onClick={() => handleNotifyAction("chrome", "BG Remover Extension")}
                          className="w-full flex items-center justify-center gap-2 rounded-xl border border-border bg-card hover:border-accent hover:text-accent py-2 text-xs font-extrabold transition-all cursor-pointer"
                        >
                          <Bell className="h-3.5 w-3.5" />
                          <span>Notify Me</span>
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-col justify-between rounded-2xl border border-border/80 bg-background/60 hover:border-accent/40 hover:bg-card p-6 transition-all">
                      <div>
                        <div className="flex items-center justify-between mb-4">
                          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-500 border border-emerald-500/25">
                            <FileText className="h-5 w-5" />
                          </div>
                          <span className="rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30 px-2.5 py-0.5 text-[10px] font-black uppercase">
                            Coming Soon
                          </span>
                        </div>
                        <h3 className="font-display text-lg font-bold text-foreground">
                          PDF Quick-Tools Extension
                        </h3>
                        <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
                          Open any web PDF directly into Compress, Crop, Rotate, Sign, or Watermark studio from a single toolbar button.
                        </p>
                      </div>
                      <div className="mt-5 pt-4 border-t border-border/50">
                        <button
                          type="button"
                          onClick={() => handleNotifyAction("chrome", "PDF Quick-Tools Extension")}
                          className="w-full flex items-center justify-center gap-2 rounded-xl border border-border bg-card hover:border-accent hover:text-accent py-2 text-xs font-extrabold transition-all cursor-pointer"
                        >
                          <Bell className="h-3.5 w-3.5" />
                          <span>Notify Me</span>
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-col justify-between rounded-2xl border border-border/80 bg-background/60 hover:border-accent/40 hover:bg-card p-6 transition-all">
                      <div>
                        <div className="flex items-center justify-between mb-4">
                          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sky-500/10 text-sky-500 border border-sky-500/25">
                            <ImageIcon className="h-5 w-5" />
                          </div>
                          <span className="rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30 px-2.5 py-0.5 text-[10px] font-black uppercase">
                            Coming Soon
                          </span>
                        </div>
                        <h3 className="font-display text-lg font-bold text-foreground">
                          Save Image as JPG / PNG
                        </h3>
                        <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
                          Right-click any WebP or AVIF web image to instantly download it as a clean compressed JPG or lossless PNG.
                        </p>
                      </div>
                      <div className="mt-5 pt-4 border-t border-border/50">
                        <button
                          type="button"
                          onClick={() => handleNotifyAction("chrome", "Save Image as JPG / PNG Extension")}
                          className="w-full flex items-center justify-center gap-2 rounded-xl border border-border bg-card hover:border-accent hover:text-accent py-2 text-xs font-extrabold transition-all cursor-pointer"
                        >
                          <Bell className="h-3.5 w-3.5" />
                          <span>Notify Me</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
            </AnimatePresence>

            {/* 4. Online Cloud AI Superpowers */}
            <div className="rounded-3xl border border-border/80 bg-card/60 p-6 sm:p-10 backdrop-blur-md w-full">
              <div className="text-center max-w-2xl mx-auto mb-10">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-accent mb-2">
                  <Zap className="h-3.5 w-3.5" />
                  <span>Cloud Power</span>
                </span>
                <h2 className="font-display text-2xl sm:text-3xl font-black text-foreground">
                  Why use bg.tools online native apps & extension?
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 w-full">
                <div className="rounded-2xl border border-border/70 bg-background/50 p-5 space-y-2.5 hover:border-accent/40 transition-colors">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/15 text-accent font-bold">
                    <Cloud className="h-5 w-5" />
                  </div>
                  <h4 className="font-bold text-sm text-foreground">High-Speed Online Cloud AI</h4>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Zero battery drain or heavy CPU heating. All complex neural network cutouts are calculated on our cloud GPU clusters in seconds.
                  </p>
                </div>

                <div className="rounded-2xl border border-border/70 bg-background/50 p-5 space-y-2.5 hover:border-accent/40 transition-colors">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-500 font-bold">
                    <FolderDown className="h-5 w-5" />
                  </div>
                  <h4 className="font-bold text-sm text-foreground">Fast Batch Processing</h4>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Queue multiple e-commerce images at once with parallel cloud server workers and download transparent PNG results instantly.
                  </p>
                </div>

                <div className="rounded-2xl border border-border/70 bg-background/50 p-5 space-y-2.5 hover:border-accent/40 transition-colors">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/15 text-violet-500 font-bold">
                    <Zap className="h-5 w-5" />
                  </div>
                  <h4 className="font-bold text-sm text-foreground">Real-Time Account Sync</h4>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Your daily free tokens, paid packages, and custom preferences automatically sync in real-time across Web, Desktop, Mobile, and Extension.
                  </p>
                </div>

                <div className="rounded-2xl border border-border/70 bg-background/50 p-5 space-y-2.5 hover:border-accent/40 transition-colors">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/15 text-sky-500 font-bold">
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                  <h4 className="font-bold text-sm text-foreground">Zero-Retention Privacy</h4>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    All images processed through our online cloud are transmitted over encrypted TLS and automatically purged immediately after download.
                  </p>
                </div>
              </div>
            </div>

            {/* 5. System Requirements Tabs */}
            <div className="rounded-3xl border border-border/80 bg-card/60 p-6 sm:p-10 backdrop-blur-md w-full">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/60 pb-6 mb-6">
                <div>
                  <h3 className="font-display text-xl font-bold text-foreground">System Specifications</h3>
                  <p className="text-xs text-muted-foreground font-medium mt-0.5">
                    Recommended requirements for using bg.tools apps and extensions.
                  </p>
                </div>

                {/* Tabs */}
                <div className="flex flex-wrap gap-1.5 p-1 rounded-2xl bg-muted/50 border border-border/60 text-xs font-bold">
                  {(["windows", "mac", "linux", "android", "ios", "chrome"] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setActiveReqTab(tab)}
                      className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer capitalize ${
                        activeReqTab === tab
                          ? "bg-foreground text-background shadow-xs font-black"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {tab === "chrome" ? "Chrome Extension" : tab}
                    </button>
                  ))}
                </div>
              </div>

              {/* Specs Table */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 w-full">
                <div className="rounded-xl border border-border/60 bg-muted/20 p-4">
                  <span className="block text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                    Operating System / Browser
                  </span>
                  <span className="mt-1 block text-xs font-bold text-foreground">
                    {SYSTEM_REQS[activeReqTab].os}
                  </span>
                </div>
                <div className="rounded-xl border border-border/60 bg-muted/20 p-4">
                  <span className="block text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                    System RAM / Memory
                  </span>
                  <span className="mt-1 block text-xs font-bold text-foreground">
                    {SYSTEM_REQS[activeReqTab].ram}
                  </span>
                </div>
                <div className="rounded-xl border border-border/60 bg-muted/20 p-4">
                  <span className="block text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                    Network Connection
                  </span>
                  <span className="mt-1 block text-xs font-bold text-foreground">
                    {SYSTEM_REQS[activeReqTab].connection}
                  </span>
                </div>
                <div className="rounded-xl border border-border/60 bg-muted/20 p-4">
                  <span className="block text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                    Disk Storage
                  </span>
                  <span className="mt-1 block text-xs font-bold text-foreground">
                    {SYSTEM_REQS[activeReqTab].storage}
                  </span>
                </div>
              </div>
            </div>

            {/* 6. Early Access / Launch Notification Form */}
            <div id="notify-form" className="rounded-3xl border border-amber-500/40 bg-gradient-to-r from-amber-500/10 via-card/80 to-accent/5 p-8 sm:p-12 shadow-lg w-full">
              <div className="max-w-2xl mx-auto text-center">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 px-3.5 py-1 text-xs font-bold text-amber-700 dark:text-amber-400 border border-amber-500/30 mb-3">
                  <Clock className="h-3.5 w-3.5" />
                  <span>Launch Waitlist</span>
                </span>
                <h3 className="font-display text-2xl sm:text-3xl font-black text-foreground">
                  Get notified when apps & extensions go live
                </h3>
                <p className="mt-2 text-xs sm:text-sm text-muted-foreground font-medium">
                  Be the first to get access when our Desktop apps, Mobile apps, or Chrome Extension launch. Free daily tokens included on launch day!
                </p>

                {subscribed ? (
                  <div className="mt-6 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 p-4 text-emerald-700 dark:text-emerald-400 font-bold text-xs flex items-center justify-center gap-2">
                    <Check className="h-4 w-4" />
                    <span>You're on the priority waitlist! We will alert you the moment the release is ready.</span>
                  </div>
                ) : (
                  <form onSubmit={handleNotifySubmit} className="mt-6 flex flex-col sm:flex-row gap-3">
                    <CustomPlatformSelect
                      value={selectedNotifyOs}
                      onChange={(val) => setSelectedNotifyOs(val)}
                    />
                    <input
                      type="email"
                      value={emailNotify}
                      onChange={(e) => setEmailNotify(e.target.value)}
                      placeholder="Enter your email address..."
                      className="flex-1 rounded-2xl border border-border bg-background px-4 py-3 text-xs text-foreground placeholder:text-muted-foreground focus:border-accent focus:outline-none transition-colors"
                      required
                    />
                    <button
                      type="submit"
                      className="rounded-2xl bg-accent px-6 py-3 text-xs font-extrabold text-white hover:opacity-90 active:scale-98 transition-all cursor-pointer shadow-md flex items-center justify-center gap-2"
                    >
                      <span>Join Waitlist</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </form>
                )}
              </div>
            </div>

            {/* 7. Download FAQs */}
            <div className="rounded-3xl border border-border/80 bg-card/60 p-6 sm:p-10 backdrop-blur-md w-full">
              <div className="text-center max-w-xl mx-auto mb-8">
                <h3 className="font-display text-2xl font-bold text-foreground">
                  Frequently Asked Questions
                </h3>
                <p className="text-xs text-muted-foreground font-medium mt-1">
                  Everything you need to know about upcoming bg.tools apps and extensions.
                </p>
              </div>

              <div className="max-w-4xl mx-auto space-y-3">
                {FAQS.map((faq, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div
                      key={faq.q}
                      className="rounded-2xl border border-border/70 bg-background/50 overflow-hidden transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                        className="w-full flex items-center justify-between p-4 sm:p-5 text-left text-xs sm:text-sm font-bold text-foreground hover:text-accent transition-colors cursor-pointer"
                      >
                        <span>{faq.q}</span>
                        <ChevronDown
                          className={`h-4 w-4 text-muted-foreground shrink-0 transition-transform duration-200 ${
                            isOpen ? "rotate-180 text-accent" : ""
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <div className="px-4 sm:px-5 pb-5 text-xs text-muted-foreground font-medium leading-relaxed border-t border-border/40 pt-3">
                          {faq.a}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        </main>
      </div>

      <SiteFooter />
    </div>
  );
}
