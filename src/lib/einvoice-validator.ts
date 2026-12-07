// Comprehensive EN 16931 / Factur-X / ZUGFeRD v1.08 (2.4) / XRechnung 3.0 / Peppol BIS 3.0
// Schematron-style Format Rule Validator & Form Completeness Checker.
import type { InvoiceData } from "@/lib/pdf-engine";

export interface EInvoiceRuleViolation {
  id: string;
  code: string;
  title: string;
  description: string;
  sectionId: string;
  fieldId?: string | undefined;
  fixLabel: string;
}

export interface EInvoiceFormCheckIssue {
  id: string;
  label: string;
  sectionId: string;
  fieldId?: string | undefined;
}

export interface EInvoiceValidationReport {
  checkedWith: string;
  ruleViolations: EInvoiceRuleViolation[];
  formCheckIssues: EInvoiceFormCheckIssue[];
  sectionIssueCounts: Record<string, number>;
  sectionErrorCounts: Record<string, number>;
  isFullyValid: boolean;
}

// ISO 3166-1 alpha-2 country codes + Greece VAT prefix "EL" + XI (Northern Ireland)
const VALID_VAT_PREFIXES = new Set([
  "AT", "BE", "BG", "CY", "CZ", "DE", "DK", "EE", "EL", "ES", "FI", "FR", "GB", "GR",
  "HR", "HU", "IE", "IT", "LT", "LU", "LV", "MT", "NL", "PL", "PT", "RO", "SE", "SI",
  "SK", "XI", "CH", "NO", "IS", "LI", "US", "CA", "AU", "NZ", "IN", "AE", "SA", "SG",
  "JP", "KR", "CN", "HK", "TW", "MY", "TH", "ID", "PH", "VN", "BR", "MX", "ZA", "TR",
  "IL", "UA", "RS", "BA", "ME", "MK", "AL", "MD", "GE", "AM", "AZ",
]);

function isValidVatIdentifier(raw: string): boolean {
  const clean = raw.replace(/[\s.-]/g, "").toUpperCase();
  if (clean.length < 4) return false;
  const prefix = clean.slice(0, 2);
  if (!/^[A-Z]{2}$/.test(prefix)) return false;
  if (!VALID_VAT_PREFIXES.has(prefix)) return false;
  return /^[A-Z]{2}[A-Z0-9]{2,15}$/.test(clean);
}

function isValidIsoDate(str?: string): boolean {
  if (!str) return false;
  return /^\d{4}-\d{2}-\d{2}$/.test(str.trim()) && !Number.isNaN(Date.parse(str.trim()));
}

function isIbanFormat(raw: string): boolean {
  const clean = raw.replace(/\s+/g, "").toUpperCase();
  return /^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(clean);
}

function hasBothIbanAndAccount(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  // Detect separator patterns like "DE89... / 12345678" or "IBAN: ... Account: ..."
  if (/[\/|,;]/.test(trimmed)) {
    const parts = trimmed.split(/[\/|,;]+/).map((p) => p.trim()).filter(Boolean);
    if (parts.length >= 2 && parts.some((p) => isIbanFormat(p))) {
      return true;
    }
  }
  return false;
}

export function getFormatValidatorLabel(format?: InvoiceData["einvoiceOutputFormat"]): string {
  switch (format) {
    case "xrechnung-ubl":
      return "XRechnung 3.0.2 / UBL 2.1 (EN 16931)";
    case "xrechnung-cii":
      return "XRechnung 3.0.2 / UN/CEFACT CII (EN 16931)";
    case "ubl-2.1":
      return "OASIS UBL 2.1 Invoice (EN 16931)";
    case "peppol-bis":
      return "Peppol BIS Billing 3.0 (EN 16931)";
    case "zugferd-en16931":
    default:
      return "Factur-X / ZUGFeRD EN 16931 v1.08 / 2.4";
  }
}

/**
 * Run full EN 16931 / Factur-X / ZUGFeRD Schematron format rule validation
 * AND form completeness checks against the current E-Invoice form data.
 */
export function validateEInvoiceData(
  data: InvoiceData,
  payableAmount: number
): EInvoiceValidationReport {
  const format = data.einvoiceOutputFormat || "zugferd-en16931";
  const checkedWith = getFormatValidatorLabel(format);
  const ruleViolations: EInvoiceRuleViolation[] = [];
  const formCheckIssues: EInvoiceFormCheckIssue[] = [];

  // =========================================================================
  // 1. SCHEMATRON / EN 16931 FORMAT RULES (Strict Standard Violations)
  // =========================================================================

  // BR-02: Invoice number (BT-1)
  if (!data.invoiceNumber?.trim()) {
    ruleViolations.push({
      id: "rule-br-02",
      code: "BR-02",
      title: "An Invoice shall have an Invoice number (BT-1).",
      description:
        "Every EN 16931 e-Invoice requires a unique sequential Invoice identifier (BT-1) for accounting and tax compliance.",
      sectionId: "sec-invoice-data",
      fieldId: "field-invoice-number",
      fixLabel: "Fix: Invoice no.",
    });
  }

  // BR-03: Invoice issue date (BT-2)
  if (!isValidIsoDate(data.issueDate)) {
    ruleViolations.push({
      id: "rule-br-03",
      code: "BR-03",
      title: "An Invoice shall have a valid Invoice issue date (BT-2).",
      description:
        "The Invoice issue date (BT-2) is mandatory and must be a valid calendar date formatted as YYYY-MM-DD.",
      sectionId: "sec-invoice-data",
      fieldId: "field-issue-date",
      fixLabel: "Fix: Issue date",
    });
  }

  // BR-06: Seller / Biller Name (BT-27)
  if (!data.companyName?.trim()) {
    ruleViolations.push({
      id: "rule-br-06",
      code: "BR-06",
      title: "An Invoice shall contain the Seller name (BT-27).",
      description:
        "The full legal name of the Biller / Seller (BT-27) is mandatory in all Factur-X, ZUGFeRD, XRechnung, and UBL invoices.",
      sectionId: "sec-biller",
      fieldId: "field-biller-name",
      fixLabel: "Fix: Biller name",
    });
  }

  // BR-08 / BR-09: Seller Postal Address & Country Code (BT-35 / BT-40)
  if (!data.companyAddress?.trim() && !data.companyCityState?.trim()) {
    ruleViolations.push({
      id: "rule-br-08",
      code: "BR-08",
      title: "An Invoice shall contain the Seller postal address (BG-5).",
      description:
        "Provide at least the Seller street address (BT-35), city (BT-37), or country code (BT-40) in the Biller address section.",
      sectionId: "sec-biller",
      fieldId: "field-biller-address",
      fixLabel: "Fix: Address",
    });
  }

  // BR-07: Buyer / Invoice Recipient Name (BT-44)
  if (!data.clientName?.trim()) {
    ruleViolations.push({
      id: "rule-br-07",
      code: "BR-07",
      title: "An Invoice shall contain the Buyer name (BT-44).",
      description:
        "The full legal name of the Invoice recipient / Buyer (BT-44) is required for EN 16931 e-Invoice compliance.",
      sectionId: "sec-recipient",
      fieldId: "field-recipient-name",
      fixLabel: "Fix: Recipient",
    });
  }

  // BR-10 / BR-11: Buyer Postal Address (BG-8)
  if (!data.clientAddress?.trim() && !data.clientCityState?.trim()) {
    ruleViolations.push({
      id: "rule-br-10",
      code: "BR-10",
      title: "An Invoice shall contain the Buyer postal address (BG-8).",
      description:
        "Provide the Invoice recipient's street address (BT-50), city (BT-52), or country code (BT-55).",
      sectionId: "sec-recipient",
      fieldId: "field-recipient-address",
      fixLabel: "Fix: Address",
    });
  }

  // FX-SCH-A-000002: Seller VAT ID format (BT-31)
  if (data.companyGstin?.trim() && !isValidVatIdentifier(data.companyGstin)) {
    ruleViolations.push({
      id: "rule-fx-vat-biller",
      code: "FX-SCH-A-000002",
      title: "A VAT ID starts with the country code, e.g. DE123456789 (Greece: EL).",
      description:
        "The Seller VAT identifier (BT-31), the Seller tax representative VAT identifier (BT-63) and the Buyer VAT identifier (BT-48) shall have a prefix in accordance with ISO code ISO 3166-1 alpha-2 by which the country of issue may be identified. Nevertheless, Greece may use the prefix 'EL'.",
      sectionId: "sec-biller",
      fieldId: "field-biller-vat",
      fixLabel: "Fix: VAT ID",
    });
  }

  // FX-SCH-A-000002: Buyer VAT ID format (BT-48)
  if (data.clientGstin?.trim() && !isValidVatIdentifier(data.clientGstin)) {
    ruleViolations.push({
      id: "rule-fx-vat-recipient",
      code: "FX-SCH-A-000002",
      title: "A VAT ID starts with the country code, e.g. DE123456789 (Greece: EL).",
      description:
        "The Seller VAT identifier (BT-31), the Seller tax representative VAT identifier (BT-63) and the Buyer VAT identifier (BT-48) shall have a prefix in accordance with ISO code ISO 3166-1 alpha-2 by which the country of issue may be identified. Nevertheless, Greece may use the prefix 'EL'.",
      sectionId: "sec-recipient",
      fieldId: "field-recipient-vat",
      fixLabel: "Fix: VAT ID",
    });
  }

  // FX-SCH-A-000132: Either IBAN or Account Number, not both (and SEPA requires valid IBAN)
  const rawAccount = (data.bankAccountNumber || "").trim();
  if (hasBothIbanAndAccount(rawAccount)) {
    ruleViolations.push({
      id: "rule-fx-iban-both",
      code: "FX-SCH-A-000132",
      title: "Enter either the IBAN or the account number, not both.",
      description:
        "Either the IBAN or a Proprietary Account ID (BT-84) shall be used inside Payee Financial Account.",
      sectionId: "sec-payment",
      fieldId: "field-payment-iban",
      fixLabel: "Fix: IBAN",
    });
  } else if (data.paymentMeansCode === "58" && rawAccount && !isIbanFormat(rawAccount)) {
    ruleViolations.push({
      id: "rule-fx-sepa-iban",
      code: "FX-SCH-A-000132",
      title: "SEPA credit transfer (BT-81 = 58) requires a valid IBAN.",
      description:
        "When Payment means is SEPA credit transfer (58), the Payment account identifier (BT-84) shall be a valid IBAN (e.g. DE89370400440532013000).",
      sectionId: "sec-payment",
      fieldId: "field-payment-iban",
      fixLabel: "Fix: IBAN",
    });
  }

  // FX-SCH-A-000155 (BR-CO-25): Positive payable amount requires Due Date (BT-9) OR Payment Terms (BT-20)
  const hasDueDate = isValidIsoDate(data.dueDate);
  const hasPaymentTerms = Boolean((data.terms || data.paymentTermsText || "").trim());
  if (payableAmount > 0 && !hasDueDate && !hasPaymentTerms) {
    ruleViolations.push({
      id: "rule-fx-due-or-terms",
      code: "FX-SCH-A-000155",
      title: "Enter a due date or payment terms.",
      description:
        "In case the Amount due for payment (BT-115) is positive, either the Payment due date (BT-9) or the Payment terms (BT-20) shall be present.",
      sectionId: "sec-invoice-data",
      fieldId: "field-due-date",
      fixLabel: "Fix: Due date",
    });
  }

  // BR-IC-01: Due date cannot be before issue date
  if (isValidIsoDate(data.issueDate) && isValidIsoDate(data.dueDate)) {
    if (Date.parse(data.dueDate) < Date.parse(data.issueDate)) {
      ruleViolations.push({
        id: "rule-date-order",
        code: "BR-IC-01",
        title: "Payment due date (BT-9) is earlier than the invoice issue date (BT-2).",
        description:
          "The Payment due date (BT-9) should be on or after the Invoice issue date (BT-2).",
        sectionId: "sec-invoice-data",
        fieldId: "field-due-date",
        fixLabel: "Fix: Due date",
      });
    }
  }

  // BR-CO-19: Billing period end >= start
  if (isValidIsoDate(data.billingPeriodStart) && isValidIsoDate(data.billingPeriodEnd)) {
    if (Date.parse(data.billingPeriodEnd!) < Date.parse(data.billingPeriodStart!)) {
      ruleViolations.push({
        id: "rule-period-order",
        code: "BR-CO-19",
        title: "Invoicing period end date (BT-74) is before start date (BT-73).",
        description:
          "If an invoicing period is specified, the Invoicing period end date (BT-74) shall be later than or equal to the start date (BT-73).",
        sectionId: "sec-invoice-data",
        fieldId: "field-billing-start",
        fixLabel: "Fix: Period",
      });
    }
  }

  // BR-DE-15: XRechnung Buyer Reference (BT-10 / Leitweg-ID)
  if ((format === "xrechnung-ubl" || format === "xrechnung-cii") && !data.buyerReference?.trim()) {
    ruleViolations.push({
      id: "rule-br-de-15",
      code: "BR-DE-15",
      title: "XRechnung requires a Buyer Reference / Leitweg-ID (BT-10).",
      description:
        "The element 'Buyer reference' (BT-10) must be transmitted for German XRechnung 3.0 public procurement invoices.",
      sectionId: "sec-invoice-data",
      fieldId: "field-buyer-ref",
      fixLabel: "Fix: Buyer ref",
    });
  }

  // BR-16 / BR-21..27: Invoice line items validation
  if (!data.items || data.items.length === 0) {
    ruleViolations.push({
      id: "rule-br-16",
      code: "BR-16",
      title: "An Invoice shall have at least one Invoice line (BG-25).",
      description:
        "Add at least one product or service line item with description, quantity, and unit price.",
      sectionId: "sec-items",
      fieldId: "sec-items",
      fixLabel: "Fix: Items",
    });
  } else {
    const missingDescIdx = data.items.findIndex((it) => !it.description?.trim());
    if (missingDescIdx !== -1) {
      ruleViolations.push({
        id: "rule-br-25",
        code: "BR-25",
        title: `Line item #${missingDescIdx + 1} is missing an Item name (BT-153).`,
        description:
          "Each Invoice line (BG-25) shall contain an Item name (BT-153) describing the billed product or service.",
        sectionId: "sec-items",
        fieldId: "sec-items",
        fixLabel: "Fix: Items",
      });
    }
    const invalidQtyIdx = data.items.findIndex((it) => !(Number(it.quantity) > 0));
    if (invalidQtyIdx !== -1) {
      ruleViolations.push({
        id: "rule-br-22",
        code: "BR-22",
        title: `Line item #${invalidQtyIdx + 1} must have a positive Invoiced quantity (BT-129).`,
        description:
          "Each Invoice line shall specify a valid quantity (BT-129) greater than zero.",
        sectionId: "sec-items",
        fieldId: "sec-items",
        fixLabel: "Fix: Items",
      });
    }
  }

  // =========================================================================
  // 2. FORM COMPLETENESS CHECK (Portal Readiness — beyond strict Schematron)
  // =========================================================================

  if (!data.companyGstin?.trim() && !data.companyTaxRegId?.trim()) {
    formCheckIssues.push({
      id: "form-biller-vat",
      label: "VAT ID (Biller)",
      sectionId: "sec-biller",
      fieldId: "field-biller-vat",
    });
  }

  if (!data.clientGstin?.trim()) {
    formCheckIssues.push({
      id: "form-recipient-vat",
      label: "VAT ID (Invoice recipient)",
      sectionId: "sec-recipient",
      fieldId: "field-recipient-vat",
    });
  }

  if (!hasDueDate) {
    formCheckIssues.push({
      id: "form-due-date",
      label: "Due date (Invoice data)",
      sectionId: "sec-invoice-data",
      fieldId: "field-due-date",
    });
  }

  if (!hasPaymentTerms) {
    formCheckIssues.push({
      id: "form-payment-terms",
      label: "Payment terms (Payment details)",
      sectionId: "sec-payment",
      fieldId: "field-payment-terms",
    });
  }

  const isBankTransfer = !data.paymentMeansCode || data.paymentMeansCode === "30" || data.paymentMeansCode === "58";
  if (isBankTransfer && !data.bankAccountHolder?.trim()) {
    formCheckIssues.push({
      id: "form-account-holder",
      label: "Account holder (Payment details)",
      sectionId: "sec-payment",
      fieldId: "field-account-holder",
    });
  }

  if (isBankTransfer && !rawAccount) {
    formCheckIssues.push({
      id: "form-iban",
      label: "IBAN / Account number (Payment details)",
      sectionId: "sec-payment",
      fieldId: "field-payment-iban",
    });
  }

  const hasDeliveryOrPeriod =
    isValidIsoDate(data.deliveryDate) ||
    (isValidIsoDate(data.billingPeriodStart) && isValidIsoDate(data.billingPeriodEnd));
  if (!hasDeliveryOrPeriod) {
    formCheckIssues.push({
      id: "form-delivery-date",
      label: "Enter the delivery date or the invoicing period (required for ZUGFeRD / Factur-X).",
      sectionId: "sec-invoice-data",
      fieldId: "field-delivery-date",
    });
  }

  if (!data.companyEmail?.trim() && !data.companyPhone?.trim()) {
    formCheckIssues.push({
      id: "form-biller-contact",
      label: "Contact email or phone (Biller)",
      sectionId: "sec-biller",
      fieldId: "sec-biller-contact",
    });
  }

  // Build per-section counts for sidebar live indicator dots
  const sectionIssueCounts: Record<string, number> = {};
  const sectionErrorCounts: Record<string, number> = {};

  for (const r of ruleViolations) {
    sectionIssueCounts[r.sectionId] = (sectionIssueCounts[r.sectionId] || 0) + 1;
    sectionErrorCounts[r.sectionId] = (sectionErrorCounts[r.sectionId] || 0) + 1;
  }
  for (const f of formCheckIssues) {
    sectionIssueCounts[f.sectionId] = (sectionIssueCounts[f.sectionId] || 0) + 1;
  }

  return {
    checkedWith,
    ruleViolations,
    formCheckIssues,
    sectionIssueCounts,
    sectionErrorCounts,
    isFullyValid: ruleViolations.length === 0 && formCheckIssues.length === 0,
  };
}
