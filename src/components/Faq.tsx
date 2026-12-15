import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import {
  PRICING_CONFIG,
  PAYG_PACKS,
  GUEST_DAILY_USES,
  FREE_ACCOUNT_DAILY_BRONZE_TOKENS,
  MAX_IMAGE_DIMENSION_PX,
  MAX_UPLOAD_SIZE_MB,
  REFUND_POLICY_TEXT,
  PRIVACY_SUMMARY_TEXT,
} from "@/lib/pricing-config";

export interface FaqItem {
  q: string;
  a: string;
}

const starterGold = PAYG_PACKS[0]!;

export const pricingFaqs: FaqItem[] = [
  {
    q: "What are Bronze, Silver, and Gold Tokens?",
    a: `Bronze Tokens are free daily credits (${FREE_ACCOUNT_DAILY_BRONZE_TOKENS}/day with a free account; guests can also try ${GUEST_DAILY_USES} free uses/day without signing in). Silver Tokens are monthly subscription allowances for Lite (${PRICING_CONFIG.lite.monthlyCredits}/mo at ₹${PRICING_CONFIG.lite.monthlyPrice}), Medium (${PRICING_CONFIG.medium.monthlyCredits}/mo at ₹${PRICING_CONFIG.medium.monthlyPrice}), and Pro (${PRICING_CONFIG.pro.monthlyCredits}/mo at ₹${PRICING_CONFIG.pro.monthlyPrice}). Gold Tokens are one-time pay-as-you-go packs starting at ${starterGold.label} for ₹${starterGold.price} that never expire.`,
  },
  {
    q: "Do tokens expire or roll over?",
    a: "Bronze Tokens reset every day and do not roll over. Silver Tokens reset at the start of each monthly billing cycle and do not roll over. Gold Tokens never expire.",
  },
  {
    q: "Do I need an account to try bg.tools?",
    a: `No account is required to try tools as a guest (${GUEST_DAILY_USES} free uses per day). Sign in to a free account to unlock ${FREE_ACCOUNT_DAILY_BRONZE_TOKENS} daily Bronze Tokens.`,
  },
  {
    q: "What is your refund and cancellation policy?",
    a: REFUND_POLICY_TEXT,
  },
  {
    q: "Where are my images and PDFs processed and stored?",
    a: PRIVACY_SUMMARY_TEXT,
  },
  {
    q: "What export resolution and file size limits apply?",
    a: `All plans—including free uses—export at your original uploaded resolution up to ${MAX_IMAGE_DIMENSION_PX}×${MAX_IMAGE_DIMENSION_PX} px (36 MP) and ${MAX_UPLOAD_SIZE_MB} MB per file, with no watermarks added.`,
  },
];

export const faqs: FaqItem[] = pricingFaqs;

export function Faq({
  items = pricingFaqs,
  excerpt = false,
}: {
  items?: FaqItem[];
  excerpt?: boolean;
}) {
  const visibleItems = excerpt ? items.slice(0, 3) : items;

  return (
    <section
      id="faq"
      className="border-t border-border px-4 sm:px-6 md:px-10 lg:px-12 xl:px-16 py-20 md:py-28 w-full"
    >
      <div className="grid gap-12 md:grid-cols-[1fr_1.4fr]">
        <div>
          <p className="font-display text-sm uppercase tracking-[0.3em] text-muted-foreground">
            faq
          </p>
          <h2 className="mt-6 font-display text-3xl font-medium leading-[1.05] md:text-5xl">
            Questions, answered<span className="text-accent">.</span>
          </h2>
          <p className="mt-4 text-sm text-muted-foreground max-w-sm">
            Clear answers on token tiers, daily allowances, image privacy, export limits, and refunds.
          </p>
          {excerpt && (
            <Link
              to="/faq"
              className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-accent hover:underline"
            >
              <span>Read all frequently asked questions</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          )}
        </div>

        <div className="w-full divide-y divide-border border-y border-border">
          {visibleItems.map((f, i) => (
            <details key={f.q} open={i === 0} className="group py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-left font-display text-base font-medium md:text-lg hover:text-amber-500 transition-colors">
                <span>{f.q}</span>
                <span
                  aria-hidden="true"
                  className="shrink-0 text-xl leading-none text-muted-foreground transition-transform group-open:rotate-45"
                >
                  +
                </span>
              </summary>
              <div className="pt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
                <p>{f.a}</p>
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
