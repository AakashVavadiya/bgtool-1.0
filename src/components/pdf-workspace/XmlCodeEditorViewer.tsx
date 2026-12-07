// VS Code-style Syntax-Highlighted XML Viewer & Full-Screen Code Editor:
// - Token-accurate XML coloring (declarations, namespaces, tag names, attributes, string values, comments, text values)
// - Line number gutter, live XML well-formedness check, XML pretty-formatter, search bar, word wrap, Dark+/Light+ themes
// - Full-screen portal editor with live syntax-colored editing, Tab indentation, Copy & Download .xml
import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Check,
  CheckCircle2,
  Code2,
  Copy,
  Download,
  Maximize2,
  RotateCcw,
  Search,
  Sparkles,
  Sun,
  Moon,
  WrapText,
  X,
  AlertTriangle,
  Pencil,
} from "lucide-react";

export interface XmlCodeEditorViewerProps {
  xml: string;
  onChange?: ((nextXml: string) => void) | undefined;
  fileName?: string | undefined;
  subtitle?: string | undefined;
  onDownloadXml?: ((xmlToDownload: string) => void) | undefined;
  /** Initial height class for inline view */
  inlineHeightClass?: string | undefined;
  /** Optional exact outer height in px (e.g. synced to adjacent PDF preview card in Split View) */
  fixedOuterHeightPx?: number | undefined;
  /** Optional external control for fullscreen modal */
  isFullscreenOpen?: boolean | undefined;
  onFullscreenOpenChange?: ((open: boolean) => void) | undefined;
}

/**
 * Pretty-format XML string with clean 2-space indentation.
 */
export function formatXmlPretty(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  try {
    // Normalize inter-tag whitespace without touching text nodes inside leaf tags
    const reg = /(>)\s*(<)(\/*)/g;
    const normalized = trimmed.replace(reg, "$1\n$2$3");
    const lines = normalized.split("\n");
    let indent = 0;
    const out: string[] = [];

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) continue;

      const isClosing = /^<\/[^>]+>$/.test(line);
      const isOpening = /^<[^!?/][^>]*[^/]>$/.test(line) && !/<\/[^>]+>$/.test(line);

      if (isClosing) {
        indent = Math.max(0, indent - 1);
      }

      out.push(`${"  ".repeat(indent)}${line}`);

      if (isOpening) {
        indent += 1;
      }
    }
    return out.join("\n");
  } catch {
    return raw;
  }
}

/**
 * Lightweight browser XML syntax validation via DOMParser.
 */
function validateXmlSyntax(xml: string): { valid: boolean; error?: string } {
  if (!xml.trim()) return { valid: false, error: "Empty XML document" };
  if (typeof DOMParser === "undefined") return { valid: true };
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(xml, "application/xml");
    const errNode = doc.querySelector("parsererror");
    if (errNode) {
      const msg = (errNode.textContent || "Invalid XML syntax").replace(/\s+/g, " ").trim();
      return { valid: false, error: msg.slice(0, 140) };
    }
    return { valid: true };
  } catch {
    return { valid: true };
  }
}

interface Palette {
  bg: string;
  gutterBg: string;
  gutterText: string;
  border: string;
  headerBg: string;
  statusBg: string;
  bracket: string;
  nsPrefix: string;
  tagName: string;
  attrName: string;
  attrVal: string;
  declaration: string;
  comment: string;
  text: string;
  number: string;
  matchBg: string;
}

const VSCODE_DARK: Palette = {
  bg: "#1e1e1e",
  gutterBg: "#181818",
  gutterText: "#6e7681",
  border: "#2d2d30",
  headerBg: "#252526",
  statusBg: "#007acc",
  bracket: "#808080",
  nsPrefix: "#4ec9b0",
  tagName: "#569cd6",
  attrName: "#9cdcfe",
  attrVal: "#ce9178",
  declaration: "#c586c0",
  comment: "#6a9955",
  text: "#e5e7eb",
  number: "#b5cea8",
  matchBg: "rgba(255, 166, 0, 0.35)",
};

const VSCODE_LIGHT: Palette = {
  bg: "#ffffff",
  gutterBg: "#f6f7f9",
  gutterText: "#8a94a6",
  border: "#e2e5ec",
  headerBg: "#f3f4f6",
  statusBg: "#ff5500",
  bracket: "#6b7280",
  nsPrefix: "#0f766e",
  tagName: "#0550ae",
  attrName: "#b91c1c",
  attrVal: "#047857",
  declaration: "#7e22ce",
  comment: "#15803d",
  text: "#111827",
  number: "#0369a1",
  matchBg: "rgba(255, 166, 0, 0.35)",
};

/**
 * Render one line of XML with authentic VS Code syntax coloring.
 */
function renderColoredXmlLine(
  line: string,
  palette: Palette,
  searchQuery: string,
  lineIdx: number
): React.ReactNode {
  if (!line) return "\u00A0";

  const nodes: React.ReactNode[] = [];
  // Tokenize XML comments, processing instructions (<?xml ... ?>), CDATA, tags, and text nodes
  const tokenRegex = /(<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<!\[CDATA\[[\s\S]*?\]\]>|<\/?[^>]+>|[^<]+)/g;
  let match: RegExpExecArray | null;
  let key = 0;

  const highlightSearch = (str: string, color: string): React.ReactNode => {
    const q = searchQuery.trim();
    if (!q) {
      return (
        <span key={`${lineIdx}-${key++}`} style={{ color }}>
          {str}
        </span>
      );
    }
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const parts = str.split(new RegExp(`(${escaped})`, "gi"));
    return (
      <span key={`${lineIdx}-${key++}`} style={{ color }}>
        {parts.map((p, idx) =>
          idx % 2 === 1 ? (
            <mark
              key={idx}
              style={{
                backgroundColor: palette.matchBg,
                color: "inherit",
                borderRadius: "2px",
              }}
            >
              {p}
            </mark>
          ) : (
            p
          )
        )}
      </span>
    );
  };

  while ((match = tokenRegex.exec(line)) !== null) {
    const tok = match[0];

    // 1. Comment
    if (tok.startsWith("<!--")) {
      nodes.push(highlightSearch(tok, palette.comment));
      continue;
    }

    // 2. XML Processing Instruction <?xml version="1.0" ... ?>
    if (tok.startsWith("<?")) {
      const piMatch = tok.match(/^(<\?)([\w:-]+)([\s\S]*?)(\?>)$/);
      if (piMatch) {
        nodes.push(
          <span key={`${lineIdx}-${key++}`} style={{ color: palette.declaration }}>
            {piMatch[1]}
            {piMatch[2]}
          </span>
        );
        // Color attributes inside <?xml ... ?>
        const attrArea = piMatch[3] || "";
        const attrRe = /(\s+)([\w:-]+)(=)("[^"]*"|'[^']*')/g;
        let lastIdx = 0;
        let am: RegExpExecArray | null;
        while ((am = attrRe.exec(attrArea)) !== null) {
          if (am.index > lastIdx) {
            nodes.push(highlightSearch(attrArea.slice(lastIdx, am.index), palette.text));
          }
          nodes.push(
            <span key={`${lineIdx}-${key++}`}>{am[1]}</span>,
            highlightSearch(am[2]!, palette.attrName),
            <span key={`${lineIdx}-${key++}`} style={{ color: palette.bracket }}>
              {am[3]}
            </span>,
            highlightSearch(am[4]!, palette.attrVal)
          );
          lastIdx = am.index + am[0].length;
        }
        if (lastIdx < attrArea.length) {
          nodes.push(highlightSearch(attrArea.slice(lastIdx), palette.text));
        }
        nodes.push(
          <span key={`${lineIdx}-${key++}`} style={{ color: palette.declaration }}>
            {piMatch[4]}
          </span>
        );
      } else {
        nodes.push(highlightSearch(tok, palette.declaration));
      }
      continue;
    }

    // 3. Opening, closing, or self-closing tag
    if (tok.startsWith("<")) {
      const tagMatch = tok.match(/^(<\/?)([\w.-]+(?::[\w.-]+)?)([\s\S]*?)(\/?>)$/);
      if (tagMatch) {
        const openBracket = tagMatch[1]!;
        const fullTagName = tagMatch[2]!;
        const attrArea = tagMatch[3] || "";
        const closeBracket = tagMatch[4]!;

        nodes.push(
          <span key={`${lineIdx}-${key++}`} style={{ color: palette.bracket }}>
            {openBracket}
          </span>
        );

        // Split namespace prefix (e.g. rsm:CrossIndustryInvoice -> rsm + : + CrossIndustryInvoice)
        const colonIdx = fullTagName.indexOf(":");
        if (colonIdx > 0) {
          nodes.push(
            highlightSearch(fullTagName.slice(0, colonIdx), palette.nsPrefix),
            <span key={`${lineIdx}-${key++}`} style={{ color: palette.bracket }}>
              :
            </span>,
            highlightSearch(fullTagName.slice(colonIdx + 1), palette.tagName)
          );
        } else {
          nodes.push(highlightSearch(fullTagName, palette.tagName));
        }

        // Color attributes cleanly
        if (attrArea) {
          const attrRe = /(\s+)([\w.:-]+)(=)("[^"]*"|'[^']*')/g;
          let lastIdx = 0;
          let am: RegExpExecArray | null;
          while ((am = attrRe.exec(attrArea)) !== null) {
            if (am.index > lastIdx) {
              nodes.push(highlightSearch(attrArea.slice(lastIdx, am.index), palette.text));
            }
            nodes.push(
              <span key={`${lineIdx}-${key++}`}>{am[1]}</span>,
              highlightSearch(am[2]!, palette.attrName),
              <span key={`${lineIdx}-${key++}`} style={{ color: palette.bracket }}>
                {am[3]}
              </span>,
              highlightSearch(am[4]!, palette.attrVal)
            );
            lastIdx = am.index + am[0].length;
          }
          if (lastIdx < attrArea.length) {
            nodes.push(highlightSearch(attrArea.slice(lastIdx), palette.text));
          }
        }

        nodes.push(
          <span key={`${lineIdx}-${key++}`} style={{ color: palette.bracket }}>
            {closeBracket}
          </span>
        );
      } else {
        nodes.push(highlightSearch(tok, palette.tagName));
      }
      continue;
    }

    // 4. Plain text node (highlight numeric values in VS Code number green)
    const isNumericValue = /^\s*-?\d+(?:[.,]\d+)?\s*$/.test(tok);
    nodes.push(highlightSearch(tok, isNumericValue ? palette.number : palette.text));
  }

  return nodes;
}

export function XmlCodeEditorViewer({
  xml,
  onChange,
  fileName = "factur-x.xml",
  subtitle = "EN 16931 / ZUGFeRD XML",
  onDownloadXml,
  inlineHeightClass = "h-[520px]",
  fixedOuterHeightPx,
  isFullscreenOpen: controlledFullscreen,
  onFullscreenOpenChange,
}: XmlCodeEditorViewerProps) {
  const [internalFullscreen, setInternalFullscreen] = useState(false);
  const isFullscreen =
    controlledFullscreen !== undefined ? controlledFullscreen : internalFullscreen;
  const setFullscreen = (open: boolean) => {
    if (onFullscreenOpenChange) onFullscreenOpenChange(open);
    else setInternalFullscreen(open);
  };

  const [isDarkTheme, setIsDarkTheme] = useState(true);
  const [wordWrap, setWordWrap] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [copied, setCopied] = useState(false);
  const [isEditingFullscreen, setIsEditingFullscreen] = useState(true);
  const [originalXmlSnapshot] = useState(xml);
  const [cursorPos, setCursorPos] = useState<{ line: number; col: number }>({ line: 1, col: 1 });

  const fsTextareaRef = useRef<HTMLTextAreaElement>(null);
  const fsHighlightRef = useRef<HTMLDivElement>(null);
  const fsGutterRef = useRef<HTMLDivElement>(null);

  const palette = isDarkTheme ? VSCODE_DARK : VSCODE_LIGHT;
  const lines = useMemo(() => xml.split(/\r?\n/), [xml]);
  const xmlSizeKb = (new Blob([xml]).size / 1024).toFixed(1);
  const validation = useMemo(() => validateXmlSyntax(xml), [xml]);

  const searchMatchCount = useMemo(() => {
    const q = searchQuery.trim();
    if (!q) return 0;
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return (xml.match(new RegExp(escaped, "gi")) || []).length;
  }, [xml, searchQuery]);

  // Lock body scroll & Escape to close fullscreen editor
  useEffect(() => {
    if (!isFullscreen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setFullscreen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [isFullscreen]);

  const handleCopy = () => {
    navigator.clipboard.writeText(xml);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    if (onDownloadXml) {
      onDownloadXml(xml);
      return;
    }
    const blob = new Blob([xml], { type: "application/xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  };

  const handleFormat = () => {
    if (!onChange) return;
    onChange(formatXmlPretty(xml));
  };

  const syncFullscreenScroll = (e: React.UIEvent<HTMLTextAreaElement>) => {
    const { scrollTop, scrollLeft } = e.currentTarget;
    if (fsHighlightRef.current) {
      fsHighlightRef.current.scrollTop = scrollTop;
      fsHighlightRef.current.scrollLeft = scrollLeft;
    }
    if (fsGutterRef.current) {
      fsGutterRef.current.scrollTop = scrollTop;
    }
  };

  const updateCursorMeta = (el: HTMLTextAreaElement) => {
    const upto = el.value.slice(0, el.selectionStart || 0);
    const parts = upto.split("\n");
    setCursorPos({
      line: parts.length,
      col: (parts[parts.length - 1]?.length || 0) + 1,
    });
  };

  const handleTextareaKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Tab" && onChange) {
      e.preventDefault();
      const el = e.currentTarget;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const next = `${xml.slice(0, start)}  ${xml.slice(end)}`;
      onChange(next);
      requestAnimationFrame(() => {
        el.selectionStart = el.selectionEnd = start + 2;
        updateCursorMeta(el);
      });
    }
  };

  return (
    <>
      {/* ==================== INLINE VS CODE XML VIEWER ==================== */}
      <div
        className="rounded-3xl border overflow-hidden shadow-xl flex flex-col"
        style={{
          backgroundColor: palette.bg,
          borderColor: palette.border,
          ...(fixedOuterHeightPx ? { height: `${fixedOuterHeightPx}px` } : {}),
        }}
      >
        {/* VS Code Window Title & Action Bar */}
        <div
          className="flex flex-wrap items-center justify-between gap-1.5 px-3 py-2 border-b shrink-0"
          style={{ backgroundColor: palette.headerBg, borderColor: palette.border }}
        >
          <div className="flex items-center gap-1.5 min-w-0">
            <div className="flex items-center gap-1 shrink-0">
              <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f56]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#ffbd2e]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#27c93f]" />
            </div>
            <Code2 className="h-3.5 w-3.5 text-[#ff5500] ml-0.5 shrink-0" />
            <span
              className="font-mono text-[11px] font-bold truncate"
              style={{ color: palette.text }}
              title={fileName}
            >
              {fileName}
            </span>
            <span
              className={`hidden sm:inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[9.5px] font-bold shrink-0 ${
                validation.valid
                  ? "bg-emerald-500/15 text-emerald-400"
                  : "bg-red-500/15 text-red-400"
              }`}
            >
              {validation.valid ? (
                <>
                  <CheckCircle2 className="h-2.5 w-2.5" />
                  <span>Valid XML</span>
                </>
              ) : (
                <>
                  <AlertTriangle className="h-2.5 w-2.5" />
                  <span>Check XML</span>
                </>
              )}
            </span>
          </div>

          <div className="flex items-center gap-1 flex-wrap">
            <button
              type="button"
              onClick={() => setIsDarkTheme((d) => !d)}
              title={isDarkTheme ? "Switch to VS Code Light+" : "Switch to VS Code Dark+"}
              className="p-1 rounded-lg border transition cursor-pointer"
              style={{ borderColor: palette.border, color: palette.text }}
            >
              {isDarkTheme ? <Sun className="h-3 w-3 text-amber-400" /> : <Moon className="h-3 w-3" />}
            </button>

            <button
              type="button"
              onClick={() => setWordWrap((w) => !w)}
              title="Toggle Word Wrap"
              className={`p-1 rounded-lg border transition cursor-pointer ${
                wordWrap ? "bg-[#ff5500]/20 text-[#ff5500] border-[#ff5500]/50" : ""
              }`}
              style={!wordWrap ? { borderColor: palette.border, color: palette.text } : undefined}
            >
              <WrapText className="h-3 w-3" />
            </button>

            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10.5px] font-bold transition cursor-pointer"
              style={{ borderColor: palette.border, color: palette.text }}
            >
              {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
              <span>{copied ? "Copied" : "Copy"}</span>
            </button>

            <button
              type="button"
              onClick={() => setFullscreen(true)}
              className="inline-flex items-center gap-1 rounded-lg bg-[#ff5500] hover:bg-[#e04b00] text-white px-2.5 py-1 text-[10.5px] font-extrabold shadow-sm transition cursor-pointer"
              title="Open full-screen VS Code XML Editor"
            >
              <Maximize2 className="h-3 w-3" />
              <span>Full Editor</span>
            </button>

            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white px-2 py-1 text-[10.5px] font-extrabold transition cursor-pointer"
              title="Download XML file"
            >
              <Download className="h-3 w-3" />
              <span className="hidden sm:inline">XML</span>
            </button>
          </div>
        </div>

        {/* Colored Code Area with Line Numbers Gutter (strictly bounded height — internal scroll) */}
        <div
          className={`relative overflow-auto custom-scrollbar font-mono text-[11.5px] leading-[1.6] ${
            fixedOuterHeightPx ? "flex-1 min-h-0" : inlineHeightClass
          }`}
        >
          <div className="flex min-w-max min-h-full">
            {/* Line numbers column */}
            <div
              className="sticky left-0 z-10 select-none text-right px-3 py-3 border-r shrink-0"
              style={{
                backgroundColor: palette.gutterBg,
                color: palette.gutterText,
                borderColor: palette.border,
              }}
            >
              {lines.map((_, i) => (
                <div key={i} className="leading-[1.6]">
                  {i + 1}
                </div>
              ))}
            </div>

            {/* Colored XML code lines */}
            <div
              className={`flex-1 px-4 py-3 ${
                wordWrap ? "whitespace-pre-wrap break-all" : "whitespace-pre"
              }`}
            >
              {lines.map((line, i) => (
                <div key={i} className="leading-[1.6]">
                  {renderColoredXmlLine(line, palette, searchQuery, i)}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* VS Code Bottom Status Strip */}
        <div
          className="flex flex-wrap items-center justify-between gap-2 px-4 py-1 text-[10.5px] font-mono font-semibold text-white"
          style={{ backgroundColor: palette.statusBg }}
        >
          <div className="flex items-center gap-3">
            <span>{subtitle}</span>
            <span>•</span>
            <span>{lines.length} lines</span>
            <span>•</span>
            <span>{xmlSizeKb} KB</span>
          </div>
          <div className="flex items-center gap-3">
            <span>UTF-8</span>
            <span>XML</span>
          </div>
        </div>
      </div>

      {/* ==================== FULL-SCREEN VS CODE XML EDITOR MODAL ==================== */}
      {isFullscreen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[99996] flex flex-col"
            style={{ backgroundColor: palette.bg, color: palette.text }}
          >
            {/* Full-Screen VS Code Top Command Bar */}
            <header
              className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b shrink-0"
              style={{ backgroundColor: palette.headerBg, borderColor: palette.border }}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#ff5500] text-white shrink-0">
                  <Code2 className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs sm:text-sm font-black truncate">
                      {fileName}
                    </span>
                    <span className="hidden md:inline-block rounded bg-[#ff5500]/15 px-1.5 py-0.5 text-[10px] font-bold text-[#ff5500]">
                      {subtitle}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        validation.valid
                          ? "bg-emerald-500/15 text-emerald-400"
                          : "bg-red-500/15 text-red-400"
                      }`}
                      title={validation.error || "XML syntax is valid"}
                    >
                      {validation.valid ? (
                        <>
                          <CheckCircle2 className="h-3 w-3" />
                          <span>Valid XML</span>
                        </>
                      ) : (
                        <>
                          <AlertTriangle className="h-3 w-3" />
                          <span>XML Error</span>
                        </>
                      )}
                    </span>
                  </div>
                </div>
              </div>

              {/* Search + Editor Tools */}
              <div className="flex items-center gap-1.5 flex-wrap">
                {/* Inline Find Box */}
                <div
                  className="flex items-center gap-1.5 rounded-lg border px-2 py-1 text-xs"
                  style={{ borderColor: palette.border, backgroundColor: palette.bg }}
                >
                  <Search className="h-3.5 w-3.5 opacity-60 shrink-0" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Find in XML..."
                    className="w-28 sm:w-36 bg-transparent text-xs font-mono outline-none"
                    style={{ color: palette.text }}
                  />
                  {searchQuery && (
                    <span className="text-[10px] font-mono opacity-70 shrink-0">
                      {searchMatchCount}
                    </span>
                  )}
                </div>

                {onChange && (
                  <>
                    <button
                      type="button"
                      onClick={() => setIsEditingFullscreen((v) => !v)}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                        isEditingFullscreen
                          ? "border-[#ff5500] bg-[#ff5500]/15 text-[#ff5500]"
                          : ""
                      }`}
                      style={
                        !isEditingFullscreen
                          ? { borderColor: palette.border, color: palette.text }
                          : undefined
                      }
                      title="Toggle live XML editing"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>{isEditingFullscreen ? "Edit Mode" : "Read Only"}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleFormat}
                      className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition cursor-pointer"
                      style={{ borderColor: palette.border, color: palette.text }}
                      title="Pretty-format XML indentation"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-[#ff5500]" />
                      <span className="hidden sm:inline">Format</span>
                    </button>

                    {xml !== originalXmlSnapshot && (
                      <button
                        type="button"
                        onClick={() => onChange(originalXmlSnapshot)}
                        className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition cursor-pointer"
                        style={{ borderColor: palette.border, color: palette.text }}
                        title="Reset edits to original generated XML"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">Reset</span>
                      </button>
                    )}
                  </>
                )}

                <button
                  type="button"
                  onClick={() => setWordWrap((w) => !w)}
                  className={`p-1.5 rounded-lg border transition cursor-pointer ${
                    wordWrap ? "border-[#ff5500] bg-[#ff5500]/15 text-[#ff5500]" : ""
                  }`}
                  style={!wordWrap ? { borderColor: palette.border, color: palette.text } : undefined}
                  title="Toggle Word Wrap"
                >
                  <WrapText className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() => setIsDarkTheme((d) => !d)}
                  className="p-1.5 rounded-lg border transition cursor-pointer"
                  style={{ borderColor: palette.border, color: palette.text }}
                  title={isDarkTheme ? "Light+ Theme" : "Dark+ Theme"}
                >
                  {isDarkTheme ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
                </button>

                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-bold transition cursor-pointer"
                  style={{ borderColor: palette.border, color: palette.text }}
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copied ? "Copied!" : "Copy"}</span>
                </button>

                <button
                  type="button"
                  onClick={handleDownload}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#ff5500] hover:bg-[#e04b00] text-white px-3.5 py-1.5 text-xs font-extrabold shadow transition cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download XML</span>
                </button>

                <button
                  type="button"
                  onClick={() => setFullscreen(false)}
                  className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition cursor-pointer"
                  style={{ borderColor: palette.border, color: palette.text }}
                  title="Close Full Editor (ESC)"
                >
                  <X className="h-4 w-4" />
                  <span className="hidden sm:inline">Close</span>
                </button>
              </div>
            </header>

            {!validation.valid && validation.error && (
              <div className="bg-red-500/15 border-b border-red-500/30 px-4 py-1.5 text-xs font-mono text-red-400 flex items-center gap-2 shrink-0">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{validation.error}</span>
              </div>
            )}

            {/* Main VS Code Editor Surface: Synchronized Line Gutter + Syntax-Colored Live Editor */}
            <div className="relative flex-1 min-h-0 flex overflow-hidden font-mono text-[13px] leading-[1.65]">
              {/* Line Numbers Gutter */}
              <div
                ref={fsGutterRef}
                className="w-14 shrink-0 overflow-hidden select-none text-right pr-3 pl-2 py-4 border-r"
                style={{
                  backgroundColor: palette.gutterBg,
                  color: palette.gutterText,
                  borderColor: palette.border,
                }}
              >
                {lines.map((_, i) => (
                  <div
                    key={i}
                    className={`leading-[1.65] ${
                      i + 1 === cursorPos.line ? "font-bold text-[#ff5500]" : ""
                    }`}
                  >
                    {i + 1}
                  </div>
                ))}
              </div>

              {/* Layered Highlighted Code + Interactive Transparent Textarea */}
              <div className="relative flex-1 min-w-0 overflow-hidden">
                {/* Colored visual layer */}
                <div
                  ref={fsHighlightRef}
                  aria-hidden="true"
                  className={`absolute inset-0 overflow-auto p-4 pointer-events-none ${
                    wordWrap ? "whitespace-pre-wrap break-all" : "whitespace-pre"
                  }`}
                >
                  {lines.map((line, i) => (
                    <div key={i} className="leading-[1.65]">
                      {renderColoredXmlLine(line, palette, searchQuery, i)}
                    </div>
                  ))}
                </div>

                {/* Live editing layer (only when editable & onChange provided) */}
                {onChange && isEditingFullscreen ? (
                  <textarea
                    ref={fsTextareaRef}
                    value={xml}
                    onChange={(e) => {
                      onChange(e.target.value);
                      updateCursorMeta(e.target);
                    }}
                    onScroll={syncFullscreenScroll}
                    onKeyDown={handleTextareaKeyDown}
                    onClick={(e) => updateCursorMeta(e.currentTarget)}
                    onKeyUp={(e) => updateCursorMeta(e.currentTarget)}
                    spellCheck={false}
                    autoCapitalize="off"
                    autoCorrect="off"
                    wrap={wordWrap ? "soft" : "off"}
                    className={`absolute inset-0 w-full h-full p-4 bg-transparent text-transparent resize-none outline-none overflow-auto custom-scrollbar selection:bg-[#264f78]/60 ${
                      wordWrap ? "whitespace-pre-wrap break-all" : "whitespace-pre"
                    }`}
                    style={{
                      caretColor: "#ff5500",
                    }}
                  />
                ) : (
                  <div
                    onScroll={(e) => {
                      if (fsGutterRef.current) {
                        fsGutterRef.current.scrollTop = e.currentTarget.scrollTop;
                      }
                    }}
                    className={`absolute inset-0 overflow-auto p-4 custom-scrollbar ${
                      wordWrap ? "whitespace-pre-wrap break-all" : "whitespace-pre"
                    }`}
                  >
                    {lines.map((line, i) => (
                      <div key={i} className="leading-[1.65]">
                        {renderColoredXmlLine(line, palette, searchQuery, i)}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* VS Code Bottom Status Bar */}
            <footer
              className="flex flex-wrap items-center justify-between gap-2 px-4 py-1 text-[11px] font-mono font-semibold text-white shrink-0"
              style={{ backgroundColor: palette.statusBg }}
            >
              <div className="flex items-center gap-3">
                <span>{isDarkTheme ? "VS Code Dark+" : "VS Code Light+"}</span>
                <span>•</span>
                <span>
                  Ln {cursorPos.line}, Col {cursorPos.col}
                </span>
                <span>•</span>
                <span>{lines.length} lines</span>
                <span>•</span>
                <span>{xmlSizeKb} KB</span>
              </div>
              <div className="flex items-center gap-3">
                <span>Spaces: 2</span>
                <span>UTF-8</span>
                <span>XML ({subtitle})</span>
              </div>
            </footer>
          </div>,
          document.body
        )}
    </>
  );
}
