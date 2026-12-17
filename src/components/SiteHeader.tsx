import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { ThemeToggle } from "@/components/ThemeToggle";
import { AdminStore, type PurchasePlanConfig, type UiEditSettings } from "@/admin/lib/admin-store";
import { AuthUser, type CurrentUser } from "@/lib/auth-user";
import { REALTIME_EVENT_NAME } from "@/lib/telemetry";
import { Wand2, LogOut, ChevronDown, Menu, X, ArrowRight, Settings, Key, Search, Layers, FileText } from "lucide-react";
import { TokenCoin } from "@/components/TokenCoins";
import { GlobalSearchDialog } from "@/components/GlobalSearchDialog";
import { getAvatarUrl } from "@/lib/profile-avatars";

const links = [
  { label: "Home.", to: "/" },
  { label: "Models.", to: "/models" },
  { label: "Tools.", to: "/tools" },
  { label: "Pricing.", to: "/pricing" },
  { label: "Download.", to: "/download" },
  { label: "FAQ.", to: "/faq" },
] as const;

function renderTabLabel(label: string) {
  if (label === "FAQ.") {
    return (
      <span className="notranslate">
        FAQ<span className="text-accent font-bold">.</span>
      </span>
    );
  }
  if (label.endsWith(".")) {
    return (
      <>
        {label.slice(0, -1)}
        <span className="text-accent font-bold">.</span>
      </>
    );
  }
  return label;
}

const announcementColors: Record<string, string> = {
  amber: "bg-amber-500 text-amber-950 hover:bg-amber-400",
  emerald: "bg-emerald-600 text-white hover:bg-emerald-500",
  indigo: "bg-indigo-600 text-white hover:bg-indigo-500",
  rose: "bg-rose-600 text-white hover:bg-rose-500",
  violet: "bg-violet-600 text-white hover:bg-violet-500",
};

export function SiteHeader({ floating = false }: { floating?: boolean }) {
  const navigate = useNavigate();
  const routerState = useRouterState();
  const isSearchPage = routerState.location.pathname === "/search";

  const [uiSettings, setUiSettings] = useState<UiEditSettings>(() => AdminStore.getUiSettings());
  const [activeOffer, setActiveOffer] = useState<PurchasePlanConfig | null>(() => AdminStore.getActiveFestivalOffer());
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(() => AuthUser.getCurrentUser());
  const [profileOpen, setProfileOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toolsMenuOpen, setToolsMenuOpen] = useState(false);
  const [mobileToolsOpen, setMobileToolsOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const toolsMenuRef = useRef<HTMLDivElement>(null);

  const handleSearchToggle = () => {
    navigate({ to: "/search" });
  };

  useEffect(() => {
    setMounted(true);
    const update = () => {
      setUiSettings(AdminStore.getUiSettings());
      setActiveOffer(AdminStore.getActiveFestivalOffer());
      setCurrentUser(AuthUser.getCurrentUser());
    };
    window.addEventListener(REALTIME_EVENT_NAME, update);
    window.addEventListener("storage", update);
    window.addEventListener("focus", update);
    document.addEventListener("visibilitychange", update);

    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
      if (toolsMenuRef.current && !toolsMenuRef.current.contains(e.target as Node)) {
        setToolsMenuOpen(false);
      }
    };
    window.addEventListener("mousedown", handleClickOutside);

    const handleGlobalSearchKey = (e: KeyboardEvent) => {
      const isInput =
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        (e.target as HTMLElement)?.isContentEditable;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        navigate({ to: "/search" });
      }
    };
    window.addEventListener("keydown", handleGlobalSearchKey);

    return () => {
      window.removeEventListener(REALTIME_EVENT_NAME, update);
      window.removeEventListener("storage", update);
      window.removeEventListener("focus", update);
      document.removeEventListener("visibilitychange", update);
      window.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleGlobalSearchKey);
    };
  }, [navigate]);

  // Close menus on route navigation
  useEffect(() => {
    setToolsMenuOpen(false);
    setMobileMenuOpen(false);
  }, [routerState.location.pathname]);

  // Handle ESC key to dismiss tools dropdown
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setToolsMenuOpen(false);
      }
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, []);

  // Lock body scroll when mobile drawer is open
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [mobileMenuOpen]);

  const handleLogout = () => {
    AuthUser.logout();
    setCurrentUser(null);
    setProfileOpen(false);
    window.location.reload();
  };

  // Filter links dynamically according to page tree and AI toggles
  const visibleLinks = links.filter((l) => {
    if (l.to === "/models") {
      return (
        uiSettings.aiMasterEnabled &&
        uiSettings.aiModelsPageEnabled &&
        uiSettings.aiHeaderLinksEnabled &&
        AdminStore.isPageEnabled("/models")
      );
    }
    if (l.to === "/tools") {
      return uiSettings.showToolsLink && AdminStore.isPageEnabled("/tools");
    }
    if (l.to === "/pricing") {
      return uiSettings.showPricingLink && AdminStore.isPageEnabled("/pricing");
    }
    if (l.to === "/faq") {
      return uiSettings.showFaqLink && AdminStore.isPageEnabled("/faq");
    }
    if (l.to === "/download") {
      return AdminStore.isPageEnabled("/download");
    }
    return AdminStore.isPageEnabled(l.to);
  });

  const isHeaderSticky = floating || (uiSettings.structure?.headerSticky ?? true);

  return (
    <header className={isHeaderSticky ? "sticky top-0 z-50 bg-background/90 backdrop-blur-md border-b border-border transition-all select-none" : "relative z-50 border-b border-border bg-background transition-all select-none"}>
      {/* Top Announcement Bar if enabled in Pro Settings */}
      {uiSettings.announcementEnabled && uiSettings.announcementText && (
        <div
          className={`w-full py-1.5 px-4 text-center text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-2 ${
            announcementColors[uiSettings.announcementBgColor] || announcementColors["amber"]
          }`}
        >
          {uiSettings.announcementLink ? (
            <Link to={uiSettings.announcementLink} className="inline-flex items-center gap-1.5 hover:underline">
              <span>{uiSettings.announcementText}</span>
              <ArrowRight className="h-3 w-3" />
            </Link>
          ) : (
            <span>{uiSettings.announcementText}</span>
          )}
        </div>
      )}

      <div className="relative flex items-center justify-between w-full px-4 sm:px-6 lg:px-8 py-2 md:py-3">
        {/* Mobile Hamburger Menu Toggle */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="relative z-30 p-2 -ml-2 rounded-xl text-foreground hover:bg-muted/80 md:hidden transition-colors cursor-pointer"
          aria-label="Toggle navigation menu"
        >
          {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>

        <nav className="hidden items-center gap-2 lg:gap-3.5 xl:gap-5 py-4 text-xs sm:text-sm xl:text-[15px] font-semibold md:flex max-w-[calc(50vw-65px)] shrink-0 overflow-visible whitespace-nowrap select-none">
          {visibleLinks.map((l) => {
            if (l.to === "/tools") {
              const isToolsActive =
                routerState.location.pathname.startsWith("/tools") ||
                routerState.location.pathname.startsWith("/remove-background/");
              return (
                <div key={l.label} className="relative inline-flex items-center shrink-0" ref={toolsMenuRef}>
                  <button
                    type="button"
                    onClick={() => setToolsMenuOpen((prev) => !prev)}
                    className={`inline-flex items-center gap-1 transition-all hover:text-accent hover:opacity-80 shrink-0 select-none cursor-pointer py-1 ${
                      toolsMenuOpen || isToolsActive
                        ? "text-accent font-bold"
                        : "text-foreground"
                    }`}
                    aria-expanded={toolsMenuOpen}
                    aria-haspopup="true"
                  >
                    <span>{renderTabLabel(l.label)}</span>
                    <ChevronDown
                      className={`h-3 w-3 sm:h-3.5 sm:w-3.5 transition-transform duration-200 ${
                        toolsMenuOpen ? "rotate-180 text-accent" : "text-muted-foreground/70"
                      }`}
                    />
                  </button>

                  {/* Dropdown Popup Menu */}
                  {toolsMenuOpen && (
                    <div
                      role="menu"
                      aria-label="Tools Navigation Menu"
                      className="absolute left-0 top-full mt-2 w-72 sm:w-80 rounded-2xl border border-border/80 bg-card/95 backdrop-blur-2xl p-2.5 shadow-[0_20px_50px_rgba(0,0,0,0.18)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.5)] z-50 animate-in fade-in-0 zoom-in-95 slide-in-from-top-2 duration-150 space-y-1 text-foreground"
                    >
                      {/* All Tools */}
                      <Link
                        to="/tools"
                        onClick={() => setToolsMenuOpen(false)}
                        className="flex items-center justify-between gap-3 rounded-xl p-2.5 hover:bg-muted/70 transition-all group cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-orange-500/10 text-orange-600 dark:text-orange-400 group-hover:scale-105 transition-transform">
                            <Layers className="h-4.5 w-4.5" />
                          </div>
                          <div className="min-w-0 text-left">
                            <div className="font-bold text-xs sm:text-sm text-foreground group-hover:text-accent transition-colors">
                              All Tools
                            </div>
                            <div className="text-[11px] text-muted-foreground font-normal truncate">
                              Explore all 120+ AI, image, PDF &amp; dev tools
                            </div>
                          </div>
                        </div>
                        <span className="shrink-0 rounded-md bg-secondary border border-border/60 px-2 py-0.5 text-[10px] font-mono font-bold text-muted-foreground">
                          120+
                        </span>
                      </Link>

                      {/* AI Tools */}
                      <Link
                        to="/tools/ai"
                        onClick={() => setToolsMenuOpen(false)}
                        className="flex items-center justify-between gap-3 rounded-xl p-2.5 hover:bg-muted/70 transition-all group cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent group-hover:scale-105 transition-transform">
                            <Wand2 className="h-4.5 w-4.5" />
                          </div>
                          <div className="min-w-0 text-left">
                            <div className="font-bold text-xs sm:text-sm text-foreground group-hover:text-accent transition-colors">
                              AI Tools<span className="text-accent font-bold">.</span>
                            </div>
                            <div className="text-[11px] text-muted-foreground font-normal truncate">
                              Background removal, face blur, OCR &amp; upscale
                            </div>
                          </div>
                        </div>
                        <span className="shrink-0 rounded-md bg-accent/10 text-accent border border-accent/20 px-2 py-0.5 text-[10px] font-bold">
                          AI
                        </span>
                      </Link>

                      {/* Image Tools */}
                      <Link
                        to="/tools/image"
                        onClick={() => setToolsMenuOpen(false)}
                        className="flex items-center justify-between gap-3 rounded-xl p-2.5 hover:bg-muted/70 transition-all group cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent group-hover:scale-105 transition-transform">
                            <Wand2 className="h-4.5 w-4.5" />
                          </div>
                          <div className="min-w-0 text-left">
                            <div className="font-bold text-xs sm:text-sm text-foreground group-hover:text-accent transition-colors">
                              Image Tools<span className="text-accent font-bold">.</span>
                            </div>
                            <div className="text-[11px] text-muted-foreground font-normal truncate">
                              Photo editor, compress, resize, crop &amp; watermark
                            </div>
                          </div>
                        </div>
                        <span className="shrink-0 rounded-md bg-accent/10 text-accent border border-accent/20 px-2 py-0.5 text-[10px] font-bold">
                          Popular
                        </span>
                      </Link>

                      {/* PDF Tools */}
                      <Link
                        to="/tools/pdf"
                        onClick={() => setToolsMenuOpen(false)}
                        className="flex items-center justify-between gap-3 rounded-xl p-2.5 hover:bg-muted/70 transition-all group cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 group-hover:scale-105 transition-transform">
                            <FileText className="h-4.5 w-4.5" />
                          </div>
                          <div className="min-w-0 text-left">
                            <div className="font-bold text-xs sm:text-sm text-foreground group-hover:text-accent transition-colors">
                              PDF Tools<span className="text-accent font-bold">.</span>
                            </div>
                            <div className="text-[11px] text-muted-foreground font-normal truncate">
                              Merge, split, compress, sign, edit &amp; OCR
                            </div>
                          </div>
                        </div>
                        <span className="shrink-0 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 px-2 py-0.5 text-[10px] font-bold">
                          PDF
                        </span>
                      </Link>

                      {/* File Converters & Developer Tools Row */}
                      <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-border/50">
                        <Link
                          to="/tools/convert"
                          onClick={() => setToolsMenuOpen(false)}
                          className="rounded-xl px-2.5 py-2 text-xs font-bold text-foreground hover:bg-muted/70 hover:text-accent transition-colors text-center"
                        >
                          File Converters
                        </Link>
                        <Link
                          to="/tools/developer"
                          onClick={() => setToolsMenuOpen(false)}
                          className="rounded-xl px-2.5 py-2 text-xs font-bold text-foreground hover:bg-muted/70 hover:text-accent transition-colors text-center"
                        >
                          Developer Tools
                        </Link>
                      </div>
                    </div>
                  )}
                </div>
              );
            }

            return (
              <Link key={l.label} to={l.to} className="transition-all hover:text-accent hover:opacity-80 shrink-0 select-none">
                {renderTabLabel(l.label)}
              </Link>
            );
          })}
        </nav>

        {/* Center-Aligned Brand Logo */}
        <Link
          to="/"
          className="notranslate py-3 sm:py-4 font-display text-3xl font-bold tracking-tight absolute left-1/2 -translate-x-1/2 text-center md:text-4xl z-20 shrink-0 select-none"
        >
          {(() => {
            const brand = uiSettings.headerBrandText || "bg.";
            if (brand.endsWith(".")) {
              return (
                <>
                  {brand.slice(0, -1)}
                  <span className="text-accent">.</span>
                </>
              );
            }
            return brand;
          })()}
        </Link>

        <div className="relative z-30 flex items-center gap-1.5 sm:gap-2.5 py-4">
          {/* Global Dedicated Search Button - Always opens /search page */}
          <Link
            to="/search"
            aria-label="Search tools, models and guides"
            title="Search 130+ tools, models & guides (Ctrl+K)"
            className={`relative flex h-9 w-9 items-center justify-center rounded-full border transition-all duration-300 cursor-pointer group hover:scale-105 active:scale-95 ${
              isSearchPage
                ? "border-accent/60 bg-accent/10 text-accent shadow-xs ring-2 ring-accent/20"
                : "border-border/80 bg-card text-foreground hover:bg-muted hover:border-accent/40 shadow-2xs"
            }`}
          >
            <Search
              className={`h-4 w-4 transition-all duration-300 ${
                isSearchPage
                  ? "text-accent scale-110"
                  : "text-muted-foreground group-hover:text-accent group-hover:scale-110"
              }`}
            />
          </Link>

          {uiSettings.showThemeToggle && (
            <div className="hidden md:flex">
              <ThemeToggle />
            </div>
          )}

          {/* User Logged In State vs Logged Out State */}
          {currentUser ? (
            /* Profile Dropdown */
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setProfileOpen(!profileOpen)}
                className="flex items-center gap-2 rounded-full border border-border bg-card p-1 sm:pr-3 text-xs font-bold text-foreground hover:bg-muted transition-colors cursor-pointer shadow-2xs"
              >
                {getAvatarUrl(currentUser.avatar) ? (
                  <img
                    src={getAvatarUrl(currentUser.avatar)!}
                    alt={currentUser.name}
                    className="h-7 w-7 rounded-full object-cover ring-1 ring-border shadow-2xs"
                  />
                ) : (
                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-foreground text-background font-black text-xs">
                    {currentUser.name.charAt(0).toUpperCase()}
                  </div>
                )}
                <span className="hidden sm:inline max-w-[100px] truncate">{currentUser.name}</span>
                <ChevronDown className="h-3.5 w-3.5 text-muted-foreground hidden sm:inline" />
              </button>

              {profileOpen && (
                <div
                  role="dialog"
                  aria-label="User Account Menu"
                  className="absolute right-0 top-full mt-2 w-80 sm:w-[324px] rounded-3xl border border-border/80 bg-card/95 dark:bg-card/98 backdrop-blur-2xl p-3 shadow-[0_20px_50px_rgba(0,0,0,0.15)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.4)] z-50 animate-in fade-in-0 zoom-in-95 slide-in-from-top-2 duration-200 ease-out space-y-2.5"
                >
                  {/* User Profile Header */}
                  <div className="flex items-center gap-3 p-2 border-b border-border/60">
                    {getAvatarUrl(currentUser.avatar) ? (
                      <img
                        src={getAvatarUrl(currentUser.avatar)!}
                        alt={currentUser.name}
                        className="h-11 w-11 shrink-0 rounded-2xl object-cover ring-2 ring-border shadow-xs"
                      />
                    ) : (
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-foreground text-background font-display text-lg font-bold shadow-xs">
                        {currentUser.name.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-sm text-foreground truncate">{currentUser.name}</p>
                      <p className="font-mono text-[11px] text-muted-foreground truncate">{currentUser.email}</p>
                      <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                        <span className="inline-block rounded-md bg-secondary/80 border border-border/60 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-muted-foreground">
                          {currentUser.plan} plan
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/25 px-2 py-0.5 text-[9px] font-bold">
                          <TokenCoin type="bronze" size="xs" />
                          <span>10 Bronze / Day</span>
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Token Details Card */}
                  <div className="rounded-2xl bg-muted/40 dark:bg-muted/20 border border-border/60 p-3 space-y-2 text-xs">
                    <div className="flex items-center justify-between pb-1.5 border-b border-border/50">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                        Token Balance
                      </span>
                      <span className="font-mono font-black text-foreground">
                        {currentUser.credits} Total
                      </span>
                    </div>

                    {/* Bronze Free Tokens */}
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-muted-foreground font-medium">
                        <TokenCoin type="bronze" size="xs" />
                        <span>Bronze Tokens (Daily)</span>
                      </span>
                      <span className="font-mono font-bold text-amber-700 dark:text-amber-300">
                        {currentUser.freeCredits ?? 10}
                      </span>
                    </div>

                    {/* Gold Paid Tokens */}
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-muted-foreground font-medium">
                        <TokenCoin type="gold" size="xs" showGlow={(currentUser.paidCredits ?? 0) > 0} />
                        <span>Gold Tokens (Purchased)</span>
                      </span>
                      <span className="font-mono font-bold text-amber-500">
                        {currentUser.paidCredits ?? 0}
                      </span>
                    </div>
                  </div>

                  {/* Special Offer Animated Banner */}
                  <Link
                    to="/pricing"
                    onClick={() => setProfileOpen(false)}
                    className="w-full flex items-center justify-between rounded-2xl px-3.5 py-2.5 text-xs font-bold text-amber-600 dark:text-amber-400 bg-amber-500/10 border border-amber-500/30 hover:bg-amber-500/20 hover:border-amber-500/50 hover:shadow-sm transition-all duration-200 cursor-pointer group"
                  >
                    <span className="flex items-center gap-2">
                      <Wand2 className="h-4 w-4 text-amber-500 fill-amber-500/20 group-hover:rotate-12 transition-transform duration-300" />
                      <span className="font-bold">Special Offer</span>
                    </span>
                    {activeOffer?.badge ? (
                      <span className="rounded-full bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-black text-[10px] px-2.5 py-0.5 shadow-xs uppercase tracking-wider">
                        {activeOffer.badge}
                      </span>
                    ) : (
                      <span className="rounded-full bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-black text-[10px] px-2.5 py-0.5 shadow-xs uppercase tracking-wider">
                        60% OFF SPECIAL
                      </span>
                    )}
                  </Link>

                  {/* Navigation Links (Studio & Tools removed as requested) */}
                  <div className="space-y-1 pt-0.5">
                    <Link
                      to="/pricing"
                      onClick={() => setProfileOpen(false)}
                      className="w-full flex items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold text-foreground hover:bg-muted/70 transition-colors group cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <TokenCoin type="gold" size="xs" />
                        <span>Get Gold Tokens</span>
                      </span>
                      <span className="font-mono font-bold text-amber-500 group-hover:translate-x-0.5 transition-transform">
                        Top up →
                      </span>
                    </Link>

                    <Link
                      to="/account"
                      onClick={() => setProfileOpen(false)}
                      className="w-full flex items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold text-foreground hover:bg-muted/70 transition-colors group cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <Settings className="h-4 w-4 text-muted-foreground group-hover:text-foreground transition-colors" />
                        <span>Account & Settings</span>
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 text-muted-foreground/60 group-hover:text-foreground group-hover:translate-x-0.5 transition-all" />
                    </Link>

                    <Link
                      to="/account/api-keys"
                      onClick={() => setProfileOpen(false)}
                      className="w-full flex items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold text-foreground hover:bg-muted/70 transition-colors group cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <Key className="h-4 w-4 text-muted-foreground group-hover:text-foreground transition-colors" />
                        <span>API Keys & Console</span>
                      </span>
                      <span className="font-mono text-[10px] font-bold text-orange-500 bg-orange-500/10 px-1.5 py-0.5 rounded-md">
                        v1
                      </span>
                    </Link>
                  </div>

                  {/* Divider and Logout */}
                  <div className="pt-1 border-t border-border/60">
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-rose-500 hover:bg-rose-500/10 hover:text-rose-600 transition-colors cursor-pointer text-left group"
                    >
                      <LogOut className="h-4 w-4 group-hover:-translate-x-0.5 transition-transform" />
                      <span>Log out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="hidden md:flex items-center gap-2.5 sm:gap-4 select-none">
              <Link to="/login" className="text-base font-medium transition-opacity hover:opacity-60 hidden sm:inline select-none">
                Log in
              </Link>
              <Link
                to="/signup"
                className="rounded-full bg-foreground px-4 py-2 sm:px-6 sm:py-3 text-sm sm:text-base font-semibold text-background transition-all hover:scale-[1.03] hover:opacity-90 select-none"
              >
                Sign up
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Navigation Bottom Sheet Drawer (Portaled to document.body to escape header backdrop-filter containing block) */}
      {mobileMenuOpen && mounted && typeof document !== "undefined" && createPortal(
        <div className="md:hidden">
          {/* Backdrop overlay */}
          <div
            className="fixed inset-0 z-[99999] bg-black/60 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />

          {/* Bottom Sheet Drawer */}
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Navigation Menu"
            className="fixed inset-x-0 bottom-0 z-[100000] rounded-t-[32px] border-t border-border bg-card p-5 sm:p-6 shadow-2xl space-y-4 max-h-[85vh] overflow-y-auto animate-in slide-in-from-bottom duration-300 pb-9 text-foreground"
          >
            {/* Pull handle indicator */}
            <div className="mx-auto -mt-1.5 mb-2 h-1.5 w-12 rounded-full bg-muted-foreground/30" />

            {/* Top Bar inside Drawer: Title & Close Button */}
            <div className="flex items-center justify-between pb-2 border-b border-border/60">
              <span className="font-display text-lg font-black tracking-tight text-foreground">
                Navigation
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-full p-2 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Quick search in mobile drawer */}
            <Link
              to="/search"
              onClick={() => setMobileMenuOpen(false)}
              className="w-full flex items-center justify-between rounded-2xl border border-border bg-muted/40 px-4 py-3 text-sm font-semibold text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <Search className="h-4 w-4 text-orange-500" />
                <span>Search 130+ AI tools...</span>
              </div>
              <span className="text-xs font-mono font-bold text-orange-500">⌘K</span>
            </Link>

            {/* Navigation links */}
            <nav className="flex flex-col gap-1 select-none">
              {visibleLinks.map((l) => {
                if (l.to === "/tools") {
                  return (
                    <div key={l.label} className="flex flex-col rounded-2xl bg-muted/20 border border-border/50 overflow-hidden">
                      <button
                        type="button"
                        onClick={() => setMobileToolsOpen(!mobileToolsOpen)}
                        className="flex items-center justify-between px-4 py-3 text-base font-bold text-foreground hover:bg-muted/50 transition-colors cursor-pointer select-none"
                      >
                        <span>{renderTabLabel(l.label)}</span>
                        <ChevronDown
                          className={`h-4 w-4 text-muted-foreground transition-transform duration-200 ${
                            mobileToolsOpen ? "rotate-180 text-accent" : ""
                          }`}
                        />
                      </button>

                      {mobileToolsOpen && (
                        <div className="px-3 pb-3 pt-1 space-y-1 bg-muted/30 border-t border-border/40">
                          <Link
                            to="/tools"
                            onClick={() => setMobileMenuOpen(false)}
                            className="flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-semibold text-foreground hover:bg-muted/70 transition-colors"
                          >
                            <span className="flex items-center gap-2.5">
                              <Layers className="h-4 w-4 text-orange-500" />
                              <span>All Tools</span>
                            </span>
                            <span className="text-xs font-mono text-muted-foreground">120+</span>
                          </Link>

                          <Link
                            to="/tools/ai"
                            onClick={() => setMobileMenuOpen(false)}
                            className="flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-semibold text-foreground hover:bg-muted/70 transition-colors"
                          >
                            <span className="flex items-center gap-2.5">
                              <Wand2 className="h-4 w-4 text-accent" />
                              <span>AI Tools</span>
                            </span>
                          </Link>

                          <Link
                            to="/tools/image"
                            onClick={() => setMobileMenuOpen(false)}
                            className="flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-semibold text-foreground hover:bg-muted/70 transition-colors"
                          >
                            <span className="flex items-center gap-2.5">
                              <Wand2 className="h-4 w-4 text-accent" />
                              <span>Image Tools</span>
                            </span>
                          </Link>

                          <Link
                            to="/tools/pdf"
                            onClick={() => setMobileMenuOpen(false)}
                            className="flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-semibold text-foreground hover:bg-muted/70 transition-colors"
                          >
                            <span className="flex items-center gap-2.5">
                              <FileText className="h-4 w-4 text-emerald-500" />
                              <span>PDF Tools</span>
                            </span>
                          </Link>

                          <Link
                            to="/tools/convert"
                            onClick={() => setMobileMenuOpen(false)}
                            className="flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-semibold text-foreground hover:bg-muted/70 transition-colors"
                          >
                            <span>File Converters</span>
                          </Link>

                          <Link
                            to="/tools/developer"
                            onClick={() => setMobileMenuOpen(false)}
                            className="flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-semibold text-foreground hover:bg-muted/70 transition-colors"
                          >
                            <span>Developer Tools</span>
                          </Link>
                        </div>
                      )}
                    </div>
                  );
                }

                return (
                  <Link
                    key={l.label}
                    to={l.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center justify-between rounded-2xl px-4 py-3 text-base font-bold text-foreground hover:bg-muted/70 transition-colors select-none"
                  >
                    <span>{renderTabLabel(l.label)}</span>
                    <ArrowRight className="h-4 w-4 text-muted-foreground" />
                  </Link>
                );
              })}
            </nav>

            {/* Theme Toggle row inside drawer */}
            {uiSettings.showThemeToggle && (
              <div className="pt-2 border-t border-border/60 flex items-center justify-between px-3 py-2 rounded-2xl bg-muted/30">
                <span className="text-sm font-semibold text-foreground">Theme Mode</span>
                <ThemeToggle />
              </div>
            )}

            {/* Auth / Account State inside Drawer */}
            {currentUser ? (
              <div className="pt-3 border-t border-border/60 space-y-3">
                {/* User Info Card */}
                <div className="flex items-center gap-3 p-3 rounded-2xl bg-muted/40 border border-border/60">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-foreground text-background font-bold text-sm">
                    {currentUser.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1 text-left">
                    <p className="font-bold text-sm text-foreground truncate">{currentUser.name}</p>
                    <p className="font-mono text-xs text-muted-foreground truncate">{currentUser.email}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <Link
                    to="/account"
                    onClick={() => setMobileMenuOpen(false)}
                    className="w-full text-center rounded-2xl border border-border bg-card py-3 text-sm font-bold text-foreground hover:bg-muted/60 transition-colors"
                  >
                    Account
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      handleLogout();
                    }}
                    className="w-full text-center rounded-2xl border border-rose-500/30 bg-rose-500/10 py-3 text-sm font-bold text-rose-500 hover:bg-rose-500/20 transition-colors cursor-pointer"
                  >
                    Log out
                  </button>
                </div>
              </div>
            ) : (
              <div className="pt-3 border-t border-border/60 flex flex-col gap-2.5">
                <Link
                  to="/signup"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full text-center rounded-2xl bg-foreground py-3.5 text-sm font-bold text-background shadow-md transition-all active:scale-[0.98]"
                >
                  Sign up
                </Link>
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full text-center rounded-2xl border border-border bg-card hover:bg-muted/60 py-3 text-sm font-bold text-foreground transition-all"
                >
                  Log in
                </Link>
              </div>
            )}
          </div>
        </div>,
        document.body
      )}

      {/* Global Command Palette & Search Dialog */}
      <GlobalSearchDialog open={isSearchOpen} onOpenChange={setIsSearchOpen} />
    </header>
  );
}
