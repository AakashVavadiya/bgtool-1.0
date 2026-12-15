import { ArrowUpRight } from "lucide-react";

interface ProductHuntBadgeProps {
  variant?: "hero" | "footer" | "compact" | "banner";
  className?: string;
}

export function ProductHuntBadge({
  variant = "hero",
  className = "",
}: ProductHuntBadgeProps) {
  const phUrl = "https://www.producthunt.com/products/bg-tools";

  const ProductHuntLogo = ({ size = 20 }: { size?: number }) => (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <circle cx="16" cy="16" r="16" fill="#FF6154" />
      <path
        d="M17.8 16.5H13.5V11.8H17.8C19.1 11.8 20.1 12.8 20.1 14.1C20.1 15.4 19.1 16.5 17.8 16.5ZM17.8 8.6H10.4V24.2H13.5V19.6H17.8C20.8 19.6 23.2 17.1 23.2 14.1C23.2 11.1 20.8 8.6 17.8 8.6Z"
        fill="white"
      />
    </svg>
  );

  if (variant === "footer" || variant === "compact") {
    return (
      <a
        href={phUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="View bg.tools on Product Hunt"
        className={`group inline-flex items-center gap-2.5 rounded-full border border-border/80 bg-card/90 hover:bg-card hover:border-[#FF6154]/50 backdrop-blur-md px-3.5 py-1.5 shadow-2xs hover:shadow-md transition-all duration-300 hover:scale-[1.02] active:scale-[0.98] ${className}`}
      >
        <ProductHuntLogo size={20} />
        <span className="text-xs font-semibold text-foreground group-hover:text-[#FF6154] transition-colors">
          bg.tools on Product Hunt
        </span>
        <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground group-hover:text-[#FF6154] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
      </a>
    );
  }

  if (variant === "banner") {
    return (
      <div
        className={`flex flex-col sm:flex-row items-center justify-between gap-4 rounded-2xl border border-border bg-card/90 backdrop-blur-md p-4 sm:p-5 shadow-xs ${className}`}
      >
        <div className="flex items-center gap-3">
          <ProductHuntLogo size={40} />
          <div>
            <h4 className="text-sm font-bold text-foreground">Find bg.tools on Product Hunt</h4>
            <p className="text-xs text-muted-foreground mt-0.5">
              Read community feedback and follow releases on our Product Hunt page.
            </p>
          </div>
        </div>

        <a
          href={phUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="group inline-flex items-center gap-2 rounded-xl bg-foreground text-background px-4 py-2 text-xs font-bold hover:opacity-90 transition-all hover:gap-2.5 shadow-sm shrink-0"
        >
          <span>View on Product Hunt</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </a>
      </div>
    );
  }

  return (
    <div className={`flex justify-center ${className}`}>
      <a
        href={phUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="View bg.tools on Product Hunt"
        className="group relative inline-flex items-center gap-2.5 sm:gap-3 rounded-full border border-border/80 bg-card/90 hover:bg-card hover:border-[#FF6154]/50 backdrop-blur-md px-3.5 sm:px-4 py-2 sm:py-2.5 shadow-sm hover:shadow-xl transition-all duration-300 hover:scale-[1.02] active:scale-[0.98]"
      >
        <ProductHuntLogo size={26} />
        <div className="relative flex flex-col text-left">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground leading-tight">
            Find us on
          </span>
          <span className="text-xs sm:text-sm font-extrabold text-foreground tracking-tight leading-tight group-hover:text-[#FF6154] transition-colors">
            Product Hunt
          </span>
        </div>
        <ArrowUpRight className="h-3.5 w-3.5 text-[#FF6154] group-hover:translate-x-0.5 transition-transform" />
      </a>
    </div>
  );
}
