// Excel-style Interactive Spreadsheet Preview Grid for XLSX & ODS Converted Outputs
// Features: Sticky A/B/C column headers, sticky row numbers, formula bar with active cell inspector,
// clickable multi-sheet bottom tabs, search highlight, right-aligned numbers, Copy TSV for Excel, and Fullscreen view.
import { useMemo, useState } from "react";
import {
  Check,
  Copy,
  FileSpreadsheet,
  Maximize2,
  Minimize2,
  Search,
  X,
} from "lucide-react";
import type { PreviewSpreadsheetSheet } from "@/lib/pdf-converters/types";

interface SpreadsheetPreviewViewerProps {
  sheets: PreviewSpreadsheetSheet[];
  fileName: string;
}

function colIndexToLetter(idx: number): string {
  let n = idx + 1;
  let out = "";
  while (n > 0) {
    const rem = (n - 1) % 26;
    out = String.fromCharCode(65 + rem) + out;
    n = Math.floor((n - 1) / 26);
  }
  return out;
}

function isNumericDisplay(val: string): boolean {
  const s = val.trim();
  if (!s) return false;
  const cleaned = s.replace(/[$€£¥₹,\s%()+-]/g, "");
  return cleaned.length > 0 && /^\d+(\.\d+)?$/.test(cleaned);
}

export function SpreadsheetPreviewViewer({
  sheets,
  fileName,
}: SpreadsheetPreviewViewerProps) {
  const [activeSheetIdx, setActiveSheetIdx] = useState(0);
  const [selectedCell, setSelectedCell] = useState<{ r: number; c: number }>({ r: 0, c: 0 });
  const [searchQuery, setSearchQuery] = useState("");
  const [copiedTsv, setCopiedTsv] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const safeSheetIdx = Math.max(0, Math.min(sheets.length - 1, activeSheetIdx));
  const activeSheet = sheets[safeSheetIdx] || { name: "Sheet 1", rows: [] };

  // Compute grid column count (at least 6 columns A-F so it looks like a proper Excel grid)
  const { colCount, colWidths, nonEmptyCells } = useMemo(() => {
    const rawMax = activeSheet.rows.reduce((m, r) => Math.max(m, r.length), 0);
    const cols = Math.max(6, Math.min(40, rawMax));
    const maxLens = new Array<number>(cols).fill(10);
    let filled = 0;

    for (const row of activeSheet.rows) {
      for (let c = 0; c < Math.min(row.length, cols); c++) {
        const text = (row[c] || "").trim();
        if (text) {
          filled++;
          if (text.length > maxLens[c]!) maxLens[c] = Math.min(44, text.length);
        }
      }
    }

    const widths = maxLens.map((len) => Math.max(92, Math.min(280, Math.round(len * 7.8 + 24))));
    return { colCount: cols, colWidths: widths, nonEmptyCells: filled };
  }, [activeSheet]);

  const queryLower = searchQuery.trim().toLowerCase();

  const matchCount = useMemo(() => {
    if (!queryLower) return 0;
    let hits = 0;
    for (const row of activeSheet.rows) {
      for (let c = 0; c < colCount; c++) {
        if ((row[c] || "").toLowerCase().includes(queryLower)) hits++;
      }
    }
    return hits;
  }, [activeSheet.rows, colCount, queryLower]);

  const activeCellValue = activeSheet.rows[selectedCell.r]?.[selectedCell.c] ?? "";
  const activeCellRef = `${colIndexToLetter(selectedCell.c)}${selectedCell.r + 1}`;

  const handleCopySheetAsTsv = async () => {
    try {
      const tsv = activeSheet.rows
        .map((row) =>
          Array.from({ length: colCount }, (_, c) => (row[c] || "").replace(/\t|\r|\n/g, " ")).join("\t")
        )
        .join("\n");
      await navigator.clipboard.writeText(tsv);
      setCopiedTsv(true);
      setTimeout(() => setCopiedTsv(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  // Ensure at least 10 visual rows for authentic spreadsheet framing
  const displayRowCount = Math.max(10, activeSheet.rows.length);

  const viewerContent = (
    <div
      className={`flex flex-col rounded-2xl border border-border bg-background overflow-hidden ${
        isFullscreen ? "h-full" : ""
      }`}
    >
      {/* Top Toolbar: Formula Bar + Search + Copy TSV + Fullscreen */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-secondary/35 px-3 py-2">
        {/* Active Cell Ref + Formula Input Display */}
        <div className="flex items-center gap-1.5 flex-1 min-w-[200px]">
          <span className="inline-flex items-center justify-center rounded-lg border border-[#ff5500]/40 bg-[#ff5500]/12 px-2 py-1 text-[11px] font-mono font-black text-[#ff5500] min-w-[44px] shrink-0">
            {activeCellRef}
          </span>
          <span className="text-[11px] font-mono italic font-bold text-muted-foreground px-1 select-none shrink-0">
            fx
          </span>
          <div
            title={activeCellValue}
            className="flex-1 min-w-0 rounded-lg border border-border bg-card px-2.5 py-1 text-xs font-medium text-foreground truncate min-h-[26px] flex items-center"
          >
            {activeCellValue || <span className="text-muted-foreground/50 italic">Empty cell</span>}
          </div>
        </div>

        {/* Search + Actions */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <div className="flex items-center gap-1 rounded-lg border border-border bg-card px-2 py-1 w-[150px] sm:w-[175px]">
            <Search className="h-3 w-3 text-muted-foreground shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Find in sheet..."
              className="w-full bg-transparent text-[11px] font-semibold text-foreground placeholder:text-muted-foreground outline-none"
            />
            {searchQuery && (
              <>
                <span className="text-[10px] font-mono font-black text-[#ff5500] shrink-0">
                  {matchCount}
                </span>
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={handleCopySheetAsTsv}
            title="Copy current sheet (paste straight into Excel or Google Sheets)"
            className="inline-flex items-center gap-1 rounded-lg border border-border bg-card hover:border-[#ff5500] hover:text-[#ff5500] px-2.5 py-1 text-[11px] font-bold text-foreground transition cursor-pointer"
          >
            {copiedTsv ? (
              <>
                <Check className="h-3 w-3 text-emerald-500" />
                <span className="text-emerald-600 dark:text-emerald-400">Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3 w-3 text-[#ff5500]" />
                <span>Copy Sheet</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setIsFullscreen((v) => !v)}
            title={isFullscreen ? "Exit Fullscreen" : "Fullscreen Spreadsheet"}
            className="inline-flex items-center justify-center rounded-lg border border-border bg-foreground text-background hover:opacity-90 p-1.5 transition cursor-pointer"
          >
            {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {/* Scrollable Excel-Style Grid */}
      <div
        className={`overflow-auto custom-scrollbar bg-white dark:bg-[#111216] ${
          isFullscreen ? "flex-1 min-h-0" : "max-h-[430px]"
        }`}
      >
        <table className="border-collapse table-fixed w-max min-w-full text-xs">
          <colgroup>
            <col style={{ width: "44px" }} />
            {colWidths.map((w, cIdx) => (
              <col key={cIdx} style={{ width: `${w}px` }} />
            ))}
          </colgroup>

          {/* Sticky Column Letters Header (A, B, C...) */}
          <thead className="sticky top-0 z-20">
            <tr>
              <th className="sticky left-0 z-30 h-7 border-b border-r border-border bg-secondary/95 dark:bg-zinc-900 text-[10px] font-mono font-black text-muted-foreground select-none">
                #
              </th>
              {Array.from({ length: colCount }, (_, cIdx) => {
                const isActiveCol = selectedCell.c === cIdx;
                return (
                  <th
                    key={cIdx}
                    className={`h-7 border-b border-r border-border px-2 text-center text-[10.5px] font-mono font-extrabold select-none transition-colors ${
                      isActiveCol
                        ? "bg-[#ff5500]/18 text-[#ff5500] border-b-[#ff5500]"
                        : "bg-secondary/95 dark:bg-zinc-900 text-muted-foreground"
                    }`}
                  >
                    {colIndexToLetter(cIdx)}
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody>
            {Array.from({ length: displayRowCount }, (_, rIdx) => {
              const row = activeSheet.rows[rIdx] || [];
              const isHeaderRow = rIdx === 0 && activeSheet.rows.length > 1;
              const isActiveRow = selectedCell.r === rIdx;

              return (
                <tr
                  key={rIdx}
                  className={
                    isHeaderRow
                      ? "bg-neutral-50/90 dark:bg-zinc-900/80"
                      : rIdx % 2 === 1
                        ? "bg-neutral-50/35 dark:bg-zinc-900/25"
                        : "bg-white dark:bg-[#111216]"
                  }
                >
                  {/* Sticky Row Number Gutter */}
                  <td
                    className={`sticky left-0 z-10 border-b border-r border-border px-1.5 py-1.5 text-center text-[10.5px] font-mono font-bold select-none ${
                      isActiveRow
                        ? "bg-[#ff5500]/18 text-[#ff5500]"
                        : "bg-secondary/80 dark:bg-zinc-900/90 text-muted-foreground"
                    }`}
                  >
                    {rIdx + 1}
                  </td>

                  {Array.from({ length: colCount }, (_, cIdx) => {
                    const cellText = (row[cIdx] || "").trim();
                    const isSelected = selectedCell.r === rIdx && selectedCell.c === cIdx;
                    const isNumeric = !isHeaderRow && isNumericDisplay(cellText);
                    const isMatch =
                      Boolean(queryLower) && cellText.toLowerCase().includes(queryLower);

                    return (
                      <td
                        key={cIdx}
                        onClick={() => setSelectedCell({ r: rIdx, c: cIdx })}
                        title={cellText}
                        className={`border-b border-r border-border/75 px-2.5 py-1.5 align-middle truncate cursor-cell transition-colors ${
                          isNumeric ? "text-right font-mono" : "text-left"
                        } ${
                          isHeaderRow
                            ? "font-extrabold text-foreground"
                            : "font-medium text-foreground/90"
                        } ${
                          isSelected
                            ? "relative z-[5] bg-[#ff5500]/10 ring-2 ring-inset ring-[#ff5500]"
                            : isMatch
                              ? "bg-amber-400/25 dark:bg-amber-500/25 font-bold"
                              : "hover:bg-[#ff5500]/5"
                        }`}
                      >
                        {cellText}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Bottom Excel-Style Sheet Tabs Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-secondary/45 px-2.5 py-1.5">
        <div className="flex items-center gap-1 overflow-x-auto max-w-full py-0.5">
          {sheets.map((sheet, idx) => {
            const isActive = idx === safeSheetIdx;
            return (
              <button
                key={`${sheet.name}-${idx}`}
                type="button"
                onClick={() => {
                  setActiveSheetIdx(idx);
                  setSelectedCell({ r: 0, c: 0 });
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-extrabold transition cursor-pointer shrink-0 ${
                  isActive
                    ? "border-[#ff5500] bg-card text-[#ff5500] shadow-xs"
                    : "border-transparent bg-transparent text-muted-foreground hover:bg-card/70 hover:text-foreground"
                }`}
              >
                <FileSpreadsheet className="h-3 w-3 shrink-0" />
                <span>{sheet.name}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 text-[10px] font-mono font-bold text-muted-foreground shrink-0 px-1">
          <span>
            {activeSheet.rows.length} rows × {colCount} cols
          </span>
          <span>•</span>
          <span>{nonEmptyCells} filled cells</span>
        </div>
      </div>
    </div>
  );

  if (isFullscreen) {
    return (
      <div className="fixed inset-0 z-[9990] bg-background/95 backdrop-blur-sm p-4 sm:p-6 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#ff5500] text-white">
              <FileSpreadsheet className="h-4 w-4" />
            </span>
            <div>
              <div className="text-sm font-black text-foreground">{fileName}</div>
              <div className="text-[11px] text-muted-foreground">
                Fullscreen Spreadsheet Preview • {sheets.length} sheet{sheets.length === 1 ? "" : "s"}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsFullscreen(false)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card hover:border-[#ff5500] hover:text-[#ff5500] px-3 py-1.5 text-xs font-extrabold text-foreground cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
            <span>Close</span>
          </button>
        </div>
        <div className="flex-1 min-h-0">{viewerContent}</div>
      </div>
    );
  }

  return viewerContent;
}
