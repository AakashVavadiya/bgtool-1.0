import { useState, useEffect } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { motion, AnimatePresence } from "motion/react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { toast } from "sonner";
import {
  Monitor,
  Smartphone,
  Chrome,
  Zap,
  FolderDown,
  Cloud,
  Bell,
  ArrowRight,
  ChevronDown,
  Check,
  Clock,
  ShieldCheck,
  MousePointerClick,
  Copy,
  Layers,
  Wrench,
  FileText,
  Image as ImageIcon,
  Globe,
  Sparkles,
  Download,
  Cpu,
  HardDrive,
  MemoryStick,
  Wifi,
  CheckCircle2,
  Lock,
} from "lucide-react";

import { buildPageMeta, buildBreadcrumbsSchema, buildFaqSchema, SITE_URL } from "@/lib/seo";
import { buildPricingOffersJsonLd } from "@/lib/pricing-config";
import { DESKTOP_WINDOWS_RELEASES, type DesktopReleaseEntry } from "@/lib/desktop-releases";

export const Route = createFileRoute("/download")({
  head: () => {
    const softwareSchema = {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: "Bg. Images & Bg. PDF — Windows Desktop Apps by bg.tools",
      softwareVersion: "1.0.0",
      url: `${SITE_URL}/download`,
      operatingSystem: "Windows 10, Windows 11 (64-bit x64)",
      applicationCategory: "MultimediaApplication",
      offers: buildPricingOffersJsonLd(),
    };

    const faqSchema = buildFaqSchema(FAQS);

    return buildPageMeta({
      title: "Download Bg. Images & Bg. PDF for Windows | bg.tools",
      description:
        "Download official Bg. Images and Bg. PDF Windows 10/11 (64-bit) installers with SHA-256 verification and system requirements, or use bg.tools online.",
      path: "/download",
      jsonLd: [
        buildBreadcrumbsSchema([
          { name: "Home", path: "/" },
          { name: "Download", path: "/download" },
        ]),
        softwareSchema,
        ...(faqSchema ? [faqSchema] : []),
      ],
    });
  },
  component: DownloadPage,
});

type CorePlatform = "windows" | "mac" | "linux" | "android" | "ios" | "chrome";
type ReqSpecTab = "bg-images" | "bg-pdf" | "android" | "ios" | "chrome";
type DownloadTab = "tools" | "browser";

interface DetailedSystemReq {
  title: string;
  subtitle: string;
  os: string;
  architecture: string;
  processor: string;
  ram: string;
  storage: string;
  display: string;
  installer: string;
  connection: string;
}

const SYSTEM_REQS: Record<ReqSpecTab, DetailedSystemReq> = {
  "bg-images": {
    title: "Bg. Images — Windows Desktop (v1.0.0)",
    subtitle: "Standalone Windows photo viewer, editor, brush studio, format converter & AI background remover.",
    os: DESKTOP_WINDOWS_RELEASES["bg-images"].requirements.os,
    architecture: DESKTOP_WINDOWS_RELEASES["bg-images"].requirements.architecture,
    processor: DESKTOP_WINDOWS_RELEASES["bg-images"].requirements.processor,
    ram: DESKTOP_WINDOWS_RELEASES["bg-images"].requirements.memory,
    storage: DESKTOP_WINDOWS_RELEASES["bg-images"].requirements.storage,
    display: DESKTOP_WINDOWS_RELEASES["bg-images"].requirements.display,
    installer: DESKTOP_WINDOWS_RELEASES["bg-images"].requirements.installerType,
    connection: DESKTOP_WINDOWS_RELEASES["bg-images"].requirements.network,
  },
  "bg-pdf": {
    title: "Bg. PDF — Windows Desktop (v1.0.0)",
    subtitle: "Standalone Windows PDF reader, 16-tool editor, signer, organizer & document converter.",
    os: DESKTOP_WINDOWS_RELEASES["bg-pdf"].requirements.os,
    architecture: DESKTOP_WINDOWS_RELEASES["bg-pdf"].requirements.architecture,
    processor: DESKTOP_WINDOWS_RELEASES["bg-pdf"].requirements.processor,
    ram: DESKTOP_WINDOWS_RELEASES["bg-pdf"].requirements.memory,
    storage: DESKTOP_WINDOWS_RELEASES["bg-pdf"].requirements.storage,
    display: DESKTOP_WINDOWS_RELEASES["bg-pdf"].requirements.display,
    installer: DESKTOP_WINDOWS_RELEASES["bg-pdf"].requirements.installerType,
    connection: DESKTOP_WINDOWS_RELEASES["bg-pdf"].requirements.network,
  },
  android: {
    title: "Mobile Tool Apps — Android (Coming Soon)",
    subtitle: "Dedicated PDF and Image utility apps planned for Android phones and tablets.",
    os: "Android 9.0 (Pie) or newer with Google Play Services",
    architecture: "ARM64 (arm64-v8a)",
    processor: "64-bit mobile SoC",
    ram: "3 GB RAM minimum",
    storage: "40 MB free space",
    display: "Phone or Tablet screen",
    installer: "Google Play Store package",
    connection: "4G / 5G / WiFi internet access for cloud AI tools",
  },
  ios: {
    title: "Mobile Tool Apps — iOS & iPadOS (Coming Soon)",
    subtitle: "Dedicated PDF and Image utility apps planned for iPhone and iPad.",
    os: "iOS 16.0 or iPadOS 16.0 or newer",
    architecture: "Apple 64-bit ARM",
    processor: "Apple A13 Bionic or newer",
    ram: "iPhone 11 or later / iPad (9th gen) or later",
    storage: "45 MB free space",
    display: "iPhone or iPad display",
    installer: "Apple App Store package",
    connection: "4G / 5G / WiFi internet access for cloud AI tools",
  },
  chrome: {
    title: "Browser Extension Tools (Coming Soon)",
    subtitle: "Manifest V3 Chromium extensions for quick background removal, PDF actions, and image conversion.",
    os: "Google Chrome, Microsoft Edge, Brave, Opera, Vivaldi (Manifest V3)",
    architecture: "Any desktop OS running a Chromium browser",
    processor: "Any modern 64-bit desktop CPU",
    ram: "2 GB RAM minimum",
    storage: "< 5 MB extension footprint",
    display: "Any desktop viewport",
    installer: "Chrome Web Store extension",
    connection: "Broadband / WiFi connection for cloud AI sync",
  },
};

const FAQS = [
  {
    q: "Are the Bg. Images and Bg. PDF Windows installers safe to download and verify?",
    a: "Yes. Both official installers (BG-Images-Setup-1.0.0.exe and BG-PDF-Setup-1.0.0.exe) are served directly over HTTPS from bg.tools with published SHA-256 checksums. You can verify the downloaded file in Windows PowerShell using Get-FileHash before running the per-user setup.",
  },
  {
    q: "What Windows versions are compatible with Bg. Images and Bg. PDF?",
    a: "Both desktop applications require 64-bit (x64) Windows 10 (version 1903 or newer) or Windows 11, a 64-bit dual-core processor, at least 4 GB RAM (8 GB recommended), and 320 MB of free disk space. The per-user NSIS installer does not require administrator privileges.",
  },
  {
    q: "Do Bg. Images and Bg. PDF work offline or require an internet connection?",
    a: "Bg. PDF runs 100% locally offline for PDF reading, text selection, editing, signing, annotating, merging, splitting, compressing, watermarking, and format conversion. In Bg. Images, photo viewing, crop, resize, compress, brush studio, OCR, and format conversion run offline on your PC, while AI Background Remover, AI Upscaler, and bg.tools token sync connect securely over HTTPS.",
  },
  {
    q: "Do my bg.tools login and tokens sync inside the Windows desktop apps?",
    a: "Yes. Sign in inside Bg. Images or Bg. PDF using your bg.tools email, password, and 6-digit email OTP verification (or one-click browser sign-in). Your 10 daily Bronze Tokens, monthly Silver Token plans, and permanent Gold Token packs stay synced automatically.",
  },
  {
    q: "Why does Windows SmartScreen sometimes show a prompt on a new v1.0.0 installer?",
    a: "New Windows desktop releases may trigger an initial Windows Defender SmartScreen notice while Microsoft builds download reputation for the installer hash. Always verify that the file's SHA-256 hash matches the checksum published on this official bg.tools/download page before selecting More info -> Run anyway.",
  },
  {
    q: "Can I still use all bg.tools utilities in my browser without installing anything?",
    a: "Yes. All 122 image, AI, and PDF tools run directly in Chrome, Edge, Safari, and Firefox at bg.tools with no installation required. Guests get 5 free uses per day, and signed-in accounts receive 10 daily Bronze Tokens.",
  },
];

function WindowsInstallerCard({
  release,
  accent,
  isUserWindows,
  copiedHashId,
  onCopyHash,
}: {
  release: DesktopReleaseEntry;
  accent: "orange" | "sky";
  isUserWindows: boolean;
  copiedHashId: string | null;
  onCopyHash: (id: string, sha256: string, label: string) => void;
}) {
  const isCopied = copiedHashId === release.id;
  const IconComp = release.id === "bg-pdf" ? FileText : ImageIcon;

  return (
    <div
      className={`flex flex-col justify-between rounded-2xl border p-6 sm:p-7 transition-all ${
        isUserWindows
          ? "border-[#ff5500]/60 bg-background/85 ring-2 ring-[#ff5500]/15 shadow-lg"
          : "border-border/80 bg-background/60 hover:border-accent/50 hover:bg-card"
      }`}
    >
      <div>
        <div className="flex items-start justify-between gap-2 mb-4 flex-wrap">
          <div
            className={`flex h-12 w-12 items-center justify-center rounded-2xl border ${
              accent === "orange"
                ? "bg-[#ff5500]/10 text-[#ff5500] border-[#ff5500]/25"
                : "bg-sky-500/10 text-sky-500 border-sky-500/25"
            }`}
          >
            <IconComp className="h-6 w-6" />
          </div>
          <div className="flex items-center gap-1.5 flex-wrap justify-end">
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider">
              <CheckCircle2 className="h-3 w-3" />
              <span>Available Now · v{release.version}</span>
            </span>
            {isUserWindows && (
              <span className="rounded-full bg-[#ff5500] px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-white shadow-xs">
                Compatible With Your PC
              </span>
            )}
          </div>
        </div>

        <h3 className="font-display text-xl font-black text-foreground">{release.shortName}</h3>
        <p className="text-xs sm:text-sm text-muted-foreground font-medium mt-1.5 leading-relaxed">
          {release.tagline}
        </p>

        {/* Feature highlights */}
        <ul className="mt-4 space-y-2 text-xs font-semibold text-muted-foreground">
          {release.highlights.map((item) => (
            <li key={item} className="flex items-start gap-2">
              <Check className="h-3.5 w-3.5 text-[#ff5500] shrink-0 mt-0.5" />
              <span>{item}</span>
            </li>
          ))}
        </ul>

        {/* Inline Compatible Requirement Details */}
        <div className="mt-5 rounded-xl border border-border/70 bg-muted/35 p-3.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-foreground flex items-center gap-1.5">
              <Monitor className="h-3.5 w-3.5 text-[#ff5500]" />
              <span>Windows Compatibility &amp; Requirements</span>
            </span>
            <span className="text-[10px] font-mono font-bold text-muted-foreground">x64 · 64-bit</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
            <div className="flex items-start gap-1.5">
              <Monitor className="h-3.5 w-3.5 text-muted-foreground shrink-0 mt-0.5" />
              <div>
                <span className="text-muted-foreground">OS: </span>
                <span className="font-bold text-foreground">{release.requirements.os}</span>
              </div>
            </div>
            <div className="flex items-start gap-1.5">
              <Cpu className="h-3.5 w-3.5 text-muted-foreground shrink-0 mt-0.5" />
              <div>
                <span className="text-muted-foreground">CPU: </span>
                <span className="font-bold text-foreground">{release.requirements.architecture}</span>
              </div>
            </div>
            <div className="flex items-start gap-1.5">
              <MemoryStick className="h-3.5 w-3.5 text-muted-foreground shrink-0 mt-0.5" />
              <div>
                <span className="text-muted-foreground">RAM: </span>
                <span className="font-bold text-foreground">{release.requirements.memory}</span>
              </div>
            </div>
            <div className="flex items-start gap-1.5">
              <HardDrive className="h-3.5 w-3.5 text-muted-foreground shrink-0 mt-0.5" />
              <div>
                <span className="text-muted-foreground">Disk: </span>
                <span className="font-bold text-foreground">{release.requirements.storage}</span>
              </div>
            </div>
          </div>
          <div className="pt-1.5 border-t border-border/50 flex items-start gap-1.5 text-[11px] text-muted-foreground">
            <Wifi className="h-3.5 w-3.5 text-emerald-500 shrink-0 mt-0.5" />
            <span>{release.requirements.network}</span>
          </div>
        </div>
      </div>

      {/* Safe Download CTA + SHA-256 Verification */}
      <div className="mt-5 pt-4 border-t border-border/60 space-y-3">
        <a
          href={release.downloadPath}
          download={release.fileName}
          rel="noopener noreferrer"
          onClick={() =>
            toast.success(`Downloading ${release.fileName}`, {
              description: `Official ${release.name} v${release.version} (${release.sizeMB} MB) — verify SHA-256 below.`,
            })
          }
          className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#ff5500] hover:bg-[#e64d00] py-3 px-4 text-xs sm:text-sm font-extrabold text-white active:scale-[0.99] transition-all cursor-pointer shadow-md"
        >
          <Download className="h-4 w-4 shrink-0" />
          <span>
            Download {release.name} for Windows (.exe · {release.sizeMB} MB)
          </span>
        </a>

        <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 px-3 py-2.5 space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-[10px] font-bold">
            <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
              <Lock className="h-3 w-3 shrink-0" />
              <span>Safe Direct HTTPS Setup · No Admin Required</span>
            </span>
            <span className="font-mono text-muted-foreground">{release.fileName}</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <code
              className="text-[10px] font-mono text-muted-foreground truncate"
              title={`SHA-256: ${release.sha256}`}
            >
              SHA-256: {release.sha256}
            </code>
            <button
              type="button"
              onClick={() => onCopyHash(release.id, release.sha256, release.fileName)}
              className="shrink-0 inline-flex items-center gap-1 rounded-lg border border-border bg-card hover:border-[#ff5500] px-2 py-0.5 text-[10px] font-bold text-foreground cursor-pointer transition-colors"
              title="Copy full SHA-256 checksum"
            >
              {isCopied ? (
                <>
                  <Check className="h-3 w-3 text-emerald-500" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3 text-muted-foreground" />
                  <span>Copy SHA-256</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function DownloadPage() {
  const [activeDownloadTab, setActiveDownloadTab] = useState<DownloadTab>("tools");
  const [hoveredDownloadTab, setHoveredDownloadTab] = useState<DownloadTab | null>(null);
  const [detectedPlatform, setDetectedPlatform] = useState<CorePlatform>("windows");
  const [activeReqTab, setActiveReqTab] = useState<ReqSpecTab>("bg-images");
  const [copiedHashId, setCopiedHashId] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const ua = window.navigator.userAgent.toLowerCase();
      if (/iphone|ipad|ipod/.test(ua)) {
        setDetectedPlatform("ios");
        setActiveReqTab("ios");
      } else if (/android/.test(ua)) {
        setDetectedPlatform("android");
        setActiveReqTab("android");
      } else if (/macintosh|mac os x/.test(ua)) {
        setDetectedPlatform("mac");
        setActiveReqTab("bg-images");
      } else if (/linux/.test(ua)) {
        setDetectedPlatform("linux");
        setActiveReqTab("bg-images");
      } else {
        setDetectedPlatform("windows");
        setActiveReqTab("bg-images");
      }
    }
  }, []);

  const handleCopyHash = async (id: string, sha256: string, fileName: string) => {
    try {
      await navigator.clipboard.writeText(sha256);
      setCopiedHashId(id);
      toast.success(`Copied SHA-256 checksum for ${fileName}`);
      setTimeout(() => setCopiedHashId((cur) => (cur === id ? null : cur)), 2500);
    } catch {
      toast.info(`SHA-256: ${sha256}`);
    }
  };

  const handleNotifyAction = (name: string) => {
    const element = document.getElementById("release-status");
    if (element) {
      element.scrollIntoView({ behavior: "smooth" });
    }
    toast.info(`${name} is currently in active development`, {
      description: "Windows desktop apps (Bg. Images & Bg. PDF) and all 122 web tools are ready today.",
    });
  };

  const pdfRelease = DESKTOP_WINDOWS_RELEASES["bg-pdf"];
  const imagesRelease = DESKTOP_WINDOWS_RELEASES["bg-images"];

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col justify-between selection:bg-accent selection:text-white">
      <div className="w-full">
        <SiteHeader />

        {/* Full-width container with consistent edge padding */}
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
          <section className="text-center w-full max-w-4xl mx-auto mb-12 sm:mb-14">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-4 py-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-400 mb-6 shadow-xs animate-in fade-in duration-500">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Bg. Images &amp; Bg. PDF for Windows 10 / 11 (64-bit) — Available Now</span>
            </div>

            <h1 className="font-display text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.1] text-foreground">
              Download{" "}
              <span className="text-accent underline decoration-accent/40 decoration-wavy underline-offset-8">
                bg.tools Apps.
              </span>
            </h1>

            <p className="mt-5 text-base sm:text-lg text-muted-foreground font-medium leading-relaxed max-w-3xl mx-auto">
              Install official standalone Windows desktop applications—<strong>Bg. Images</strong> and{" "}
              <strong>Bg. PDF</strong>—with SHA-256 verified direct HTTPS setups and full compatibility specs, or run
              all 122 tools instantly in your browser.
            </p>

            {/* Primary Direct Download & Web CTAs */}
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <a
                href={imagesRelease.downloadPath}
                download={imagesRelease.fileName}
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-[#ff5500] hover:bg-[#e64d00] px-6 py-3 text-xs sm:text-sm font-extrabold text-white transition-colors shadow-md"
              >
                <Download className="h-4 w-4" />
                <span>Download Bg. Images (Win x64)</span>
              </a>
              <a
                href={pdfRelease.downloadPath}
                download={pdfRelease.fileName}
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-foreground px-6 py-3 text-xs sm:text-sm font-extrabold text-background hover:opacity-90 transition-opacity shadow-sm"
              >
                <Download className="h-4 w-4 text-[#ff5500]" />
                <span>Download Bg. PDF (Win x64)</span>
              </a>
              <Link
                to="/tools"
                className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-5 py-3 text-xs sm:text-sm font-bold text-foreground hover:border-accent transition-colors"
              >
                <span>Browse All Web Tools</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            {/* Smart Detection Banner */}
            <div className="mt-7 inline-flex items-center gap-2.5 rounded-2xl border border-border/80 bg-card/80 backdrop-blur-md px-4 py-2 text-xs font-semibold text-foreground shadow-sm flex-wrap justify-center">
              <span
                className={`flex h-2 w-2 rounded-full ${
                  detectedPlatform === "windows" ? "bg-emerald-500" : "bg-amber-500"
                }`}
              />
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
              {detectedPlatform === "windows" ? (
                <span className="rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30 px-2 py-0.5 text-[10px] font-extrabold uppercase">
                  Windows Setup Ready
                </span>
              ) : (
                <span className="rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30 px-2 py-0.5 text-[10px] font-extrabold uppercase">
                  Web App Ready Now
                </span>
              )}
            </div>
          </section>

          {/* SSR-Visible Platform Overview (Always Crawlable Without Tab Clicks) */}
          <section className="mb-12 sm:mb-14 w-full" aria-label="bg.tools desktop and extension overview">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="rounded-2xl border border-emerald-500/35 bg-card/80 p-6">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#ff5500]">
                    <ImageIcon className="h-4 w-4" />
                    <span>Windows Desktop · Live</span>
                  </div>
                  <span className="rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 px-2 py-0.5 text-[10px] font-extrabold">
                    v1.0.0
                  </span>
                </div>
                <h2 className="font-display text-lg font-bold text-foreground">Bg. Images for Windows</h2>
                <p className="mt-2 text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  Standalone Windows 10/11 (64-bit) photo viewer, batch editor, Pro Layers &amp; Brush Studio, AI
                  Background Remover, format converter (PNG/JPG/WebP/AVIF/PDF), and custom Print Studio.
                </p>
              </div>
              <div className="rounded-2xl border border-emerald-500/35 bg-card/80 p-6">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#ff5500]">
                    <FileText className="h-4 w-4" />
                    <span>Windows Desktop · Live</span>
                  </div>
                  <span className="rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 px-2 py-0.5 text-[10px] font-extrabold">
                    v1.0.0
                  </span>
                </div>
                <h2 className="font-display text-lg font-bold text-foreground">Bg. PDF for Windows</h2>
                <p className="mt-2 text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  Standalone Windows 10/11 (64-bit) fast PDF reader with selectable text, all 16 native PDF tools
                  (Edit, Sign, Annotate, Crop, Resize, Merge, Split, Compress, Protect), and document converter.
                </p>
              </div>
              <div className="rounded-2xl border border-border/80 bg-card/70 p-6">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-accent">
                    <Chrome className="h-4 w-4" />
                    <span>Browser Extension</span>
                  </div>
                  <span className="rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-400 px-2 py-0.5 text-[10px] font-extrabold">
                    Coming Soon
                  </span>
                </div>
                <h2 className="font-display text-lg font-bold text-foreground">Chrome, Edge, Brave &amp; Opera</h2>
                <p className="mt-2 text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  Manifest V3 extension for right-click background removal on any webpage, Ctrl+V screenshot paste, and
                  instant WebP/AVIF to JPG or PNG downloads synced to your bg.tools credits.
                </p>
              </div>
            </div>
          </section>

          {/* Animated Download Category Dock: Tools | Browser (BG. Suite tab removed until released) */}
          <div className="flex justify-center mb-10 sm:mb-14">
            <div
              role="tablist"
              aria-label="Download Categories"
              onMouseLeave={() => setHoveredDownloadTab(null)}
              className="relative grid grid-cols-1 sm:grid-cols-2 gap-1.5 w-full max-w-xl rounded-[26px] border border-border/90 bg-card/90 p-1.5 shadow-[0_18px_45px_-16px_rgba(0,0,0,0.14)] dark:shadow-[0_18px_45px_-16px_rgba(0,0,0,0.65)] backdrop-blur-xl ring-1 ring-black/[0.03] dark:ring-white/[0.05]"
            >
              {[
                {
                  id: "tools" as DownloadTab,
                  label: "Tools",
                  sub: "Bg. PDF & Bg. Images Apps",
                  badge: "2 Win Live",
                  icon: Wrench,
                },
                {
                  id: "browser" as DownloadTab,
                  label: "Browser",
                  sub: "Extension Tools",
                  badge: "Coming Soon",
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
                    {isHovered && (
                      <motion.div
                        layoutId="download-tab-hover"
                        transition={{ type: "spring", stiffness: 480, damping: 36 }}
                        className="absolute inset-0 rounded-[20px] bg-muted/75 dark:bg-white/[0.06] -z-10"
                      />
                    )}

                    {isActive && (
                      <motion.div
                        layoutId="download-tab-active"
                        transition={{ type: "spring", stiffness: 420, damping: 32, mass: 0.85 }}
                        className="absolute inset-0 rounded-[20px] bg-foreground shadow-[0_10px_28px_-8px_rgba(0,0,0,0.35)] border border-white/10 overflow-hidden -z-10"
                      >
                        <div className="absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-white/30 to-transparent" />
                        <div className="absolute inset-x-6 bottom-0 h-[2.5px] rounded-full bg-gradient-to-r from-transparent via-[#ff5500] to-transparent" />
                      </motion.div>
                    )}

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
              {/* ==================== TAB 1: TOOLS (Dedicated Bg. PDF & Bg. Images for Windows & Mobile) ==================== */}
              {activeDownloadTab === "tools" && (
                <motion.div
                  key="tab-tools"
                  initial={{ opacity: 0, y: 16, scale: 0.99 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -10, scale: 0.99 }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  className="space-y-10"
                >
                  {/* 1A. Bg. PDF — Dedicated Windows & Mobile Software */}
                  <div
                    id="windows-pdf"
                    className="rounded-3xl border border-border/80 bg-gradient-to-b from-card/90 to-card/50 p-6 sm:p-10 shadow-xl backdrop-blur-md w-full"
                  >
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border/60 pb-6 mb-8">
                      <div>
                        <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-accent mb-1.5">
                          <FileText className="h-4 w-4" />
                          <span>Dedicated PDF Desktop &amp; Mobile App</span>
                        </div>
                        <h2 className="font-display text-2xl sm:text-3xl font-black text-foreground">
                          Bg. PDF — Windows &amp; Mobile
                        </h2>
                        <p className="text-xs sm:text-sm text-muted-foreground font-medium mt-1">
                          Standalone PDF reader and 16-tool studio for Editing, Signing, Annotating, Cropping, Resizing,
                          Merging, Splitting, Compressing, Watermarking, Protecting, and Converting PDFs.
                        </p>
                      </div>
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <Link
                          to="/tools/pdf"
                          className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background hover:border-accent px-3.5 py-1.5 text-xs font-bold text-foreground transition-colors"
                        >
                          <span>Use Online Now</span>
                          <ArrowRight className="h-3.5 w-3.5 text-accent" />
                        </Link>
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30 px-3.5 py-1 text-xs font-bold">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Windows Live · v1.0.0</span>
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 w-full">
                      {/* Bg. PDF — Windows (LIVE SAFE DOWNLOAD) */}
                      <WindowsInstallerCard
                        release={pdfRelease}
                        accent="orange"
                        isUserWindows={detectedPlatform === "windows"}
                        copiedHashId={copiedHashId}
                        onCopyHash={(id, sha, name) => void handleCopyHash(id, sha, name)}
                      />

                      {/* Bg. PDF — Mobile (Android & iOS) */}
                      <div className="flex flex-col justify-between rounded-2xl border border-border/80 bg-background/60 hover:border-accent/50 hover:bg-card p-6 sm:p-7 transition-all">
                        <div>
                          <div className="flex items-start justify-between gap-2 mb-4">
                            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-500 border border-emerald-500/25">
                              <Smartphone className="h-6 w-6" />
                            </div>
                            <span className="rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider">
                              Android &amp; iOS · Coming Soon
                            </span>
                          </div>
                          <h3 className="font-display text-xl font-bold text-foreground">Bg. PDF for Mobile</h3>
                          <p className="text-xs sm:text-sm text-muted-foreground font-medium mt-1.5 leading-relaxed">
                            Pocket PDF toolkit planned for Android &amp; iOS. Sign contracts, compress attachments, crop
                            pages, and share directly from your phone.
                          </p>
                          <ul className="mt-4 space-y-2 text-xs font-semibold text-muted-foreground">
                            <li className="flex items-center gap-2">
                              <Check className="h-3.5 w-3.5 text-accent" />
                              <span>Touch-friendly Sign, Crop, Rotate &amp; Watermark PDF</span>
                            </li>
                            <li className="flex items-center gap-2">
                              <Check className="h-3.5 w-3.5 text-accent" />
                              <span>Compress PDFs for email &amp; mobile form uploads</span>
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
                            onClick={() => handleNotifyAction("Bg. PDF for Mobile")}
                            className="w-full flex items-center justify-center gap-2 rounded-xl border border-border bg-card hover:border-accent hover:text-accent py-2.5 text-xs font-extrabold text-foreground transition-all cursor-pointer"
                          >
                            <Bell className="h-3.5 w-3.5" />
                            <span>Mobile App In Development — Use Web Tools Now</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 1B. Bg. Images — Dedicated Windows & Mobile Software */}
                  <div
                    id="windows-images"
                    className="rounded-3xl border border-border/80 bg-gradient-to-b from-card/90 to-card/50 p-6 sm:p-10 shadow-xl backdrop-blur-md w-full"
                  >
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border/60 pb-6 mb-8">
                      <div>
                        <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-accent mb-1.5">
                          <ImageIcon className="h-4 w-4" />
                          <span>Dedicated Image &amp; Photo Desktop App</span>
                        </div>
                        <h2 className="font-display text-2xl sm:text-3xl font-black text-foreground">
                          Bg. Images — Windows &amp; Mobile
                        </h2>
                        <p className="text-xs sm:text-sm text-muted-foreground font-medium mt-1">
                          Standalone high-speed photo viewer, editor, Pro Layers &amp; Brush Studio, AI Background
                          Remover, Upscaler, Batch Processor, and Format Converter (PNG, JPG, WebP, AVIF, BMP, ICO, PDF).
                        </p>
                      </div>
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <Link
                          to="/tools/image"
                          className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background hover:border-accent px-3.5 py-1.5 text-xs font-bold text-foreground transition-colors"
                        >
                          <span>Use Online Now</span>
                          <ArrowRight className="h-3.5 w-3.5 text-accent" />
                        </Link>
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30 px-3.5 py-1 text-xs font-bold">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Windows Live · v1.0.0</span>
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 w-full">
                      {/* Bg. Images — Windows (LIVE SAFE DOWNLOAD) */}
                      <WindowsInstallerCard
                        release={imagesRelease}
                        accent="sky"
                        isUserWindows={detectedPlatform === "windows"}
                        copiedHashId={copiedHashId}
                        onCopyHash={(id, sha, name) => void handleCopyHash(id, sha, name)}
                      />

                      {/* Bg. Images — Mobile (Android & iOS) */}
                      <div className="flex flex-col justify-between rounded-2xl border border-border/80 bg-background/60 hover:border-accent/50 hover:bg-card p-6 sm:p-7 transition-all">
                        <div>
                          <div className="flex items-start justify-between gap-2 mb-4">
                            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-500/10 text-violet-500 border border-violet-500/25">
                              <Smartphone className="h-6 w-6" />
                            </div>
                            <span className="rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider">
                              Android &amp; iOS · Coming Soon
                            </span>
                          </div>
                          <h3 className="font-display text-xl font-bold text-foreground">Bg. Images for Mobile</h3>
                          <p className="text-xs sm:text-sm text-muted-foreground font-medium mt-1.5 leading-relaxed">
                            Compress, resize, crop, remove backgrounds, and convert camera photos directly on Android
                            and iPhone.
                          </p>
                          <ul className="mt-4 space-y-2 text-xs font-semibold text-muted-foreground">
                            <li className="flex items-center gap-2">
                              <Check className="h-3.5 w-3.5 text-accent" />
                              <span>Instant Photo Size Compressor &amp; Background Cutout</span>
                            </li>
                            <li className="flex items-center gap-2">
                              <Check className="h-3.5 w-3.5 text-accent" />
                              <span>HEIC &amp; WebP to JPG / PNG Converter from Gallery</span>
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
                            onClick={() => handleNotifyAction("Bg. Images for Mobile")}
                            className="w-full flex items-center justify-center gap-2 rounded-xl border border-border bg-card hover:border-accent hover:text-accent py-2.5 text-xs font-extrabold text-foreground transition-all cursor-pointer"
                          >
                            <Bell className="h-3.5 w-3.5" />
                            <span>Mobile App In Development — Use Web Tools Now</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* ==================== TAB 2: BROWSER (Extension Tools) ==================== */}
              {activeDownloadTab === "browser" && (
                <motion.div
                  key="tab-browser"
                  initial={{ opacity: 0, y: 16, scale: 0.99 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -10, scale: 0.99 }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  className="space-y-10"
                >
                  {/* Chrome Extension Section */}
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
                          Remove backgrounds from any image on any webpage in a single right-click. Planned for Chrome,
                          Edge, Brave, and Opera.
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
                              Compatible with Google Chrome, Microsoft Edge, Brave, Opera &amp; Vivaldi.
                            </p>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
                          <div className="rounded-xl border border-border/60 bg-muted/30 p-3.5 space-y-1">
                            <div className="flex items-center gap-2 font-bold text-xs text-foreground">
                              <MousePointerClick className="h-4 w-4 text-accent" />
                              <span>Right-Click Any Web Image</span>
                            </div>
                            <p className="text-[11px] text-muted-foreground leading-relaxed">
                              Right-click an image in your browser and send it straight to background removal without
                              saving intermediate files.
                            </p>
                          </div>

                          <div className="rounded-xl border border-border/60 bg-muted/30 p-3.5 space-y-1">
                            <div className="flex items-center gap-2 font-bold text-xs text-foreground">
                              <Copy className="h-4 w-4 text-emerald-500" />
                              <span>Clipboard Paste (Ctrl+V)</span>
                            </div>
                            <p className="text-[11px] text-muted-foreground leading-relaxed">
                              Copy a screenshot or image anywhere, open the extension popup, and paste to export a
                              transparent PNG.
                            </p>
                          </div>

                          <div className="rounded-xl border border-border/60 bg-muted/30 p-3.5 space-y-1">
                            <div className="flex items-center gap-2 font-bold text-xs text-foreground">
                              <Layers className="h-4 w-4 text-violet-500" />
                              <span>Floating Mini-Studio</span>
                            </div>
                            <p className="text-[11px] text-muted-foreground leading-relaxed">
                              Preview before/after cutouts and download transparent PNGs right from your browser
                              toolbar.
                            </p>
                          </div>

                          <div className="rounded-xl border border-border/60 bg-muted/30 p-3.5 space-y-1">
                            <div className="flex items-center gap-2 font-bold text-xs text-foreground">
                              <Cloud className="h-4 w-4 text-sky-500" />
                              <span>Live Account Credit Sync</span>
                            </div>
                            <p className="text-[11px] text-muted-foreground leading-relaxed">
                              Uses your existing bg.tools account with 10 free daily Bronze Tokens and paid packs.
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="w-full lg:w-80 shrink-0 rounded-2xl border border-amber-500/30 bg-amber-500/5 p-6 flex flex-col justify-between space-y-4">
                        <div className="space-y-2">
                          <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                            Release Pipeline
                          </span>
                          <h4 className="font-display text-base font-bold text-foreground">
                            Chrome Web Store Submission
                          </h4>
                          <p className="text-xs text-muted-foreground leading-relaxed">
                            Built on Chrome Manifest V3 with minimal memory footprint. Use our Windows desktop apps or
                            web tools in the meantime.
                          </p>
                        </div>

                        <div className="space-y-2 pt-2 border-t border-border/50">
                          <button
                            type="button"
                            onClick={() => handleNotifyAction("Chrome Extension")}
                            className="w-full flex items-center justify-center gap-2 rounded-xl bg-accent py-3 text-xs font-extrabold text-white hover:opacity-90 active:scale-98 transition-all cursor-pointer shadow-sm"
                          >
                            <Bell className="h-4 w-4" />
                            <span>In Development — View Status</span>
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
                          <span>Browser Extensions</span>
                        </div>
                        <h2 className="font-display text-2xl sm:text-3xl font-black text-foreground">
                          Planned Browser Extension Tools
                        </h2>
                        <p className="text-xs sm:text-sm text-muted-foreground font-medium mt-1">
                          Quick-access extensions for Chrome, Edge, Brave, Opera &amp; Firefox—process images and PDFs
                          without switching tabs.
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
                          <h3 className="font-display text-lg font-bold text-foreground">BG Remover Extension</h3>
                          <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
                            Right-click any image across e-commerce stores, design boards, or social feeds to remove
                            backgrounds in one click.
                          </p>
                        </div>
                        <div className="mt-5 pt-4 border-t border-border/50">
                          <button
                            type="button"
                            onClick={() => handleNotifyAction("BG Remover Extension")}
                            className="w-full flex items-center justify-center gap-2 rounded-xl border border-border bg-card hover:border-accent hover:text-accent py-2 text-xs font-extrabold transition-all cursor-pointer"
                          >
                            <Bell className="h-3.5 w-3.5" />
                            <span>Coming Soon</span>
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
                          <h3 className="font-display text-lg font-bold text-foreground">PDF Quick-Tools Extension</h3>
                          <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
                            Open any web PDF directly into Compress, Crop, Rotate, Sign, or Watermark studio from a
                            single toolbar button.
                          </p>
                        </div>
                        <div className="mt-5 pt-4 border-t border-border/50">
                          <button
                            type="button"
                            onClick={() => handleNotifyAction("PDF Quick-Tools Extension")}
                            className="w-full flex items-center justify-center gap-2 rounded-xl border border-border bg-card hover:border-accent hover:text-accent py-2 text-xs font-extrabold transition-all cursor-pointer"
                          >
                            <Bell className="h-3.5 w-3.5" />
                            <span>Coming Soon</span>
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
                          <h3 className="font-display text-lg font-bold text-foreground">Save Image as JPG / PNG</h3>
                          <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
                            Right-click any WebP or AVIF web image to instantly download it as a clean compressed JPG or
                            lossless PNG.
                          </p>
                        </div>
                        <div className="mt-5 pt-4 border-t border-border/50">
                          <button
                            type="button"
                            onClick={() => handleNotifyAction("Save Image as JPG / PNG Extension")}
                            className="w-full flex items-center justify-center gap-2 rounded-xl border border-border bg-card hover:border-accent hover:text-accent py-2 text-xs font-extrabold transition-all cursor-pointer"
                          >
                            <Bell className="h-3.5 w-3.5" />
                            <span>Coming Soon</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* 3. Desktop & Hybrid Cloud Capabilities */}
            <div className="rounded-3xl border border-border/80 bg-card/60 p-6 sm:p-10 backdrop-blur-md w-full">
              <div className="text-center max-w-2xl mx-auto mb-10">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-accent mb-2">
                  <Zap className="h-3.5 w-3.5" />
                  <span>Desktop Performance</span>
                </span>
                <h2 className="font-display text-2xl sm:text-3xl font-black text-foreground">
                  Why install Bg. Images &amp; Bg. PDF on Windows?
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 w-full">
                <div className="rounded-2xl border border-border/70 bg-background/50 p-5 space-y-2.5 hover:border-accent/40 transition-colors">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/15 text-accent font-bold">
                    <FolderDown className="h-5 w-5" />
                  </div>
                  <h4 className="font-bold text-sm text-foreground">Instant Local File Access</h4>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Open folders of photos or multi-page PDFs directly from Windows Explorer with custom{" "}
                    <code>bg.</code> file icons and zero upload waiting.
                  </p>
                </div>

                <div className="rounded-2xl border border-border/70 bg-background/50 p-5 space-y-2.5 hover:border-accent/40 transition-colors">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-500 font-bold">
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                  <h4 className="font-bold text-sm text-foreground">Offline Tools + Verified Setups</h4>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    All 16 PDF tools and core photo editing run locally on your PC. Both setups include published
                    SHA-256 verification checksums.
                  </p>
                </div>

                <div className="rounded-2xl border border-border/70 bg-background/50 p-5 space-y-2.5 hover:border-accent/40 transition-colors">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/15 text-violet-500 font-bold">
                    <Zap className="h-5 w-5" />
                  </div>
                  <h4 className="font-bold text-sm text-foreground">2-Step OTP Account Sync</h4>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Your 10 daily free Bronze Tokens, Silver plans, and Gold Token packs sync securely across bg.tools,
                    Bg. Images, and Bg. PDF.
                  </p>
                </div>

                <div className="rounded-2xl border border-border/70 bg-background/50 p-5 space-y-2.5 hover:border-accent/40 transition-colors">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/15 text-sky-500 font-bold">
                    <Cloud className="h-5 w-5" />
                  </div>
                  <h4 className="font-bold text-sm text-foreground">Zero-Retention Cloud AI</h4>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Cloud AI background removal and upscaling transmit over encrypted HTTPS and discard uploads from
                    temporary server memory immediately.
                  </p>
                </div>
              </div>
            </div>

            {/* 4. System Compatibility & Requirements Tabs */}
            <div
              id="system-requirements"
              className="rounded-3xl border border-border/80 bg-card/60 p-6 sm:p-10 backdrop-blur-md w-full space-y-6"
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-border/60 pb-6">
                <div>
                  <h3 className="font-display text-xl sm:text-2xl font-black text-foreground">
                    System Compatibility &amp; Requirements
                  </h3>
                  <p className="text-xs sm:text-sm text-muted-foreground font-medium mt-0.5">
                    {SYSTEM_REQS[activeReqTab].title} — {SYSTEM_REQS[activeReqTab].subtitle}
                  </p>
                </div>

                {/* Spec Tabs */}
                <div className="flex flex-wrap gap-1.5 p-1 rounded-2xl bg-muted/50 border border-border/60 text-xs font-bold">
                  {(
                    [
                      { id: "bg-images", label: "Bg. Images (Win)" },
                      { id: "bg-pdf", label: "Bg. PDF (Win)" },
                      { id: "android", label: "Android" },
                      { id: "ios", label: "iOS" },
                      { id: "chrome", label: "Chrome Ext" },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveReqTab(tab.id)}
                      className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer ${
                        activeReqTab === tab.id
                          ? "bg-foreground text-background shadow-xs font-black"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Detailed 8-Field Specs Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 w-full">
                <div className="rounded-xl border border-border/60 bg-muted/20 p-4">
                  <span className="block text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                    Operating System
                  </span>
                  <span className="mt-1 block text-xs font-bold text-foreground">
                    {SYSTEM_REQS[activeReqTab].os}
                  </span>
                </div>
                <div className="rounded-xl border border-border/60 bg-muted/20 p-4">
                  <span className="block text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                    Architecture
                  </span>
                  <span className="mt-1 block text-xs font-bold text-foreground">
                    {SYSTEM_REQS[activeReqTab].architecture}
                  </span>
                </div>
                <div className="rounded-xl border border-border/60 bg-muted/20 p-4">
                  <span className="block text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                    Processor (CPU)
                  </span>
                  <span className="mt-1 block text-xs font-bold text-foreground">
                    {SYSTEM_REQS[activeReqTab].processor}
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
                    Disk Storage
                  </span>
                  <span className="mt-1 block text-xs font-bold text-foreground">
                    {SYSTEM_REQS[activeReqTab].storage}
                  </span>
                </div>
                <div className="rounded-xl border border-border/60 bg-muted/20 p-4">
                  <span className="block text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                    Display
                  </span>
                  <span className="mt-1 block text-xs font-bold text-foreground">
                    {SYSTEM_REQS[activeReqTab].display}
                  </span>
                </div>
                <div className="rounded-xl border border-border/60 bg-muted/20 p-4">
                  <span className="block text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                    Package / Installer
                  </span>
                  <span className="mt-1 block text-xs font-bold text-foreground">
                    {SYSTEM_REQS[activeReqTab].installer}
                  </span>
                </div>
                <div className="rounded-xl border border-border/60 bg-muted/20 p-4">
                  <span className="block text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                    Network / Offline Mode
                  </span>
                  <span className="mt-1 block text-xs font-bold text-foreground">
                    {SYSTEM_REQS[activeReqTab].connection}
                  </span>
                </div>
              </div>

              {/* Verify Installer Integrity Note */}
              <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/5 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-emerald-700 dark:text-emerald-400">
                    <ShieldCheck className="h-4 w-4 shrink-0" />
                    <span>Verify Your Windows Setup Before Installing (PowerShell SHA-256 Check)</span>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Run{" "}
                    <code className="px-1.5 py-0.5 rounded bg-background border border-border font-mono text-foreground">
                      Get-FileHash .\BG-Images-Setup-1.0.0.exe -Algorithm SHA256
                    </code>{" "}
                    or{" "}
                    <code className="px-1.5 py-0.5 rounded bg-background border border-border font-mono text-foreground">
                      Get-FileHash .\BG-PDF-Setup-1.0.0.exe -Algorithm SHA256
                    </code>{" "}
                    and compare against the official checksums above.
                  </p>
                </div>
                <a
                  href="/downloads/manifest.json"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 inline-flex items-center gap-1.5 rounded-xl border border-border bg-card hover:border-accent px-3.5 py-2 text-xs font-bold text-foreground transition-colors"
                >
                  <span>View manifest.json</span>
                  <ArrowRight className="h-3.5 w-3.5 text-accent" />
                </a>
              </div>
            </div>

            {/* 5. Current Release Status & Live Web Workspace */}
            <div
              id="release-status"
              className="rounded-3xl border border-emerald-500/35 bg-gradient-to-r from-emerald-500/10 via-card/80 to-accent/5 p-8 sm:p-12 shadow-lg w-full"
            >
              <div className="max-w-3xl mx-auto text-center">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3.5 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-400 border border-emerald-500/30 mb-3">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Release Status</span>
                </span>
                <h2 className="font-display text-2xl sm:text-3xl font-black text-foreground">
                  Windows Apps Ready Today — Plus All 122 Tools Online
                </h2>
                <p className="mt-2 text-xs sm:text-sm text-muted-foreground font-medium leading-relaxed">
                  <strong>Bg. Images v1.0.0</strong> and <strong>Bg. PDF v1.0.0</strong> for Windows 10/11 (64-bit) are
                  available for direct download above. Android, iOS, and the Chrome Web Store extension are in active
                  development—and all 122 tools run directly in any browser right now.
                </p>

                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  <Link
                    to="/tools/$slug"
                    params={{ slug: "remove-background" }}
                    className="rounded-2xl bg-accent px-6 py-3 text-xs font-extrabold text-white hover:opacity-90 transition-opacity shadow-md inline-flex items-center gap-2"
                  >
                    <span>Open Background Remover</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  <Link
                    to="/tools/image"
                    className="rounded-2xl border border-border bg-background px-5 py-3 text-xs font-bold text-foreground hover:border-accent transition-colors"
                  >
                    Image Tools
                  </Link>
                  <Link
                    to="/tools/pdf"
                    className="rounded-2xl border border-border bg-background px-5 py-3 text-xs font-bold text-foreground hover:border-accent transition-colors"
                  >
                    PDF Tools
                  </Link>
                  <Link
                    to="/contact"
                    className="rounded-2xl border border-border bg-background px-5 py-3 text-xs font-bold text-foreground hover:border-accent transition-colors"
                  >
                    Contact Us for Release Inquiries
                  </Link>
                </div>
              </div>
            </div>

            {/* 6. Download FAQs (SSR-visible <details>/<summary>) */}
            <div className="rounded-3xl border border-border/80 bg-card/60 p-6 sm:p-10 backdrop-blur-md w-full">
              <div className="text-center max-w-xl mx-auto mb-8">
                <h2 className="font-display text-2xl font-bold text-foreground">Frequently Asked Questions</h2>
                <p className="text-xs text-muted-foreground font-medium mt-1">
                  Everything you need to know about Bg. Images, Bg. PDF, installer verification, and system
                  compatibility.
                </p>
              </div>

              <div className="max-w-4xl mx-auto space-y-3">
                {FAQS.map((faq) => (
                  <details
                    key={faq.q}
                    className="group rounded-2xl border border-border/70 bg-background/50 overflow-hidden transition-colors"
                  >
                    <summary className="w-full list-none flex items-center justify-between p-4 sm:p-5 text-left text-xs sm:text-sm font-bold text-foreground hover:text-accent transition-colors cursor-pointer">
                      <span>{faq.q}</span>
                      <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0 transition-transform duration-200 group-open:rotate-180 group-open:text-accent" />
                    </summary>
                    <div className="px-4 sm:px-5 pb-5 text-xs text-muted-foreground font-medium leading-relaxed border-t border-border/40 pt-3">
                      {faq.a}
                    </div>
                  </details>
                ))}
              </div>
            </div>
          </section>
        </main>
      </div>

      <SiteFooter />
    </div>
  );
}
