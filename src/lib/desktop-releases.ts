/**
 * Verified standalone Windows desktop installer catalog for bg.tools.
 * Keep file names, byte sizes, and SHA-256 hashes synchronized with desktop/release/manifest.json.
 * (BG. Suite is intentionally omitted until a unified suite build is released.)
 */

export interface DesktopReleaseRequirements {
  os: string;
  architecture: string;
  processor: string;
  memory: string;
  storage: string;
  display: string;
  installerType: string;
  network: string;
}

export interface DesktopReleaseEntry {
  id: "bg-pdf" | "bg-images";
  name: string;
  shortName: string;
  tagline: string;
  fileName: string;
  downloadPath: string;
  version: string;
  platform: "windows-x64";
  platformLabel: string;
  sizeBytes: number;
  sizeMB: number;
  sha256: string;
  releasedDate: string;
  highlights: string[];
  requirements: DesktopReleaseRequirements;
}

export const DESKTOP_WINDOWS_RELEASES: Record<"bg-pdf" | "bg-images", DesktopReleaseEntry> = {
  "bg-pdf": {
    id: "bg-pdf",
    name: "Bg. PDF",
    shortName: "Bg. PDF for Windows",
    tagline:
      "Fast standalone Windows PDF reader, editor, signer, organizer, and document converter with 16 built-in PDF tools.",
    fileName: "BG-PDF-Setup-1.0.0.exe",
    downloadPath: "/downloads/BG-PDF-Setup-1.0.0.exe",
    version: "1.0.0",
    platform: "windows-x64",
    platformLabel: "Windows 10 / 11 (64-bit x64)",
    sizeBytes: 111074681,
    sizeMB: 105.93,
    sha256: "ce3257caa984c94ef8be8d22c5b04eec48abaa50ebcd74fdfc1f00f8994fdc55",
    releasedDate: "2026-12-18",
    highlights: [
      "Fast local PDF viewer with selectable text, Ctrl+F search, smooth zoom & page thumbnails",
      "All 16 PDF tools: Edit, Sign, Annotate, Redact, Crop, Resize, Rotate, Merge, Split, Compress, Watermark, Page Numbers, Metadata, Extract, Protect, Unlock & Flatten",
      "Save & Convert PDF to Word, Excel, PowerPoint, PNG, JPG, SVG, TXT, HTML, EPUB & PDF/A",
      "Custom Print Setup & N-up Page Layout dialog plus 2-step OTP bg.tools account sync",
    ],
    requirements: {
      os: "Windows 10 (version 1903 or newer) / Windows 11",
      architecture: "64-bit (x86_64 / x64)",
      processor: "64-bit dual-core CPU (2.0 GHz or faster recommended)",
      memory: "4 GB RAM minimum (8 GB recommended for 100+ page documents)",
      storage: "320 MB free disk space (105.93 MB installer + installed app)",
      display: "1280 × 720 minimum screen resolution",
      installerType: "Per-user NSIS Windows Setup (.exe) — no admin rights required",
      network: "100% offline PDF reading, editing & conversion; internet optional for account sync",
    },
  },
  "bg-images": {
    id: "bg-images",
    name: "Bg. Images",
    shortName: "Bg. Images for Windows",
    tagline:
      "Standalone Windows photo viewer, batch editor, Pro Layers & Brush Studio, format converter, and AI background remover.",
    fileName: "BG-Images-Setup-1.0.0.exe",
    downloadPath: "/downloads/BG-Images-Setup-1.0.0.exe",
    version: "1.0.0",
    platform: "windows-x64",
    platformLabel: "Windows 10 / 11 (64-bit x64)",
    sizeBytes: 111261650,
    sizeMB: 106.11,
    sha256: "0f14c71bd47e2a6cbba7c910d9a8e9d0a6a5b6f4569890e518f6ce249b9bcd78",
    releasedDate: "2026-12-18",
    highlights: [
      "Instant folder photo browsing with keyboard navigation, thumbnail scroller & smooth mouse-wheel zoom",
      "Crop, Resize, Adjust, Compress, Rotate, Watermark, OCR, Blur Faces, Color Picker & Pro Layers/Brush Studio",
      "Save & Convert to PNG, JPG, WebP, AVIF, BMP, ICO, or PDF + Custom Print Studio with N-up photo sheets",
      "AI Background Remover & AI Upscaler synced with your bg.tools account & 2-step OTP login",
    ],
    requirements: {
      os: "Windows 10 (version 1903 or newer) / Windows 11",
      architecture: "64-bit (x86_64 / x64)",
      processor: "64-bit dual-core CPU (quad-core recommended for batch folders)",
      memory: "4 GB RAM minimum (8 GB recommended for high-resolution 4K studio layers)",
      storage: "320 MB free disk space (106.11 MB installer + installed app)",
      display: "1280 × 720 minimum screen resolution (GPU acceleration supported)",
      installerType: "Per-user NSIS Windows Setup (.exe) — no admin rights required",
      network: "Local editing & conversion work offline; internet required for Cloud AI tools & credit sync",
    },
  },
};

export const ALLOWED_DOWNLOAD_FILES: Record<
  string,
  { fileName: string; contentType: string; releaseId?: "bg-pdf" | "bg-images" }
> = {
  "BG-Images-Setup-1.0.0.exe": {
    fileName: "BG-Images-Setup-1.0.0.exe",
    contentType: "application/vnd.microsoft.portable-executable",
    releaseId: "bg-images",
  },
  "BG-PDF-Setup-1.0.0.exe": {
    fileName: "BG-PDF-Setup-1.0.0.exe",
    contentType: "application/vnd.microsoft.portable-executable",
    releaseId: "bg-pdf",
  },
  "manifest.json": {
    fileName: "manifest.json",
    contentType: "application/json; charset=utf-8",
  },
};
