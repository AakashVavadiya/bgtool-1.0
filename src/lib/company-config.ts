export interface CompanySocialLink {
  label: string;
  url: string;
}

export interface CompanyConfig {
  brandName: string;
  studioName: string;
  legalName: string | null;
  address: string | null;
  url: string;
  logoPath: string;
  supportEmail: string;
  guideAuthor: string;
  founders: Array<{ name: string; role: string }>;
  socialLinks: CompanySocialLink[];
}

/**
 * Verified organization details sourced strictly from the repository.
 * Unverified fields (legalName, street address) are intentionally null and omitted when rendering.
 */
export const COMPANY_CONFIG: CompanyConfig = {
  brandName: "bg.tools",
  studioName: "Upanishad",
  legalName: null,
  address: null,
  url: "https://bg.tools",
  logoPath: "/logo.png",
  supportEmail: "Support@bg.tools",
  guideAuthor: "bg.tools team",
  founders: [
    { name: "Aakash Vavadiya", role: "Founder & Lead Developer" },
    { name: "Piyush Chodvadiya", role: "Co-Founder" },
  ],
  socialLinks: [
    { label: "Product Hunt", url: "https://www.producthunt.com/products/bg-tools" },
    { label: "GitHub", url: "https://github.com/AakashVavadiya" },
  ],
};
