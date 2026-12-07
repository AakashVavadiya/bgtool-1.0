import { ThemedSelect } from "@/components/ui/ThemedSelect";
import React, { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  FileText,
  Type,
  Heading1,
  Heading2,
  Minus,
  MoveVertical,
  TextCursorInput,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Hash,
  Coins,
  Calendar,
  Clock,
  Mail,
  Phone,
  CheckSquare,
  ListChecks,
  CircleDot,
  ChevronDownSquare,
  PenTool,
  Plus,
  Trash2,
  Copy,
  ArrowUp,
  ArrowDown,
  Maximize2,
  Minimize2,
  Eye,
  FileDown,
  RotateCcw,
  Undo2,
  Redo2,
  Settings2,
  Sliders,
  FolderOpen,
  Save,
  Sparkles,
  GripVertical,
  Check,
  X,
  Layers,
  ChevronRight,
  HelpCircle,
  Users,
  MapPin,
  Columns2,
  Square,
  Scissors,
  Calculator,
  Landmark,
  Grid3X3,
  MousePointerClick,
  Image as ImageIcon,
  Table as TableIcon,
  Upload,
  Sun,
  Moon,
} from "lucide-react";
import {
  generateFillableFormPdf,
  type FillableFormConfig,
  type FormElementItem,
  type FormElementKind,
  type FillableFormPageSettings,
} from "@/lib/pdf-engine";
import { type Tool } from "@/lib/tools";
import { toast } from "sonner";

// Pre-packaged Starter Form matching reference
const INITIAL_REGISTRATION_ELEMENTS: FormElementItem[] = [
  {
    id: "el_h1",
    kind: "h1",
    label: "Registration",
    name: "form_title",
    width: "full",
  },
  {
    id: "el_intro",
    kind: "text",
    label: "Please fill in this form and send it back to us. Fields marked with * are required.",
    name: "form_intro",
    width: "full",
  },
  {
    id: "el_first_name",
    kind: "text_field",
    label: "First name",
    name: "first_name",
    placeholder: "Enter first name",
    required: true,
    width: "half",
  },
  {
    id: "el_last_name",
    kind: "text_field",
    label: "Last name",
    name: "last_name",
    placeholder: "Enter last name",
    required: true,
    width: "half",
  },
  {
    id: "el_email",
    kind: "email",
    label: "Email",
    name: "email",
    placeholder: "your.email@example.com",
    required: true,
    width: "half",
  },
  {
    id: "el_phone",
    kind: "phone",
    label: "Phone",
    name: "phone",
    placeholder: "+1 (555) 000-0000",
    required: false,
    width: "half",
  },
  {
    id: "el_dob",
    kind: "date",
    label: "Date of birth",
    name: "date_of_birth",
    placeholder: "dd/mm/yyyy",
    required: false,
    width: "half",
  },
  {
    id: "el_persons",
    kind: "dropdown",
    label: "Number of persons",
    name: "number_of_persons",
    required: false,
    width: "half",
    options: ["1 person", "2 persons", "3 persons", "4+ persons"],
  },
  {
    id: "el_meal",
    kind: "radio_group",
    label: "Meal",
    name: "meal_choice",
    required: false,
    width: "full",
    options: ["Meat", "Vegetarian", "Vegan"],
  },
  {
    id: "el_bring",
    kind: "checkbox_group",
    label: "I will bring",
    name: "bring_items",
    required: false,
    width: "full",
    options: ["Salad", "Cake", "Drinks"],
  },
  {
    id: "el_comments",
    kind: "text_box",
    label: "Comments",
    name: "comments",
    placeholder: "Write any special notes or dietary requirements here...",
    required: false,
    width: "full",
  },
  {
    id: "el_agree",
    kind: "checkbox",
    label: "I agree that my details are used to organise the event.",
    name: "terms_agree",
    required: true,
    width: "full",
  },
];

// Brand theme: White, Orange (#ff5500) and Black
const INITIAL_SETTINGS: FillableFormPageSettings = {
  title: "Registration",
  pageSize: "a4",
  orientation: "portrait",
  margins: { top: 18, right: 20, bottom: 18, left: 20 },
  headerText: "Registration Form",
  footerText: "Registration",
  showPageNumbers: true,
  accentColor: "#ff5500", // Brand Orange
};

// Dedicated Job Application Starter Form for /tools/pdf-job-application
const INITIAL_JOB_APPLICATION_ELEMENTS: FormElementItem[] = [
  {
    id: "job_h1",
    kind: "h1",
    label: "Job Application",
    name: "job_form_title",
    width: "full",
  },
  {
    id: "job_intro",
    kind: "text",
    label: "Please complete this job application accurately. Fields marked with * are required.",
    name: "job_form_intro",
    width: "full",
  },
  {
    id: "job_sec_personal",
    kind: "h2",
    label: "1. Personal Information",
    name: "sec_personal",
    width: "full",
  },
  {
    id: "job_first_name",
    kind: "text_field",
    label: "First Name",
    name: "applicant_first_name",
    placeholder: "Enter your first name",
    required: true,
    width: "half",
  },
  {
    id: "job_last_name",
    kind: "text_field",
    label: "Last Name",
    name: "applicant_last_name",
    placeholder: "Enter your last name",
    required: true,
    width: "half",
  },
  {
    id: "job_email",
    kind: "email",
    label: "Email Address",
    name: "applicant_email",
    placeholder: "name@example.com",
    required: true,
    width: "half",
  },
  {
    id: "job_phone",
    kind: "phone",
    label: "Phone Number",
    name: "applicant_phone",
    placeholder: "+1 (555) 000-0000",
    required: true,
    width: "half",
  },
  {
    id: "job_address",
    kind: "text_field",
    label: "Current Address / City",
    name: "applicant_address",
    placeholder: "Street address, City, State, Postal Code",
    required: false,
    width: "full",
  },
  {
    id: "job_portfolio",
    kind: "text_field",
    label: "LinkedIn / Portfolio URL",
    name: "portfolio_url",
    placeholder: "https://linkedin.com/in/yourprofile",
    required: false,
    width: "full",
  },
  {
    id: "job_sec_position",
    kind: "h2",
    label: "2. Position & Availability",
    name: "sec_position",
    width: "full",
  },
  {
    id: "job_role",
    kind: "text_field",
    label: "Position Applied For",
    name: "position_applied",
    placeholder: "e.g. Senior Frontend Engineer",
    required: true,
    width: "half",
  },
  {
    id: "job_dept",
    kind: "dropdown",
    label: "Department",
    name: "department",
    required: false,
    width: "half",
    options: ["Engineering", "Design & Product", "Marketing", "Sales", "Operations", "Finance & HR"],
  },
  {
    id: "job_emp_type",
    kind: "radio_group",
    label: "Employment Type",
    name: "employment_type",
    required: true,
    width: "full",
    options: ["Full-time", "Part-time", "Contract", "Internship"],
  },
  {
    id: "job_work_mode",
    kind: "radio_group",
    label: "Work Preference",
    name: "work_preference",
    required: false,
    width: "full",
    options: ["On-site", "Hybrid", "Remote"],
  },
  {
    id: "job_start_date",
    kind: "date",
    label: "Earliest Available Start Date",
    name: "start_date",
    placeholder: "dd/mm/yyyy",
    required: false,
    width: "half",
  },
  {
    id: "job_salary",
    kind: "amount",
    label: "Expected Salary / Compensation",
    name: "expected_salary",
    placeholder: "e.g. 85,000",
    required: false,
    width: "half",
  },
  {
    id: "job_sec_exp",
    kind: "h2",
    label: "3. Experience & Education",
    name: "sec_experience",
    width: "full",
  },
  {
    id: "job_exp_years",
    kind: "dropdown",
    label: "Total Years of Experience",
    name: "years_experience",
    required: true,
    width: "half",
    options: ["Fresher (0-1 year)", "1-3 years", "3-5 years", "5-8 years", "8+ years"],
  },
  {
    id: "job_education",
    kind: "dropdown",
    label: "Highest Qualification",
    name: "highest_education",
    required: false,
    width: "half",
    options: ["High School", "Diploma / Certification", "Bachelor's Degree", "Master's Degree", "Doctorate / PhD"],
  },
  {
    id: "job_last_employer",
    kind: "text_field",
    label: "Current / Most Recent Employer & Title",
    name: "recent_employer",
    placeholder: "Company Name — Role (Year - Year)",
    required: false,
    width: "full",
  },
  {
    id: "job_skills",
    kind: "text_box",
    label: "Key Skills, Tools & Certifications",
    name: "key_skills",
    placeholder: "List relevant technical skills, languages, or certifications...",
    required: false,
    width: "full",
  },
  {
    id: "job_cover",
    kind: "text_box",
    label: "Why would you like to join our team?",
    name: "cover_note",
    placeholder: "Share a brief summary of your background and motivation...",
    required: false,
    width: "full",
  },
  {
    id: "job_sec_decl",
    kind: "h2",
    label: "4. Declaration & Signature",
    name: "sec_declaration",
    width: "full",
  },
  {
    id: "job_certify",
    kind: "checkbox",
    label: "I certify that the information provided in this job application is true and complete to the best of my knowledge.",
    name: "applicant_certification",
    required: true,
    width: "full",
  },
  {
    id: "job_signature",
    kind: "signature",
    label: "Applicant Signature",
    name: "applicant_signature",
    required: true,
    width: "half",
  },
  {
    id: "job_sign_date",
    kind: "date",
    label: "Date Signed",
    name: "date_signed",
    placeholder: "dd/mm/yyyy",
    required: true,
    width: "half",
  },
];

const INITIAL_JOB_APPLICATION_SETTINGS: FillableFormPageSettings = {
  title: "Job Application",
  pageSize: "a4",
  orientation: "portrait",
  margins: { top: 18, right: 20, bottom: 18, left: 20 },
  headerText: "Job Application Form",
  footerText: "Job Application",
  showPageNumbers: true,
  accentColor: "#ff5500",
};

interface DragSourceData {
  type: "palette" | "canvas";
  kind?: FormElementKind | undefined;
  label?: string | undefined;
  width?: "full" | "half" | undefined;
  id?: string | undefined;
  index?: number | undefined;
}

interface FillableFormStudioProps {
  tool: Tool;
  processing: boolean;
  onGeneratePdf: (config: FillableFormConfig) => void;
  onClose?: () => void;
}

export function FillableFormStudio({
  tool,
  processing,
  onGeneratePdf,
  onClose,
}: FillableFormStudioProps) {
  // Theme state: Day Mode (White/Light) vs Night Mode (Black/Dark)
  const [isNightMode, setIsNightMode] = useState<boolean>(() => {
    if (typeof document === "undefined") return false;
    return document.documentElement.classList.contains("dark");
  });

  const isJobApplicationTool = tool.slug === "pdf-job-application";
  const defaultSettings = isJobApplicationTool ? INITIAL_JOB_APPLICATION_SETTINGS : INITIAL_SETTINGS;
  const defaultElements = isJobApplicationTool ? INITIAL_JOB_APPLICATION_ELEMENTS : INITIAL_REGISTRATION_ELEMENTS;
  const defaultSelectedId = isJobApplicationTool ? "job_first_name" : "el_first_name";

  const [settings, setSettings] = useState<FillableFormPageSettings>(defaultSettings);
  const [elements, setElements] = useState<FormElementItem[]>(defaultElements);
  const [selectedId, setSelectedId] = useState<string | null>(defaultSelectedId);
  const [isTryItOutMode, setIsTryItOutMode] = useState<boolean>(false);
  const [tryItOutValues, setTryItOutValues] = useState<Record<string, any>>({});
  const [zoomLevel, setZoomLevel] = useState<number>(100);
  const [showRightInspector, setShowRightInspector] = useState<boolean>(true);
  const [activeRightTab, setActiveRightTab] = useState<"element" | "page">("element");
  const [history, setHistory] = useState<FormElementItem[][]>([defaultElements]);
  const [historyIndex, setHistoryIndex] = useState<number>(0);

  // Sync starter template if user navigates directly between fillable form tool slugs
  useEffect(() => {
    const nextSettings = tool.slug === "pdf-job-application" ? INITIAL_JOB_APPLICATION_SETTINGS : INITIAL_SETTINGS;
    const nextElements = tool.slug === "pdf-job-application" ? INITIAL_JOB_APPLICATION_ELEMENTS : INITIAL_REGISTRATION_ELEMENTS;
    const nextSelected = tool.slug === "pdf-job-application" ? "job_first_name" : "el_first_name";
    setSettings(nextSettings);
    setElements(nextElements);
    setSelectedId(nextSelected);
    setHistory([nextElements]);
    setHistoryIndex(0);
    setTryItOutValues({});
  }, [tool.slug]);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [showTemplateModal, setShowTemplateModal] = useState<boolean>(false);

  // Drag & drop state
  const [dragSource, setDragSource] = useState<DragSourceData | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const fileInputImportRef = useRef<HTMLInputElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);

  const selectedElement = elements.find((e) => e.id === selectedId) || null;

  // Sync theme with document class (observes html.dark class changes)
  useEffect(() => {
    if (typeof document === "undefined") return;
    const updateTheme = () => {
      setIsNightMode(document.documentElement.classList.contains("dark"));
    };
    updateTheme();
    const observer = new MutationObserver(updateTheme);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);

  // Lock body overflow so page behind full screen cannot scroll
  useEffect(() => {
    if (typeof document === "undefined") return;
    const origOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = origOverflow;
    };
  }, []);

  // Toggle Day Mode (White) / Night Mode (Black)
  const toggleDayNightMode = () => {
    const nextDark = !isNightMode;
    setIsNightMode(nextDark);
    if (typeof document !== "undefined") {
      if (nextDark) {
        document.documentElement.classList.add("dark");
        localStorage.setItem("bg.theme.v1", "dark");
      } else {
        document.documentElement.classList.remove("dark");
        localStorage.setItem("bg.theme.v1", "light");
      }
    }
  };

  // Sync active right tab when element is selected
  useEffect(() => {
    if (selectedId) {
      setActiveRightTab("element");
    }
  }, [selectedId]);

  // History state updates for Undo / Redo
  const pushHistory = (newElements: FormElementItem[]) => {
    const updated = history.slice(0, historyIndex + 1);
    updated.push(newElements);
    setHistory(updated);
    setHistoryIndex(updated.length - 1);
    setElements(newElements);
  };

  const handleUndo = () => {
    if (historyIndex > 0) {
      setHistoryIndex(historyIndex - 1);
      setElements(history[historyIndex - 1]!);
    }
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      setHistoryIndex(historyIndex + 1);
      setElements(history[historyIndex + 1]!);
    }
  };

  // Helper factory for creating new FormElementItem
  const buildNewElement = (
    kind: FormElementKind,
    defaultLabel?: string,
    width: "full" | "half" = "full"
  ): FormElementItem => {
    const id = `el_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    let label = defaultLabel || "New Field";
    let name = label.toLowerCase().replace(/[^a-z0-9]/g, "_");
    let options: string[] | undefined = undefined;
    let placeholder: string | undefined = undefined;
    let characterCount: number | undefined = undefined;
    let currencySymbol: string | undefined = undefined;
    let buttonText: string | undefined = undefined;
    let buttonAction: "submit" | "print" | "reset" | undefined = undefined;
    let textAlign: "left" | "center" | "right" | undefined = undefined;
    let spaceHeight: "sm" | "md" | "lg" | undefined = undefined;

    switch (kind) {
      case "h1":
        label = defaultLabel || "Heading Title";
        name = "heading";
        textAlign = "left";
        break;
      case "h2":
        label = defaultLabel || "Subheading Section";
        name = "subheading";
        textAlign = "left";
        break;
      case "text":
        label = defaultLabel || "Please enter your information below. Fields marked with * are required.";
        name = "info_text";
        textAlign = "left";
        break;
      case "line":
        label = "Divider Line";
        name = "divider";
        break;
      case "space":
        label = "Spacer";
        name = "spacer";
        spaceHeight = "md";
        break;
      case "page_break":
        label = "Page Break";
        name = "page_break";
        break;
      case "image":
        label = defaultLabel || "Picture / Logo Container";
        name = "logo_image";
        break;
      case "text_field":
        label = defaultLabel || "Text field";
        name = "text_input";
        placeholder = "Enter text...";
        break;
      case "text_box":
        label = defaultLabel || "Comments / Multi-line Box";
        name = "comments";
        placeholder = "Enter notes or comments...";
        break;
      case "number":
        label = defaultLabel || "Number";
        name = "number_input";
        placeholder = "0";
        break;
      case "amount":
        label = defaultLabel || "Amount";
        name = "amount_input";
        placeholder = "0.00";
        currencySymbol = "$";
        break;
      case "calculation":
        label = defaultLabel || "Calculation / Total";
        name = "calculation_total";
        placeholder = "0.00";
        currencySymbol = "$";
        break;
      case "date":
        label = defaultLabel || "Date of birth";
        name = "date_input";
        placeholder = "dd/mm/yyyy";
        break;
      case "time":
        label = defaultLabel || "Time";
        name = "time_input";
        placeholder = "hh:mm";
        break;
      case "email":
        label = defaultLabel || "Email";
        name = "email_address";
        placeholder = "name@example.com";
        break;
      case "phone":
        label = defaultLabel || "Phone";
        name = "phone_number";
        placeholder = "+1 (555) 000-0000";
        break;
      case "iban":
        label = defaultLabel || "IBAN";
        name = "iban_account";
        placeholder = "DE89 3704 0044 0532 0130 00";
        break;
      case "character_boxes":
        label = defaultLabel || "Character boxes";
        name = "code_boxes";
        characterCount = 8;
        break;
      case "checkbox":
        label = defaultLabel || "I agree to the terms and conditions";
        name = "agree_terms";
        break;
      case "checkbox_group":
        label = defaultLabel || "I will bring";
        name = "selected_options";
        options = ["Option A", "Option B", "Option C"];
        break;
      case "radio_group":
        label = defaultLabel || "Meal choice";
        name = "choice";
        options = ["Meat", "Vegetarian", "Vegan"];
        break;
      case "dropdown":
        label = defaultLabel || "Number of persons";
        name = "selection";
        options = ["1 person", "2 persons", "3 persons", "4+ persons"];
        break;
      case "signature":
        label = defaultLabel || "Authorized Signature & Date";
        name = "signature";
        break;
      case "button":
        label = defaultLabel || "Submit Form";
        name = "submit_btn";
        buttonText = defaultLabel || "Submit Form";
        buttonAction = "submit";
        break;
    }

    return {
      id,
      kind,
      label,
      name,
      width,
      required: false,
      options,
      placeholder,
      characterCount,
      currencySymbol,
      buttonText,
      buttonAction,
      textAlign,
      spaceHeight,
    };
  };

  // Add a new element from the left palette (click)
  const handleAddElement = (
    kind: FormElementKind,
    defaultLabel?: string,
    width: "full" | "half" = "full"
  ) => {
    const newItem = buildNewElement(kind, defaultLabel, width);
    const updated = [...elements, newItem];
    pushHistory(updated);
    setSelectedId(newItem.id);
    toast.success(`Added ${newItem.label}`);
  };

  // Handle drop at a specific index from palette OR canvas
  const handleDropAtIndex = (targetIndex: number, e: React.DragEvent) => {
    e.preventDefault();
    setDragOverIndex(null);

    let data: DragSourceData | null = dragSource;
    if (!data) {
      try {
        const raw = e.dataTransfer.getData("application/json");
        if (raw) data = JSON.parse(raw);
      } catch {}
    }

    if (!data) return;

    if (data.type === "palette" && data.kind) {
      const newItem = buildNewElement(data.kind, data.label, data.width || "full");
      const updated = [...elements];
      const safeIndex = Math.max(0, Math.min(targetIndex, updated.length));
      updated.splice(safeIndex, 0, newItem);
      pushHistory(updated);
      setSelectedId(newItem.id);
      toast.success(`Inserted ${newItem.label}`);
    } else if (data.type === "canvas" && data.id) {
      const fromIndex = elements.findIndex((el) => el.id === data.id);
      if (fromIndex === -1) return;
      const updated = [...elements];
      const [itemToMove] = updated.splice(fromIndex, 1);
      if (!itemToMove) return;
      const adjustedTarget = targetIndex > fromIndex ? targetIndex - 1 : targetIndex;
      const safeIndex = Math.max(0, Math.min(adjustedTarget, updated.length));
      updated.splice(safeIndex, 0, itemToMove);
      pushHistory(updated);
      setSelectedId(itemToMove.id);
      toast.success(`Moved ${itemToMove.label}`);
    }

    setDragSource(null);
  };

  // Add ready-made grouped presets
  const handleAddReadyMadeGroup = (groupType: "name" | "email_phone" | "address" | "table_total") => {
    const timestamp = Date.now();
    let newItems: FormElementItem[] = [];

    if (groupType === "name") {
      newItems = [
        {
          id: `el_${timestamp}_fn`,
          kind: "text_field",
          label: "First name",
          name: "first_name",
          placeholder: "First name",
          required: true,
          width: "half",
        },
        {
          id: `el_${timestamp}_ln`,
          kind: "text_field",
          label: "Last name",
          name: "last_name",
          placeholder: "Last name",
          required: true,
          width: "half",
        },
      ];
    } else if (groupType === "email_phone") {
      newItems = [
        {
          id: `el_${timestamp}_em`,
          kind: "email",
          label: "Email",
          name: "email",
          placeholder: "example@email.com",
          required: true,
          width: "half",
        },
        {
          id: `el_${timestamp}_ph`,
          kind: "phone",
          label: "Phone",
          name: "phone",
          placeholder: "+1 (555) 000-0000",
          required: false,
          width: "half",
        },
      ];
    } else if (groupType === "address") {
      newItems = [
        {
          id: `el_${timestamp}_str`,
          kind: "text_field",
          label: "Street Address",
          name: "street_address",
          placeholder: "123 Main St, Suite 400",
          required: false,
          width: "full",
        },
        {
          id: `el_${timestamp}_city`,
          kind: "text_field",
          label: "City",
          name: "city",
          placeholder: "New York",
          required: false,
          width: "half",
        },
        {
          id: `el_${timestamp}_zip`,
          kind: "text_field",
          label: "Postal / ZIP Code",
          name: "postal_code",
          placeholder: "10001",
          required: false,
          width: "half",
        },
      ];
    } else if (groupType === "table_total") {
      newItems = [
        {
          id: `el_${timestamp}_item_desc`,
          kind: "text_field",
          label: "Item Description",
          name: "item_description",
          placeholder: "Product or Service description",
          required: true,
          width: "half",
        },
        {
          id: `el_${timestamp}_item_qty`,
          kind: "number",
          label: "Quantity",
          name: "item_quantity",
          placeholder: "1",
          required: true,
          width: "half",
        },
        {
          id: `el_${timestamp}_unit_price`,
          kind: "amount",
          label: "Unit Price ($)",
          name: "unit_price",
          placeholder: "0.00",
          required: true,
          width: "half",
        },
        {
          id: `el_${timestamp}_calc_total`,
          kind: "calculation",
          label: "Total Amount ($)",
          name: "total_amount",
          placeholder: "0.00",
          width: "half",
        },
      ];
    }

    const updated = [...elements, ...newItems];
    pushHistory(updated);
    if (newItems[0]) setSelectedId(newItems[0].id);
    toast.success("Added ready-made group");
  };

  // Move element Up or Down
  const handleMove = (index: number, direction: "up" | "down") => {
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= elements.length) return;
    const updated = [...elements];
    const item = updated[index]!;
    updated[index] = updated[targetIndex]!;
    updated[targetIndex] = item;
    pushHistory(updated);
  };

  // Toggle width between half (50%) and full (100%)
  const handleToggleWidth = (id: string) => {
    const updated = elements.map((e) =>
      e.id === id ? { ...e, width: (e.width === "half" ? "full" : "half") as "full" | "half" } : e
    );
    pushHistory(updated);
  };

  // Duplicate an element
  const handleDuplicate = (id: string) => {
    const idx = elements.findIndex((e) => e.id === id);
    if (idx === -1) return;
    const original = elements[idx]!;
    const duplicate: FormElementItem = {
      ...original,
      id: `el_${Date.now()}_copy`,
      name: `${original.name}_copy`,
      label: `${original.label} (Copy)`,
    };
    const updated = [...elements.slice(0, idx + 1), duplicate, ...elements.slice(idx + 1)];
    pushHistory(updated);
    setSelectedId(duplicate.id);
    toast.success("Element duplicated");
  };

  // Delete an element
  const handleDelete = (id: string) => {
    const updated = elements.filter((e) => e.id !== id);
    pushHistory(updated);
    if (selectedId === id) {
      setSelectedId(updated[0]?.id || null);
    }
    toast.success("Element deleted");
  };

  // Update selected element property
  const handleUpdateSelected = (patch: Partial<FormElementItem>, commitImmediately = false) => {
    if (!selectedId) return;
    const updated = elements.map((e) => (e.id === selectedId ? { ...e, ...patch } : e));
    setElements(updated);
    if (commitImmediately) {
      const updatedHistory = history.slice(0, historyIndex + 1);
      updatedHistory.push(updated);
      setHistory(updatedHistory);
      setHistoryIndex(updatedHistory.length - 1);
    }
  };

  // Save changes to history on blur
  const commitHistory = () => {
    const currentHead = history[historyIndex];
    if (!currentHead || JSON.stringify(currentHead) !== JSON.stringify(elements)) {
      const updatedHistory = history.slice(0, historyIndex + 1);
      updatedHistory.push(elements);
      setHistory(updatedHistory);
      setHistoryIndex(updatedHistory.length - 1);
    }
  };

  // Export form design as JSON file
  const handleExportJson = () => {
    const config: FillableFormConfig = { settings, elements };
    const blob = new Blob([JSON.stringify(config, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${settings.title || "Form"}_template.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Saved form template (.json)");
  };

  // Import form design from JSON file
  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string) as FillableFormConfig;
        if (parsed.settings && Array.isArray(parsed.elements)) {
          setSettings(parsed.settings);
          setElements(parsed.elements);
          pushHistory(parsed.elements);
          setSelectedId(parsed.elements[0]?.id || null);
          toast.success("Loaded form template!");
        } else {
          toast.error("Invalid form template format.");
        }
      } catch {
        toast.error("Failed to parse JSON form template.");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  // Toggle native browser fullscreen
  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  // Trigger real PDF creation
  const handleCreatePdf = () => {
    if (elements.length === 0) {
      toast.error("Please add at least one field to create your PDF form.");
      return;
    }
    onGeneratePdf({
      settings,
      elements,
    });
  };

  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      className={`fixed inset-0 z-[99999] flex flex-col h-screen w-screen select-none overflow-hidden font-sans transition-colors duration-200 ${
        isNightMode ? "bg-[#0a0a0c] text-neutral-100" : "bg-[#f8fafc] text-slate-900"
      }`}
    >
      {/* 1. TOP HEADER TOOLBAR (White in Day Mode, Deep Black in Night Mode) */}
      <header
        className={`h-14 border-b px-3 sm:px-4 flex items-center justify-between gap-2 shrink-0 z-30 transition-colors duration-200 ${
          isNightMode
            ? "bg-[#121215] border-white/10 text-white shadow-md"
            : "bg-white border-slate-200 text-slate-900 shadow-xs"
        }`}
      >
        {/* Left: Close, New, Open, Save, Undo, Redo, Editable Title */}
        <div className="flex items-center gap-1 sm:gap-2">
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className={`mr-1 p-1.5 rounded-lg transition-all cursor-pointer ${
                isNightMode
                  ? "text-neutral-400 hover:text-white hover:bg-white/10"
                  : "text-slate-500 hover:text-slate-900 hover:bg-slate-100"
              }`}
              title="Close Fullscreen Studio"
            >
              <X className="h-4 w-4" />
            </button>
          )}

          {/* New / Reset */}
          <button
            type="button"
            onClick={() => setShowTemplateModal(true)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              isNightMode
                ? "text-neutral-300 hover:text-white hover:bg-white/10"
                : "text-slate-700 hover:text-slate-950 hover:bg-slate-100"
            }`}
            title="Start New Form or Pick Template"
          >
            <Plus className="h-3.5 w-3.5 text-[#ff5500]" />
            <span className="hidden sm:inline">New</span>
          </button>

          {/* Open / Import */}
          <button
            type="button"
            onClick={() => fileInputImportRef.current?.click()}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              isNightMode
                ? "text-neutral-300 hover:text-white hover:bg-white/10"
                : "text-slate-700 hover:text-slate-950 hover:bg-slate-100"
            }`}
            title="Open / Import JSON Template"
          >
            <FolderOpen className="h-3.5 w-3.5 text-[#ff5500]" />
            <span className="hidden sm:inline">Open</span>
          </button>
          <input
            ref={fileInputImportRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportJson}
            className="hidden"
          />

          {/* Save / Export */}
          <button
            type="button"
            onClick={handleExportJson}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              isNightMode
                ? "text-neutral-300 hover:text-white hover:bg-white/10"
                : "text-slate-700 hover:text-slate-950 hover:bg-slate-100"
            }`}
            title="Save Template File (.json)"
          >
            <Save className="h-3.5 w-3.5 text-[#ff5500]" />
            <span className="hidden sm:inline">Save</span>
          </button>

          {/* Undo / Redo */}
          <div
            className={`h-4 w-[1px] mx-1 hidden sm:block ${
              isNightMode ? "bg-white/15" : "bg-slate-200"
            }`}
          />
          <button
            type="button"
            onClick={handleUndo}
            disabled={historyIndex <= 0}
            className={`p-1.5 rounded-lg disabled:opacity-30 disabled:cursor-not-allowed transition-all cursor-pointer ${
              isNightMode
                ? "text-neutral-400 hover:text-white hover:bg-white/10"
                : "text-slate-500 hover:text-slate-900 hover:bg-slate-100"
            }`}
            title="Undo"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={historyIndex >= history.length - 1}
            className={`p-1.5 rounded-lg disabled:opacity-30 disabled:cursor-not-allowed transition-all cursor-pointer ${
              isNightMode
                ? "text-neutral-400 hover:text-white hover:bg-white/10"
                : "text-slate-500 hover:text-slate-900 hover:bg-slate-100"
            }`}
            title="Redo"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </button>

          {/* Editable Form Title */}
          <div
            className={`h-4 w-[1px] mx-1 ${isNightMode ? "bg-white/15" : "bg-slate-200"}`}
          />
          <input
            type="text"
            value={settings.title}
            onChange={(e) => setSettings({ ...settings, title: e.target.value })}
            className={`font-bold text-xs sm:text-sm px-2 py-1 rounded-md border outline-none max-w-[130px] sm:max-w-[200px] truncate transition-colors ${
              isNightMode
                ? "bg-transparent text-white border-transparent hover:bg-white/5 focus:bg-white/10 focus:border-white/20"
                : "bg-transparent text-slate-900 border-transparent hover:bg-slate-100 focus:bg-white focus:border-slate-300"
            }`}
            title="Click to rename form title"
          />
        </div>

        {/* Right: Day/Night Toggle, Zoom, Fullscreen, Page & Design, Try it out, Create PDF */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Day / Night Theme Toggle */}
          <button
            type="button"
            onClick={toggleDayNightMode}
            className={`p-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              isNightMode
                ? "bg-white/10 text-amber-300 hover:bg-white/15 border border-white/10"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-300"
            }`}
            title={`Switch to ${isNightMode ? "Day Mode (White)" : "Night Mode (Black)"}`}
          >
            {isNightMode ? <Sun className="h-3.5 w-3.5 text-amber-400" /> : <Moon className="h-3.5 w-3.5 text-slate-800" />}
            <span className="hidden lg:inline text-[11px] font-semibold">
              {isNightMode ? "Day Mode" : "Night Mode"}
            </span>
          </button>

          {/* Zoom controls */}
          <div
            className={`hidden md:flex items-center rounded-lg border px-1 text-xs ${
              isNightMode ? "bg-white/5 border-white/10" : "bg-slate-100 border-slate-300"
            }`}
          >
            <button
              type="button"
              onClick={() => setZoomLevel(Math.max(60, zoomLevel - 15))}
              className={`px-2 py-1 font-bold ${
                isNightMode ? "text-neutral-400 hover:text-white" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              -
            </button>
            <span
              className={`font-mono text-[11px] px-1 font-bold ${
                isNightMode ? "text-neutral-300" : "text-slate-800"
              }`}
            >
              {zoomLevel}%
            </span>
            <button
              type="button"
              onClick={() => setZoomLevel(Math.min(160, zoomLevel + 15))}
              className={`px-2 py-1 font-bold ${
                isNightMode ? "text-neutral-400 hover:text-white" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              +
            </button>
          </div>

          {/* Fullscreen toggle */}
          <button
            type="button"
            onClick={toggleFullscreen}
            className={`p-2 rounded-lg transition-all cursor-pointer ${
              isNightMode
                ? "text-neutral-400 hover:text-white hover:bg-white/10"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
            }`}
            title="Toggle Browser Fullscreen"
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>

          {/* Page & Design Settings Toggle */}
          <button
            type="button"
            onClick={() => {
              setShowRightInspector(!showRightInspector);
              setActiveRightTab("page");
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              showRightInspector && activeRightTab === "page"
                ? "bg-[#ff5500]/15 text-[#ff5500] border border-[#ff5500]/40 font-black"
                : isNightMode
                ? "bg-white/5 text-neutral-300 hover:bg-white/10 border border-white/10"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-300"
            }`}
          >
            <Sliders className="h-3.5 w-3.5 text-[#ff5500]" />
            <span className="hidden sm:inline">Page &amp; design</span>
          </button>

          {/* "Try it out" Mode Toggle */}
          <button
            type="button"
            onClick={() => setIsTryItOutMode(!isTryItOutMode)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              isTryItOutMode
                ? "bg-[#ff5500] text-white shadow-md shadow-orange-500/25"
                : isNightMode
                ? "bg-white/5 text-neutral-300 hover:bg-white/10 border border-white/10"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-300"
            }`}
            title="Test filling this form interactively before exporting"
          >
            <Eye className="h-3.5 w-3.5" />
            <span>{isTryItOutMode ? "Edit form" : "Try it out"}</span>
          </button>

          {/* Create PDF Primary Action (Brand Orange #ff5500) */}
          <button
            type="button"
            onClick={handleCreatePdf}
            disabled={processing}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#ff5500] hover:bg-[#e04b00] text-white px-4 sm:px-5 py-2 text-xs sm:text-sm font-black shadow-lg shadow-orange-500/25 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50"
          >
            <FileDown className="h-4 w-4" />
            <span>Create PDF</span>
          </button>
        </div>
      </header>

      {/* 2. MAIN WORKSPACE BODY (3-Column Layout: Left Palette | Center Canvas | Right Inspector) */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* A. LEFT SIDEBAR: ELEMENTS PALETTE (White in Day Mode, Deep Black in Night Mode) */}
        {!isTryItOutMode && (
          <aside
            className={`w-64 sm:w-72 border-r overflow-y-auto flex flex-col shrink-0 custom-scrollbar z-20 transition-colors duration-200 ${
              isNightMode ? "bg-[#121215] border-white/10" : "bg-white border-slate-200"
            }`}
          >
            <div
              className={`p-3 text-[11px] font-extrabold uppercase tracking-wider border-b flex items-center justify-between ${
                isNightMode
                  ? "text-neutral-400 border-white/10"
                  : "text-slate-600 border-slate-200 bg-slate-50/50"
              }`}
            >
              <span>Form Elements</span>
              <span className="text-[10px] text-[#ff5500] font-bold">Drag or Click</span>
            </div>

            <div className="p-3 space-y-5">
              {/* Category 1: TEXT AND LAYOUT */}
              <div className="space-y-1">
                <span
                  className={`text-[10px] uppercase font-black tracking-wider px-2 block ${
                    isNightMode ? "text-neutral-500" : "text-slate-400"
                  }`}
                >
                  Text and Layout
                </span>
                <div className="space-y-0.5">
                  {[
                    { kind: "h1" as FormElementKind, label: "H1 Heading", icon: Heading1 },
                    { kind: "h2" as FormElementKind, label: "H2 Subheading", icon: Heading2 },
                    { kind: "text" as FormElementKind, label: "Text", icon: Type },
                    { kind: "line" as FormElementKind, label: "Line", icon: Minus },
                    { kind: "space" as FormElementKind, label: "Space", icon: MoveVertical },
                    { kind: "image" as FormElementKind, label: "Picture / logo", icon: ImageIcon },
                    { kind: "page_break" as FormElementKind, label: "Page break", icon: Scissors },
                  ].map(({ kind, label, icon: Icon }) => (
                    <button
                      key={kind}
                      type="button"
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData(
                          "application/json",
                          JSON.stringify({ type: "palette", kind, label, width: "full" })
                        );
                        setDragSource({ type: "palette", kind, label, width: "full" });
                      }}
                      onDragEnd={() => {
                        setDragSource(null);
                        setDragOverIndex(null);
                      }}
                      onClick={() => handleAddElement(kind, label, "full")}
                      className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-semibold text-left transition-all cursor-grab active:cursor-grabbing group ${
                        isNightMode
                          ? "text-neutral-300 hover:text-white hover:bg-white/10"
                          : "text-slate-700 hover:text-slate-950 hover:bg-slate-100"
                      }`}
                      title={`Click or drag ${label} onto the page`}
                    >
                      <div className="flex items-center gap-2.5">
                        <Icon className="h-4 w-4 text-[#ff5500] shrink-0" />
                        <span>{label}</span>
                      </div>
                      <GripVertical
                        className={`h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity ${
                          isNightMode ? "text-neutral-600" : "text-slate-400"
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              {/* Category 2: FIELDS (Fillable Inputs) */}
              <div className="space-y-1">
                <span
                  className={`text-[10px] uppercase font-black tracking-wider px-2 block ${
                    isNightMode ? "text-neutral-500" : "text-slate-400"
                  }`}
                >
                  Fields
                </span>
                <div className="space-y-0.5">
                  {[
                    { kind: "text_field" as FormElementKind, label: "Text field", width: "half" as const, icon: TextCursorInput },
                    { kind: "text_box" as FormElementKind, label: "Text box", width: "full" as const, icon: AlignLeft },
                    { kind: "number" as FormElementKind, label: "Number", width: "half" as const, icon: Hash },
                    { kind: "amount" as FormElementKind, label: "Amount", width: "half" as const, icon: Coins },
                    { kind: "calculation" as FormElementKind, label: "Calculation", width: "half" as const, icon: Calculator },
                    { kind: "date" as FormElementKind, label: "Date", width: "half" as const, icon: Calendar },
                    { kind: "time" as FormElementKind, label: "Time", width: "half" as const, icon: Clock },
                    { kind: "email" as FormElementKind, label: "Email", width: "half" as const, icon: Mail },
                    { kind: "phone" as FormElementKind, label: "Phone", width: "half" as const, icon: Phone },
                    { kind: "iban" as FormElementKind, label: "IBAN", width: "full" as const, icon: Landmark },
                    { kind: "character_boxes" as FormElementKind, label: "Character boxes", width: "full" as const, icon: Grid3X3 },
                    { kind: "checkbox" as FormElementKind, label: "Checkbox", width: "full" as const, icon: CheckSquare },
                    { kind: "checkbox_group" as FormElementKind, label: "Checkbox group", width: "full" as const, icon: ListChecks },
                    { kind: "radio_group" as FormElementKind, label: "Single choice", width: "full" as const, icon: CircleDot },
                    { kind: "dropdown" as FormElementKind, label: "Dropdown list", width: "half" as const, icon: ChevronDownSquare },
                    { kind: "signature" as FormElementKind, label: "Signature", width: "full" as const, icon: PenTool },
                    { kind: "button" as FormElementKind, label: "Button", width: "half" as const, icon: MousePointerClick },
                  ].map(({ kind, label, width, icon: Icon }) => (
                    <button
                      key={kind}
                      type="button"
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData(
                          "application/json",
                          JSON.stringify({ type: "palette", kind, label, width })
                        );
                        setDragSource({ type: "palette", kind, label, width });
                      }}
                      onDragEnd={() => {
                        setDragSource(null);
                        setDragOverIndex(null);
                      }}
                      onClick={() => handleAddElement(kind, label, width)}
                      className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-semibold text-left transition-all cursor-grab active:cursor-grabbing group ${
                        isNightMode
                          ? "text-neutral-300 hover:text-white hover:bg-white/10"
                          : "text-slate-700 hover:text-slate-950 hover:bg-slate-100"
                      }`}
                      title={`Click or drag ${label} onto the page`}
                    >
                      <div className="flex items-center gap-2.5">
                        <Icon className="h-4 w-4 text-[#ff5500] shrink-0" />
                        <span>{label}</span>
                      </div>
                      <GripVertical
                        className={`h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity ${
                          isNightMode ? "text-neutral-600" : "text-slate-400"
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              {/* Category 3: READY-MADE GROUPS */}
              <div className="space-y-1">
                <span
                  className={`text-[10px] uppercase font-black tracking-wider px-2 block ${
                    isNightMode ? "text-neutral-500" : "text-slate-400"
                  }`}
                >
                  Ready-Made Groups
                </span>
                <div className="space-y-0.5">
                  <button
                    type="button"
                    onClick={() => handleAddReadyMadeGroup("name")}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-left transition-all cursor-pointer ${
                      isNightMode
                        ? "text-neutral-300 hover:text-white hover:bg-white/10"
                        : "text-slate-700 hover:text-slate-950 hover:bg-slate-100"
                    }`}
                  >
                    <Users className="h-4 w-4 text-[#ff5500] shrink-0" />
                    <span>First &amp; Last Name</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddReadyMadeGroup("email_phone")}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-left transition-all cursor-pointer ${
                      isNightMode
                        ? "text-neutral-300 hover:text-white hover:bg-white/10"
                        : "text-slate-700 hover:text-slate-950 hover:bg-slate-100"
                    }`}
                  >
                    <Mail className="h-4 w-4 text-[#ff5500] shrink-0" />
                    <span>Email and phone</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddReadyMadeGroup("address")}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-left transition-all cursor-pointer ${
                      isNightMode
                        ? "text-neutral-300 hover:text-white hover:bg-white/10"
                        : "text-slate-700 hover:text-slate-950 hover:bg-slate-100"
                    }`}
                  >
                    <MapPin className="h-4 w-4 text-[#ff5500] shrink-0" />
                    <span>Address</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddReadyMadeGroup("table_total")}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-left transition-all cursor-pointer ${
                      isNightMode
                        ? "text-neutral-300 hover:text-white hover:bg-white/10"
                        : "text-slate-700 hover:text-slate-950 hover:bg-slate-100"
                    }`}
                  >
                    <TableIcon className="h-4 w-4 text-[#ff5500] shrink-0" />
                    <span>Table with total</span>
                  </button>
                </div>
              </div>
            </div>
          </aside>
        )}

        {/* B. MIDDLE CANVAS: PAPER SHEET (Adaptive background) */}
        <main
          className={`flex-1 overflow-y-auto p-4 sm:p-8 flex flex-col items-center custom-scrollbar transition-colors duration-200 ${
            isNightMode ? "bg-[#18181c]" : "bg-slate-100/90"
          }`}
        >
          {/* Try It Out Banner */}
          {isTryItOutMode && (
            <div className="w-full max-w-3xl mb-4 bg-orange-500/10 border border-[#ff5500]/30 rounded-xl p-3 flex items-center justify-between text-xs text-[#ff5500]">
              <div className="flex items-center gap-2">
                <Eye className="h-4 w-4 text-[#ff5500]" />
                <span>
                  <strong>Interactive Test Mode Active:</strong> You can type in fields, pick options, and test this form live.
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsTryItOutMode(false)}
                className="px-3 py-1 bg-[#ff5500] text-white rounded-lg font-bold hover:bg-[#e04b00] transition-all cursor-pointer"
              >
                Back to Edit Mode
              </button>
            </div>
          )}

          {/* Paper Canvas Multi-Page Container (Scaled with Zoom) */}
          {(() => {
            // Helper to get element estimated height
            const getItemEstimatedHeight = (item: FormElementItem): number => {
              switch (item.kind) {
                case "page_break":
                  return 0;
                case "h1":
                  return 48;
                case "h2":
                  return 40;
                case "text":
                  return 32;
                case "line":
                  return 16;
                case "space":
                  return item.spaceHeight === "lg" ? 48 : item.spaceHeight === "sm" ? 14 : 26;
                case "image":
                  return 84;
                case "text_box":
                  return 104;
                case "signature":
                  return 80;
                case "button":
                  return 48;
                case "character_boxes":
                  return 68;
                case "checkbox":
                  return 32;
                case "checkbox_group":
                case "radio_group":
                  return 60 + Math.max(0, Math.ceil(((item.options?.length || 3) - 3) / 3)) * 26;
                default:
                  return 58;
              }
            };

            // 1. Group consecutive half items into rows (excluding page_break)
            interface CanvasRow {
              items: FormElementItem[];
              startIdx: number;
              height: number;
            }

            interface CanvasPage {
              pageIndex: number;
              rows: CanvasRow[];
              hasManualBreakAfter?: boolean | undefined;
              manualBreakId?: string | undefined;
            }

            const canvasRows: CanvasRow[] = [];
            let elIdx = 0;
            while (elIdx < elements.length) {
              const currentEl = elements[elIdx]!;
              if (currentEl.kind === "page_break") {
                canvasRows.push({
                  items: [currentEl],
                  startIdx: elIdx,
                  height: 0,
                });
                elIdx += 1;
              } else if (
                currentEl.width === "half" &&
                elIdx + 1 < elements.length &&
                elements[elIdx + 1]!.width === "half" &&
                elements[elIdx + 1]!.kind !== "page_break"
              ) {
                const nextEl = elements[elIdx + 1]!;
                const rowH = Math.max(getItemEstimatedHeight(currentEl), getItemEstimatedHeight(nextEl));
                canvasRows.push({
                  items: [currentEl, nextEl],
                  startIdx: elIdx,
                  height: rowH,
                });
                elIdx += 2;
              } else {
                canvasRows.push({
                  items: [currentEl],
                  startIdx: elIdx,
                  height: getItemEstimatedHeight(currentEl),
                });
                elIdx += 1;
              }
            }

            // 2. Partition canvasRows into distinct pages
            const MAX_PAGE_CONTENT_HEIGHT = 700;
            const canvasPages: CanvasPage[] = [];
            let activePageRows: CanvasRow[] = [];
            let activePageHeight = 0;
            let pageCounter = 0;

            for (let r = 0; r < canvasRows.length; r++) {
              const row = canvasRows[r]!;
              const isPageBreak = row.items[0]?.kind === "page_break";

              if (isPageBreak) {
                canvasPages.push({
                  pageIndex: pageCounter,
                  rows: activePageRows,
                  hasManualBreakAfter: true,
                  manualBreakId: row.items[0]?.id,
                });
                pageCounter += 1;
                activePageRows = [];
                activePageHeight = 0;
                continue;
              }

              if (activePageRows.length > 0 && activePageHeight + row.height > MAX_PAGE_CONTENT_HEIGHT) {
                canvasPages.push({
                  pageIndex: pageCounter,
                  rows: activePageRows,
                  hasManualBreakAfter: false,
                });
                pageCounter += 1;
                activePageRows = [row];
                activePageHeight = row.height;
              } else {
                activePageRows.push(row);
                activePageHeight += row.height;
              }
            }

            // Push final page
            canvasPages.push({
              pageIndex: pageCounter,
              rows: activePageRows,
              hasManualBreakAfter: false,
            });

            const totalPages = canvasPages.length;

            return (
              <div
                style={{
                  transform: `scale(${zoomLevel / 100})`,
                  transformOrigin: "top center",
                  transition: "transform 0.15s ease",
                }}
                className="w-full flex flex-col items-center pb-24"
              >
                {canvasPages.map((pageData, pIdx) => {
                  const isFirstPage = pIdx === 0;
                  const pageStartIdx = pageData.rows[0]?.startIdx ?? (isFirstPage ? 0 : elements.length);

                  return (
                    <React.Fragment key={`page_container_${pIdx}`}>
                      {/* Individual Paper Sheet */}
                      <div
                        id={`form_page_${pIdx + 1}`}
                        className="w-full max-w-[800px] bg-white text-neutral-900 rounded-sm shadow-2xl min-h-[1050px] p-8 sm:p-12 flex flex-col justify-between my-3 relative border border-slate-200/80"
                      >
                        {/* Top Header section of this page */}
                        <div>
                          {settings.headerText && (
                            <div className="border-b border-neutral-200 pb-2 mb-6 text-xs text-neutral-400 font-semibold tracking-wide flex items-center justify-between">
                              <span>{settings.headerText}</span>
                              {settings.logoUrl && (
                                <img src={settings.logoUrl} alt="Logo" className="h-6 object-contain" />
                              )}
                            </div>
                          )}

                          {/* Empty Form State on Page 1 */}
                          {elements.length === 0 ? (
                            <div
                              onDragOver={(e) => {
                                e.preventDefault();
                                setDragOverIndex(0);
                              }}
                              onDragLeave={() => setDragOverIndex(null)}
                              onDrop={(e) => handleDropAtIndex(0, e)}
                              className={`min-h-[300px] border-2 border-dashed rounded-xl flex flex-col items-center justify-center p-8 text-center transition-all ${
                                dragOverIndex === 0
                                  ? "border-[#ff5500] bg-orange-50/50 text-[#ff5500]"
                                  : "border-neutral-300 text-neutral-400 hover:border-[#ff5500]/50"
                              }`}
                            >
                              <Sparkles className="h-8 w-8 mb-2 opacity-50 text-[#ff5500]" />
                              <div className="font-bold text-sm text-neutral-800">Your form is empty</div>
                              <p className="text-xs text-neutral-500 mt-1 max-w-sm">
                                Drag elements from the left palette and drop them here, or click any element in the palette to add it.
                              </p>
                            </div>
                          ) : pageData.rows.length === 0 ? (
                            /* Empty Page State (e.g. Page created by manual break or add page) */
                            <div
                              onDragOver={(e) => {
                                e.preventDefault();
                                setDragOverIndex(elements.length);
                              }}
                              onDragLeave={() => setDragOverIndex(null)}
                              onDrop={(e) => handleDropAtIndex(elements.length, e)}
                              className={`min-h-[260px] border-2 border-dashed rounded-xl flex flex-col items-center justify-center p-8 text-center transition-all ${
                                dragOverIndex === elements.length
                                  ? "border-[#ff5500] bg-orange-50/50 text-[#ff5500]"
                                  : "border-neutral-300 text-neutral-400 hover:border-[#ff5500]/50"
                              }`}
                            >
                              <Sparkles className="h-7 w-7 mb-2 opacity-50 text-[#ff5500]" />
                              <div className="font-bold text-sm text-neutral-800">Page {pIdx + 1} is empty</div>
                              <p className="text-xs text-neutral-500 mt-1 max-w-sm">
                                Drag elements from the left palette or move fields from Page {pIdx} to place them here.
                              </p>
                            </div>
                          ) : (
                            <div className="space-y-2">
                              {/* Drop zone at the very top of this page */}
                              {!isTryItOutMode && (
                                <div
                                  onDragOver={(e) => {
                                    e.preventDefault();
                                    setDragOverIndex(pageStartIdx);
                                  }}
                                  onDragLeave={() => {
                                    if (dragOverIndex === pageStartIdx) setDragOverIndex(null);
                                  }}
                                  onDrop={(e) => handleDropAtIndex(pageStartIdx, e)}
                                  className={`transition-all duration-150 ${
                                    dragOverIndex === pageStartIdx
                                      ? "h-8 bg-orange-500/15 border-2 border-dashed border-[#ff5500] rounded-lg flex items-center justify-center text-xs font-bold text-[#ff5500] gap-1"
                                      : "h-2 -my-1 opacity-0 hover:opacity-100 bg-orange-100/50 border-t border-dashed border-orange-300"
                                  }`}
                                >
                                  {dragOverIndex === pageStartIdx && (
                                    <span className="flex items-center gap-1">
                                      <Plus className="h-3 w-3" /> Drop to insert at top of Page {pIdx + 1}
                                    </span>
                                  )}
                                </div>
                              )}

                              {/* Render rows belonging to this page */}
                              {pageData.rows.map((row, rowIdx) => {
                                const isDual = row.items.length === 2;
                                const nextInsertIdx = row.startIdx + row.items.length;

                                return (
                                  <React.Fragment key={`page_${pIdx}_row_${rowIdx}`}>
                                    <div
                                      className={
                                        isDual ? "grid grid-cols-1 sm:grid-cols-2 gap-4 items-start" : "w-full"
                                      }
                                    >
                                      {row.items.map((item) => {
                                        const isSelected = selectedId === item.id;
                                        const itemIndex = elements.findIndex((e) => e.id === item.id);

                                        return (
                                          <div
                                            key={item.id}
                                            draggable={!isTryItOutMode}
                                            onDragStart={(e) => {
                                              if (isTryItOutMode) return;
                                              e.dataTransfer.setData(
                                                "application/json",
                                                JSON.stringify({
                                                  type: "canvas",
                                                  id: item.id,
                                                  index: itemIndex,
                                                })
                                              );
                                              setDragSource({
                                                type: "canvas",
                                                id: item.id,
                                                index: itemIndex,
                                              });
                                            }}
                                            onDragEnd={() => {
                                              setDragSource(null);
                                              setDragOverIndex(null);
                                            }}
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              if (!isTryItOutMode) {
                                                setSelectedId(item.id);
                                                setActiveRightTab("element");
                                                setShowRightInspector(true);
                                              }
                                            }}
                                            className={`relative group rounded-lg p-2.5 transition-all ${
                                              !isTryItOutMode
                                                ? isSelected
                                                  ? "ring-2 ring-[#ff5500] bg-orange-50/40 shadow-sm"
                                                  : "hover:ring-1 hover:ring-[#ff5500]/50 hover:bg-neutral-50/60 cursor-pointer"
                                                : ""
                                            }`}
                                          >
                                            {/* Hover Toolbar (Edit Mode only) */}
                                            {!isTryItOutMode && (
                                              <div className="absolute -top-3.5 right-2 opacity-0 group-hover:opacity-100 transition-opacity bg-neutral-900 text-white px-2 py-0.5 rounded-md shadow-lg flex items-center gap-1.5 text-[11px] z-10">
                                                <span
                                                  className="cursor-grab active:cursor-grabbing p-1 text-neutral-400 hover:text-white"
                                                  title="Drag to reorder"
                                                >
                                                  <GripVertical className="h-3 w-3" />
                                                </span>
                                                <button
                                                  type="button"
                                                  onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleMove(itemIndex, "up");
                                                  }}
                                                  disabled={itemIndex === 0}
                                                  className="p-1 hover:text-[#ff5500] disabled:opacity-30 cursor-pointer"
                                                  title="Move Up"
                                                >
                                                  <ArrowUp className="h-3 w-3" />
                                                </button>
                                                <button
                                                  type="button"
                                                  onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleMove(itemIndex, "down");
                                                  }}
                                                  disabled={itemIndex === elements.length - 1}
                                                  className="p-1 hover:text-[#ff5500] disabled:opacity-30 cursor-pointer"
                                                  title="Move Down"
                                                >
                                                  <ArrowDown className="h-3 w-3" />
                                                </button>
                                                <button
                                                  type="button"
                                                  onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleToggleWidth(item.id);
                                                  }}
                                                  className="p-1 hover:text-[#ff5500] cursor-pointer font-mono font-bold"
                                                  title={
                                                    item.width === "half"
                                                      ? "Make Full Width (100%)"
                                                      : "Make Half Width (50%)"
                                                  }
                                                >
                                                  {item.width === "half" ? (
                                                    <Square className="h-3 w-3" />
                                                  ) : (
                                                    <Columns2 className="h-3 w-3" />
                                                  )}
                                                </button>
                                                <button
                                                  type="button"
                                                  onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleDuplicate(item.id);
                                                  }}
                                                  className="p-1 hover:text-emerald-400 cursor-pointer"
                                                  title="Duplicate Field"
                                                >
                                                  <Copy className="h-3 w-3" />
                                                </button>
                                                <button
                                                  type="button"
                                                  onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleDelete(item.id);
                                                  }}
                                                  className="p-1 hover:text-rose-400 cursor-pointer"
                                                  title="Delete Field"
                                                >
                                                  <Trash2 className="h-3 w-3" />
                                                </button>
                                              </div>
                                            )}

                                            {/* Element Rendering based on Kind */}
                                            {item.kind === "h1" ? (
                                              <h1
                                                style={{
                                                  color: settings.accentColor,
                                                  textAlign: item.textAlign || "left",
                                                }}
                                                className="text-2xl sm:text-3xl font-black tracking-tight"
                                              >
                                                {item.label}
                                              </h1>
                                            ) : item.kind === "h2" ? (
                                              <h2
                                                style={{
                                                  color: settings.accentColor,
                                                  textAlign: item.textAlign || "left",
                                                }}
                                                className="text-lg sm:text-xl font-bold tracking-tight mt-1"
                                              >
                                                {item.label}
                                              </h2>
                                            ) : item.kind === "text" ? (
                                              <p
                                                style={{ textAlign: item.textAlign || "left" }}
                                                className="text-xs sm:text-sm text-neutral-600 leading-relaxed"
                                              >
                                                {item.label}
                                              </p>
                                            ) : item.kind === "line" ? (
                                              <div
                                                className={`my-1 w-full ${
                                                  item.lineStyle === "dashed"
                                                    ? "border-b border-dashed border-neutral-300"
                                                    : item.lineStyle === "dotted"
                                                    ? "border-b border-dotted border-neutral-400"
                                                    : "border-b border-neutral-300"
                                                }`}
                                              />
                                            ) : item.kind === "space" ? (
                                              <div
                                                className={`w-full ${
                                                  item.spaceHeight === "lg"
                                                    ? "h-12"
                                                    : item.spaceHeight === "sm"
                                                    ? "h-3"
                                                    : "h-6"
                                                }`}
                                              />
                                            ) : item.kind === "page_break" ? (
                                              <div className="py-2 flex items-center gap-2 text-rose-500 font-mono text-[11px] font-bold">
                                                <Scissors className="h-3.5 w-3.5" />
                                                <span className="border-b border-dashed border-rose-300 flex-1">
                                                  PAGE BREAK (Starts Next Page Below)
                                                </span>
                                              </div>
                                            ) : item.kind === "image" ? (
                                              <div className="h-16 rounded-md border-2 border-dashed border-neutral-300 bg-neutral-50 flex items-center justify-center gap-2 text-neutral-400 text-xs">
                                                <ImageIcon className="h-4 w-4" />
                                                <span>{item.label || "Picture / Logo Container"}</span>
                                              </div>
                                            ) : item.kind === "button" ? (
                                              <div className="pt-1">
                                                <button
                                                  type="button"
                                                  style={{ backgroundColor: settings.accentColor }}
                                                  className="px-4 py-2 text-white font-bold text-xs rounded-md shadow-sm pointer-events-none"
                                                >
                                                  {item.buttonText || item.label || "Submit"}
                                                </button>
                                              </div>
                                            ) : item.kind === "calculation" ? (
                                              <div className="space-y-1">
                                                <label className="block text-xs font-bold text-neutral-700">
                                                  {item.label}
                                                </label>
                                                {item.helpText && (
                                                  <p className="text-[10px] text-neutral-400 -mt-0.5 mb-1">{item.helpText}</p>
                                                )}
                                                <div className="w-full h-9 rounded-md border border-orange-200 bg-orange-50/50 px-3 flex items-center gap-1.5 text-xs font-mono font-bold text-orange-950 pointer-events-none">
                                                  <span className="text-[#ff5500] font-black">{item.currencySymbol || "$"}</span>
                                                  <span>{item.placeholder || "0.00"}</span>
                                                </div>
                                              </div>
                                            ) : item.kind === "iban" ? (
                                              <div className="space-y-1">
                                                <label className="block text-xs font-bold text-neutral-700">
                                                  {item.label}
                                                  {item.required && <span className="text-red-500 ml-0.5">*</span>}
                                                </label>
                                                {item.helpText && (
                                                  <p className="text-[10px] text-neutral-400 -mt-0.5 mb-1">{item.helpText}</p>
                                                )}
                                                <input
                                                  type="text"
                                                  placeholder={item.placeholder || "DE89 3704 0044 0532 0130 00"}
                                                  value={isTryItOutMode ? tryItOutValues[item.name] || "" : ""}
                                                  onChange={(e) => {
                                                    if (isTryItOutMode) {
                                                      setTryItOutValues({ ...tryItOutValues, [item.name]: e.target.value });
                                                    }
                                                  }}
                                                  readOnly={!isTryItOutMode}
                                                  className={`w-full h-9 rounded-md border border-neutral-300 bg-white px-3 font-mono text-xs text-neutral-800 placeholder:text-neutral-400 focus:border-[#ff5500] focus:outline-none ${
                                                    !isTryItOutMode ? "pointer-events-none" : ""
                                                  }`}
                                                />
                                              </div>
                                            ) : item.kind === "character_boxes" ? (
                                              <div className="space-y-1.5">
                                                <label className="block text-xs font-bold text-neutral-700">
                                                  {item.label}
                                                  {item.required && <span className="text-red-500 ml-0.5">*</span>}
                                                </label>
                                                {item.helpText && (
                                                  <p className="text-[10px] text-neutral-400 -mt-0.5 mb-1">{item.helpText}</p>
                                                )}
                                                <div className="flex flex-wrap gap-1.5 pointer-events-none">
                                                  {[...Array(item.characterCount || 8)].map((_, bIdx) => (
                                                    <div
                                                      key={bIdx}
                                                      className="h-8 w-8 rounded border border-neutral-300 bg-white flex items-center justify-center font-mono text-xs font-bold text-neutral-700 shadow-2xs"
                                                    >
                                                      {isTryItOutMode && tryItOutValues[item.name]?.[bIdx]
                                                        ? tryItOutValues[item.name][bIdx]
                                                        : ""}
                                                    </div>
                                                  ))}
                                                </div>
                                              </div>
                                            ) : item.kind === "checkbox" ? (
                                              <div className="space-y-0.5">
                                                <label className="flex items-center gap-2.5 text-xs sm:text-sm font-medium text-neutral-800 cursor-pointer">
                                                  <input
                                                    type="checkbox"
                                                    checked={isTryItOutMode ? !!tryItOutValues[item.name] : false}
                                                    onChange={(e) => {
                                                      if (isTryItOutMode) {
                                                        setTryItOutValues({
                                                          ...tryItOutValues,
                                                          [item.name]: e.target.checked,
                                                        });
                                                      }
                                                    }}
                                                    disabled={!isTryItOutMode}
                                                    className="h-4 w-4 rounded border-neutral-300 text-[#ff5500] focus:ring-[#ff5500] cursor-pointer"
                                                  />
                                                  <span>
                                                    {item.label}
                                                    {item.required && <span className="text-red-500 ml-0.5">*</span>}
                                                  </span>
                                                </label>
                                                {item.helpText && (
                                                  <p className="text-[10px] text-neutral-400 ml-6.5">{item.helpText}</p>
                                                )}
                                              </div>
                                            ) : item.kind === "checkbox_group" ? (
                                              <div className="space-y-1.5">
                                                <span className="block text-xs font-bold text-neutral-700">
                                                  {item.label}
                                                  {item.required && <span className="text-red-500 ml-0.5">*</span>}
                                                </span>
                                                {item.helpText && (
                                                  <p className="text-[10px] text-neutral-400 -mt-0.5 mb-1">{item.helpText}</p>
                                                )}
                                                <div className="flex flex-wrap gap-4 pt-1">
                                                  {(item.options || ["Option 1", "Option 2"]).map((opt) => (
                                                    <label
                                                      key={opt}
                                                      className="inline-flex items-center gap-2 text-xs font-medium text-neutral-800 cursor-pointer"
                                                    >
                                                      <input
                                                        type="checkbox"
                                                        checked={
                                                          isTryItOutMode && Array.isArray(tryItOutValues[item.name])
                                                            ? tryItOutValues[item.name].includes(opt)
                                                            : false
                                                        }
                                                        onChange={(e) => {
                                                          if (isTryItOutMode) {
                                                            const curr = Array.isArray(tryItOutValues[item.name])
                                                              ? [...tryItOutValues[item.name]]
                                                              : [];
                                                            if (e.target.checked) curr.push(opt);
                                                            else {
                                                              const idx = curr.indexOf(opt);
                                                              if (idx >= 0) curr.splice(idx, 1);
                                                            }
                                                            setTryItOutValues({ ...tryItOutValues, [item.name]: curr });
                                                          }
                                                        }}
                                                        disabled={!isTryItOutMode}
                                                        className="h-4 w-4 rounded border-neutral-300 text-[#ff5500] focus:ring-[#ff5500] cursor-pointer"
                                                      />
                                                      <span>{opt}</span>
                                                    </label>
                                                  ))}
                                                </div>
                                              </div>
                                            ) : item.kind === "radio_group" ? (
                                              <div className="space-y-1.5">
                                                <span className="block text-xs font-bold text-neutral-700">
                                                  {item.label}
                                                  {item.required && <span className="text-red-500 ml-0.5">*</span>}
                                                </span>
                                                {item.helpText && (
                                                  <p className="text-[10px] text-neutral-400 -mt-0.5 mb-1">{item.helpText}</p>
                                                )}
                                                <div className="flex flex-wrap gap-5 pt-1">
                                                  {(item.options || ["Meat", "Vegetarian", "Vegan"]).map((opt) => (
                                                    <label
                                                      key={opt}
                                                      className="inline-flex items-center gap-2 text-xs font-medium text-neutral-800 cursor-pointer"
                                                    >
                                                      <input
                                                        type="radio"
                                                        name={item.name}
                                                        value={opt}
                                                        checked={isTryItOutMode ? tryItOutValues[item.name] === opt : false}
                                                        onChange={() => {
                                                          if (isTryItOutMode) {
                                                            setTryItOutValues({ ...tryItOutValues, [item.name]: opt });
                                                          }
                                                        }}
                                                        disabled={!isTryItOutMode}
                                                        className="h-4 w-4 border-neutral-300 text-[#ff5500] focus:ring-[#ff5500] cursor-pointer"
                                                      />
                                                      <span>{opt}</span>
                                                    </label>
                                                  ))}
                                                </div>
                                              </div>
                                            ) : item.kind === "dropdown" ? (
                                              <div className="space-y-1">
                                                <label className="block text-xs font-bold text-neutral-700">
                                                  {item.label}
                                                  {item.required && <span className="text-red-500 ml-0.5">*</span>}
                                                </label>
                                                {item.helpText && (
                                                  <p className="text-[10px] text-neutral-400 -mt-0.5 mb-1">{item.helpText}</p>
                                                )}
                                                <ThemedSelect
                                                  value={isTryItOutMode ? tryItOutValues[item.name] || "" : ""}
                                                  onChange={(e) => {
                                                    if (isTryItOutMode) {
                                                      setTryItOutValues({ ...tryItOutValues, [item.name]: e.target.value });
                                                    }
                                                  }}
                                                  disabled={!isTryItOutMode}
                                                  className={`w-full h-9 rounded-md border border-neutral-300 bg-white px-3 text-xs text-neutral-800 focus:border-[#ff5500] focus:outline-none ${
                                                    !isTryItOutMode ? "pointer-events-none" : ""
                                                  }`}
                                                >
                                                  <option value="" disabled>
                                                    Select an option...
                                                  </option>
                                                  {(item.options || []).map((opt) => (
                                                    <option key={opt} value={opt}>
                                                      {opt}
                                                    </option>
                                                  ))}
                                                </ThemedSelect>
                                              </div>
                                            ) : item.kind === "text_box" ? (
                                              <div className="space-y-1">
                                                <label className="block text-xs font-bold text-neutral-700">
                                                  {item.label}
                                                  {item.required && <span className="text-red-500 ml-0.5">*</span>}
                                                </label>
                                                {item.helpText && (
                                                  <p className="text-[10px] text-neutral-400 -mt-0.5 mb-1">{item.helpText}</p>
                                                )}
                                                <textarea
                                                  rows={3}
                                                  placeholder={item.placeholder || "Enter text here..."}
                                                  value={isTryItOutMode ? tryItOutValues[item.name] || "" : ""}
                                                  onChange={(e) => {
                                                    if (isTryItOutMode) {
                                                      setTryItOutValues({ ...tryItOutValues, [item.name]: e.target.value });
                                                    }
                                                  }}
                                                  readOnly={!isTryItOutMode}
                                                  className={`w-full rounded-md border border-neutral-300 bg-white p-2.5 text-xs text-neutral-800 placeholder:text-neutral-400 focus:border-[#ff5500] focus:outline-none resize-none ${
                                                    !isTryItOutMode ? "pointer-events-none" : ""
                                                  }`}
                                                />
                                              </div>
                                            ) : item.kind === "signature" ? (
                                              <div className="space-y-1">
                                                <label className="block text-xs font-bold text-neutral-700">
                                                  {item.label}
                                                  {item.required && <span className="text-red-500 ml-0.5">*</span>}
                                                </label>
                                                {item.helpText && (
                                                  <p className="text-[10px] text-neutral-400 -mt-0.5 mb-1">{item.helpText}</p>
                                                )}
                                                <div className="h-14 rounded-md border-2 border-dashed border-neutral-300 bg-neutral-50 flex items-center justify-between px-4 text-neutral-400 text-xs pointer-events-none">
                                                  <span>Signature / Stamp</span>
                                                  <PenTool className="h-4 w-4 text-[#ff5500]" />
                                                </div>
                                              </div>
                                            ) : item.kind === "amount" ? (
                                              <div className="space-y-1">
                                                <label className="block text-xs font-bold text-neutral-700">
                                                  {item.label}
                                                  {item.required && <span className="text-red-500 ml-0.5">*</span>}
                                                </label>
                                                {item.helpText && (
                                                  <p className="text-[10px] text-neutral-400 -mt-0.5 mb-1">{item.helpText}</p>
                                                )}
                                                <div className="relative">
                                                  <span className="absolute left-2.5 top-2 text-xs font-bold text-neutral-500 pointer-events-none">
                                                    {item.currencySymbol || "$"}
                                                  </span>
                                                  <input
                                                    type="number"
                                                    placeholder={item.placeholder || "0.00"}
                                                    value={isTryItOutMode ? tryItOutValues[item.name] || "" : ""}
                                                    onChange={(e) => {
                                                      if (isTryItOutMode) {
                                                        setTryItOutValues({ ...tryItOutValues, [item.name]: e.target.value });
                                                      }
                                                    }}
                                                    readOnly={!isTryItOutMode}
                                                    className={`w-full h-9 rounded-md border border-neutral-300 bg-white pl-7 pr-3 text-xs text-neutral-800 placeholder:text-neutral-400 focus:border-[#ff5500] focus:outline-none ${
                                                      !isTryItOutMode ? "pointer-events-none" : ""
                                                    }`}
                                                  />
                                                </div>
                                              </div>
                                            ) : (
                                              /* Standard single-line inputs */
                                              <div className="space-y-1">
                                                <label className="block text-xs font-bold text-neutral-700">
                                                  {item.label}
                                                  {item.required && <span className="text-red-500 ml-0.5">*</span>}
                                                </label>
                                                {item.helpText && (
                                                  <p className="text-[10px] text-neutral-400 -mt-0.5 mb-1">{item.helpText}</p>
                                                )}
                                                <input
                                                  type={
                                                    item.kind === "email"
                                                      ? "email"
                                                      : item.kind === "phone"
                                                      ? "tel"
                                                      : item.kind === "number"
                                                      ? "number"
                                                      : item.kind === "date"
                                                      ? "date"
                                                      : item.kind === "time"
                                                      ? "time"
                                                      : "text"
                                                  }
                                                  placeholder={item.placeholder || `Enter ${item.label.toLowerCase()}...`}
                                                  value={isTryItOutMode ? tryItOutValues[item.name] || "" : ""}
                                                  onChange={(e) => {
                                                    if (isTryItOutMode) {
                                                      setTryItOutValues({ ...tryItOutValues, [item.name]: e.target.value });
                                                    }
                                                  }}
                                                  readOnly={!isTryItOutMode}
                                                  className={`w-full h-9 rounded-md border border-neutral-300 bg-white px-3 text-xs text-neutral-800 placeholder:text-neutral-400 focus:border-[#ff5500] focus:outline-none ${
                                                    !isTryItOutMode ? "pointer-events-none" : ""
                                                  }`}
                                                />
                                              </div>
                                            )}
                                          </div>
                                        );
                                      })}
                                    </div>

                                    {/* Drop zone after this row */}
                                    {!isTryItOutMode && (
                                      <div
                                        onDragOver={(e) => {
                                          e.preventDefault();
                                          setDragOverIndex(nextInsertIdx);
                                        }}
                                        onDragLeave={() => {
                                          if (dragOverIndex === nextInsertIdx) setDragOverIndex(null);
                                        }}
                                        onDrop={(e) => handleDropAtIndex(nextInsertIdx, e)}
                                        className={`transition-all duration-150 ${
                                          dragOverIndex === nextInsertIdx
                                            ? "h-8 bg-orange-500/15 border-2 border-dashed border-[#ff5500] rounded-lg flex items-center justify-center text-xs font-bold text-[#ff5500] gap-1"
                                            : "h-2 -my-1 opacity-0 hover:opacity-100 bg-orange-100/50 border-t border-dashed border-orange-300"
                                        }`}
                                      >
                                        {dragOverIndex === nextInsertIdx && (
                                          <span className="flex items-center gap-1">
                                            <Plus className="h-3 w-3" /> Drop to insert here
                                          </span>
                                        )}
                                      </div>
                                    )}
                                  </React.Fragment>
                                );
                              })}
                            </div>
                          )}
                        </div>

                        {/* Footer section of this page */}
                        <div className="border-t border-neutral-200 pt-3 mt-8 flex items-center justify-between text-[11px] text-neutral-400">
                          <span>{settings.footerText || settings.title}</span>
                          {settings.showPageNumbers && (
                            <span className="font-semibold text-neutral-600 bg-neutral-100 px-2 py-0.5 rounded">
                              Page {pIdx + 1} of {totalPages}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Divider between consecutive pages */}
                      {pIdx < totalPages - 1 && (
                        <div className="w-full max-w-[800px] my-4 flex items-center justify-between gap-3 text-xs">
                          <div className="h-px bg-slate-300 dark:bg-white/10 flex-1 border-dashed" />
                          <div className="flex items-center gap-2 bg-white dark:bg-[#121215] px-3.5 py-1.5 rounded-full border border-slate-200 dark:border-white/10 text-slate-600 dark:text-neutral-300 font-bold text-[11px] shadow-sm">
                            <span>Page {pIdx + 1}</span>
                            <span className="text-[#ff5500]">/</span>
                            <span>Page {pIdx + 2}</span>
                            {pageData.hasManualBreakAfter && pageData.manualBreakId && (
                              <button
                                type="button"
                                onClick={() => handleDelete(pageData.manualBreakId!)}
                                className="ml-2 px-2 py-0.5 rounded text-[10px] bg-rose-500/10 text-rose-500 hover:bg-rose-500/20 font-semibold cursor-pointer transition-colors"
                                title="Remove Page Break and Merge Pages"
                              >
                                Remove Break
                              </button>
                            )}
                          </div>
                          <div className="h-px bg-slate-300 dark:bg-white/10 flex-1 border-dashed" />
                        </div>
                      )}
                    </React.Fragment>
                  );
                })}

                {/* Bottom Action: Add New Page */}
                {!isTryItOutMode && (
                  <div className="w-full max-w-[800px] mt-6 flex flex-col items-center">
                    <button
                      type="button"
                      onClick={() => {
                        const pageBreak = buildNewElement("page_break", "Page Break");
                        const updated = [...elements, pageBreak];
                        pushHistory(updated);
                        setSelectedId(pageBreak.id);
                        toast.success("Created new Page!");
                      }}
                      className={`w-full py-3.5 border-2 border-dashed rounded-xl flex items-center justify-center gap-2 font-bold text-xs transition-all cursor-pointer ${
                        isNightMode
                          ? "border-white/20 bg-white/5 text-neutral-300 hover:text-white hover:border-[#ff5500] hover:bg-white/10"
                          : "border-slate-300 bg-white/70 text-slate-700 hover:text-slate-950 hover:border-[#ff5500] hover:bg-orange-50/40"
                      }`}
                    >
                      <Plus className="h-4 w-4 text-[#ff5500]" />
                      <span>+ Add New Page (Insert Page Break)</span>
                    </button>
                  </div>
                )}
              </div>
            );
          })()}
        </main>

        {/* C. RIGHT SIDEBAR: PAGE DESIGN & ELEMENT INSPECTOR (White in Day Mode, Deep Black in Night Mode) */}
        {showRightInspector && !isTryItOutMode && (
          <aside
            className={`w-72 sm:w-80 border-l overflow-y-auto flex flex-col shrink-0 custom-scrollbar z-20 transition-colors duration-200 ${
              isNightMode ? "bg-[#121215] border-white/10" : "bg-white border-slate-200"
            }`}
          >
            {/* Tab switch buttons */}
            <div
              className={`grid grid-cols-2 border-b text-xs font-bold ${
                isNightMode
                  ? "bg-white/5 border-white/10 text-neutral-400"
                  : "bg-slate-50 border-slate-200 text-slate-500"
              }`}
            >
              <button
                type="button"
                onClick={() => setActiveRightTab("element")}
                className={`py-3 text-center border-b-2 transition-all cursor-pointer ${
                  activeRightTab === "element"
                    ? "border-[#ff5500] text-[#ff5500] font-black bg-orange-500/5"
                    : isNightMode
                    ? "border-transparent hover:text-white"
                    : "border-transparent hover:text-slate-900"
                }`}
              >
                Field Settings
              </button>
              <button
                type="button"
                onClick={() => setActiveRightTab("page")}
                className={`py-3 text-center border-b-2 transition-all cursor-pointer ${
                  activeRightTab === "page"
                    ? "border-[#ff5500] text-[#ff5500] font-black bg-orange-500/5"
                    : isNightMode
                    ? "border-transparent hover:text-white"
                    : "border-transparent hover:text-slate-900"
                }`}
              >
                Page &amp; Design
              </button>
            </div>

            {/* TAB CONTENT 1: ELEMENT INSPECTOR */}
            {activeRightTab === "element" && selectedElement && (
              <div className="p-4 space-y-5 text-xs">
                {/* 1. Element Header Card with Quick Actions */}
                <div
                  className={`p-3 rounded-xl border flex items-center justify-between transition-colors ${
                    isNightMode ? "bg-white/5 border-white/10" : "bg-slate-50 border-slate-200"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <div className="h-7 w-7 rounded-lg bg-[#ff5500]/15 text-[#ff5500] flex items-center justify-center font-bold">
                      <Sliders className="h-4 w-4" />
                    </div>
                    <div>
                      <span
                        className={`font-black uppercase text-[11px] tracking-wider block ${
                          isNightMode ? "text-white" : "text-slate-900"
                        }`}
                      >
                        {selectedElement.kind.replace("_", " ")}
                      </span>
                      <span className="text-[10px] text-neutral-400 font-mono">
                        ID: {selectedElement.id.slice(-6)}
                      </span>
                    </div>
                  </div>

                  {/* Top Quick Actions Toolbar */}
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        handleMove(
                          elements.findIndex((e) => e.id === selectedElement.id),
                          "up"
                        )
                      }
                      disabled={elements.findIndex((e) => e.id === selectedElement.id) === 0}
                      className="p-1.5 rounded hover:bg-neutral-200 dark:hover:bg-white/10 text-neutral-500 hover:text-[#ff5500] disabled:opacity-30 cursor-pointer transition-colors"
                      title="Move Up"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleMove(
                          elements.findIndex((e) => e.id === selectedElement.id),
                          "down"
                        )
                      }
                      disabled={
                        elements.findIndex((e) => e.id === selectedElement.id) === elements.length - 1
                      }
                      className="p-1.5 rounded hover:bg-neutral-200 dark:hover:bg-white/10 text-neutral-500 hover:text-[#ff5500] disabled:opacity-30 cursor-pointer transition-colors"
                      title="Move Down"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDuplicate(selectedElement.id)}
                      className="p-1.5 rounded hover:bg-neutral-200 dark:hover:bg-white/10 text-neutral-500 hover:text-emerald-500 cursor-pointer transition-colors"
                      title="Duplicate Field"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(selectedElement.id)}
                      className="p-1.5 rounded hover:bg-rose-500/20 text-rose-500 cursor-pointer transition-colors"
                      title="Delete Field"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* 2. Field Label / Title */}
                <div className="space-y-1.5">
                  <label
                    className={`font-bold block ${isNightMode ? "text-neutral-300" : "text-slate-700"}`}
                  >
                    Label / Heading Text
                  </label>
                  <input
                    type="text"
                    value={selectedElement.label}
                    onChange={(e) => handleUpdateSelected({ label: e.target.value })}
                    onBlur={commitHistory}
                    className={`w-full border rounded-lg px-3 py-2 outline-none focus:border-[#ff5500] transition-colors ${
                      isNightMode
                        ? "bg-[#1c1c22] border-white/15 text-white"
                        : "bg-slate-50 border-slate-300 text-slate-900"
                    }`}
                  />
                </div>

                {/* 3. Field Key Name (AcroForm ID) */}
                {!["h1", "h2", "text", "line", "space", "page_break"].includes(selectedElement.kind) && (
                  <div className="space-y-1.5">
                    <label
                      className={`font-bold flex items-center justify-between ${
                        isNightMode ? "text-neutral-300" : "text-slate-700"
                      }`}
                    >
                      <span>Field Key Name</span>
                      <span className="text-[10px] text-neutral-400 font-normal">AcroForm ID</span>
                    </label>
                    <input
                      type="text"
                      value={selectedElement.name}
                      onChange={(e) =>
                        handleUpdateSelected({
                          name: e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, "_"),
                        })
                      }
                      onBlur={commitHistory}
                      className={`w-full border rounded-lg px-3 py-2 font-mono text-[11px] outline-none focus:border-[#ff5500] transition-colors ${
                        isNightMode
                          ? "bg-[#1c1c22] border-white/15 text-white"
                          : "bg-slate-50 border-slate-300 text-slate-900"
                      }`}
                    />
                  </div>
                )}

                {/* 4. Help Text / Description Sub-label */}
                {!["line", "space", "page_break"].includes(selectedElement.kind) && (
                  <div className="space-y-1.5">
                    <label
                      className={`font-bold block ${isNightMode ? "text-neutral-300" : "text-slate-700"}`}
                    >
                      Help Text / Hint Description
                    </label>
                    <input
                      type="text"
                      value={selectedElement.helpText || ""}
                      onChange={(e) => handleUpdateSelected({ helpText: e.target.value })}
                      onBlur={commitHistory}
                      placeholder="e.g. Sub-label, instructions or format hint..."
                      className={`w-full border rounded-lg px-3 py-2 outline-none focus:border-[#ff5500] transition-colors ${
                        isNightMode
                          ? "bg-[#1c1c22] border-white/15 text-white placeholder:text-neutral-500"
                          : "bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-400"
                      }`}
                    />
                  </div>
                )}

                {/* 5. CHARACTER BOXES SETTINGS (Direct User Request) */}
                {selectedElement.kind === "character_boxes" && (
                  <div
                    className={`space-y-3 p-3.5 rounded-xl border transition-colors ${
                      isNightMode
                        ? "bg-white/5 border-white/10"
                        : "bg-orange-50/40 border-orange-200/80"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <label
                        className={`font-extrabold text-xs block ${
                          isNightMode ? "text-white" : "text-slate-900"
                        }`}
                      >
                        Number of Boxes
                      </label>
                      <span className="text-[#ff5500] font-mono text-sm font-black bg-orange-500/10 px-2 py-0.5 rounded-md">
                        {selectedElement.characterCount || 8} boxes
                      </span>
                    </div>

                    {/* Quick Presets */}
                    <div className="grid grid-cols-3 gap-1.5">
                      {[
                        { count: 4, name: "4 (PIN)" },
                        { count: 6, name: "6 (OTP)" },
                        { count: 8, name: "8 (Code)" },
                        { count: 10, name: "10 (PAN/ID)" },
                        { count: 12, name: "12 (UID)" },
                        { count: 16, name: "16 (Serial)" },
                      ].map((preset) => (
                        <button
                          key={preset.count}
                          type="button"
                          onClick={() => handleUpdateSelected({ characterCount: preset.count }, true)}
                          className={`py-1.5 px-2 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                            (selectedElement.characterCount || 8) === preset.count
                              ? "bg-[#ff5500] text-white border-[#ff5500] shadow-xs"
                              : isNightMode
                              ? "bg-white/5 border-white/10 text-neutral-300 hover:text-white"
                              : "bg-white border-slate-200 text-slate-700 hover:border-[#ff5500]"
                          }`}
                        >
                          {preset.name}
                        </button>
                      ))}
                    </div>

                    {/* Stepper + Slider */}
                    <div className="flex items-center gap-3 pt-1">
                      <input
                        type="range"
                        min={2}
                        max={24}
                        value={selectedElement.characterCount || 8}
                        onChange={(e) =>
                          handleUpdateSelected(
                            { characterCount: parseInt(e.target.value, 10) },
                            true
                          )
                        }
                        className="flex-1 accent-[#ff5500] cursor-pointer"
                      />
                      <input
                        type="number"
                        min={1}
                        max={30}
                        value={selectedElement.characterCount || 8}
                        onChange={(e) => {
                          const val = Math.max(1, Math.min(30, parseInt(e.target.value, 10) || 8));
                          handleUpdateSelected({ characterCount: val }, true);
                        }}
                        className={`w-14 text-center font-mono font-bold text-xs border rounded-lg py-1.5 ${
                          isNightMode
                            ? "bg-[#1c1c22] border-white/15 text-white"
                            : "bg-white border-slate-300 text-slate-900"
                        }`}
                      />
                    </div>
                  </div>
                )}

                {/* 6. IBAN Presets */}
                {selectedElement.kind === "iban" && (
                  <div className="space-y-2">
                    <label
                      className={`font-bold block ${isNightMode ? "text-neutral-300" : "text-slate-700"}`}
                    >
                      Country Format Preset
                    </label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {[
                        { code: "DE", sample: "DE89 3704 0044 0532 0130 00" },
                        { code: "GB", sample: "GB29 NWBK 6016 1331 9268 19" },
                        { code: "FR", sample: "FR14 2004 1010 0505 0001 3M02 606" },
                        { code: "ES", sample: "ES91 2100 0418 4502 0005 1332" },
                        { code: "IT", sample: "IT60 X054 2811 1010 0000 0123 456" },
                        { code: "INTL", sample: "AA00 0000 0000 0000 0000 00" },
                      ].map((ctry) => (
                        <button
                          key={ctry.code}
                          type="button"
                          onClick={() => handleUpdateSelected({ placeholder: ctry.sample }, true)}
                          className={`py-1 rounded text-[11px] font-mono font-bold border transition-all cursor-pointer ${
                            selectedElement.placeholder === ctry.sample
                              ? "bg-[#ff5500] text-white border-[#ff5500]"
                              : isNightMode
                              ? "bg-white/5 border-white/10 text-neutral-300 hover:text-white"
                              : "bg-slate-50 border-slate-200 text-slate-700 hover:border-[#ff5500]"
                          }`}
                        >
                          {ctry.code}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* 7. Amount & Calculation Currency Symbol */}
                {["amount", "calculation"].includes(selectedElement.kind) && (
                  <div className="space-y-1.5">
                    <label
                      className={`font-bold block ${isNightMode ? "text-neutral-300" : "text-slate-700"}`}
                    >
                      Currency Symbol / Prefix
                    </label>
                    <div className="flex items-center gap-1.5">
                      {["$", "€", "£", "₹", "¥", "CHF"].map((sym) => (
                        <button
                          key={sym}
                          type="button"
                          onClick={() => handleUpdateSelected({ currencySymbol: sym }, true)}
                          className={`h-8 w-8 rounded-lg font-bold text-xs border transition-all cursor-pointer ${
                            (selectedElement.currencySymbol || "$") === sym
                              ? "bg-[#ff5500] text-white border-[#ff5500]"
                              : isNightMode
                              ? "bg-white/5 border-white/10 text-neutral-300 hover:text-white"
                              : "bg-slate-50 border-slate-200 text-slate-700 hover:border-[#ff5500]"
                          }`}
                        >
                          {sym}
                        </button>
                      ))}
                      <input
                        type="text"
                        value={selectedElement.currencySymbol || "$"}
                        onChange={(e) => handleUpdateSelected({ currencySymbol: e.target.value })}
                        onBlur={commitHistory}
                        className={`w-14 text-center font-bold text-xs border rounded-lg h-8 ${
                          isNightMode
                            ? "bg-[#1c1c22] border-white/15 text-white"
                            : "bg-white border-slate-300 text-slate-900"
                        }`}
                        placeholder="Custom"
                      />
                    </div>
                  </div>
                )}

                {/* 8. Button Label and Action */}
                {selectedElement.kind === "button" && (
                  <div className="space-y-3">
                    <div className="space-y-1.5">
                      <label
                        className={`font-bold ${isNightMode ? "text-neutral-300" : "text-slate-700"}`}
                      >
                        Button Label / Action
                      </label>
                      <div className="grid grid-cols-3 gap-1.5">
                        {[
                          { id: "submit", name: "Submit" },
                          { id: "print", name: "Print PDF" },
                          { id: "reset", name: "Reset Form" },
                        ].map((act) => (
                          <button
                            key={act.id}
                            type="button"
                            onClick={() =>
                              handleUpdateSelected(
                                {
                                  buttonAction: act.id as any,
                                  buttonText: act.name,
                                  label: act.name,
                                },
                                true
                              )
                            }
                            className={`py-1.5 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                              (selectedElement.buttonAction || "submit") === act.id
                                ? "bg-[#ff5500] text-white border-[#ff5500]"
                                : isNightMode
                                ? "bg-white/5 border-white/10 text-neutral-300 hover:text-white"
                                : "bg-slate-50 border-slate-200 text-slate-700 hover:border-[#ff5500]"
                            }`}
                          >
                            {act.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* 9. Heading / Text Alignment */}
                {["h1", "h2", "text"].includes(selectedElement.kind) && (
                  <div className="space-y-1.5">
                    <label
                      className={`font-bold ${isNightMode ? "text-neutral-300" : "text-slate-700"}`}
                    >
                      Text Alignment
                    </label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {[
                        { id: "left", label: "Left", icon: AlignLeft },
                        { id: "center", label: "Center", icon: AlignCenter },
                        { id: "right", label: "Right", icon: AlignRight },
                      ].map((al) => {
                        const Icon = al.icon;
                        return (
                          <button
                            key={al.id}
                            type="button"
                            onClick={() => handleUpdateSelected({ textAlign: al.id as any }, true)}
                            className={`py-1.5 rounded-lg text-xs font-bold border flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                              (selectedElement.textAlign || "left") === al.id
                                ? "bg-[#ff5500] text-white border-[#ff5500]"
                                : isNightMode
                                ? "bg-white/5 border-white/10 text-neutral-300 hover:text-white"
                                : "bg-slate-50 border-slate-200 text-slate-700 hover:border-[#ff5500]"
                            }`}
                          >
                            <Icon className="h-3.5 w-3.5" />
                            <span>{al.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 10. Spacer Height */}
                {selectedElement.kind === "space" && (
                  <div className="space-y-1.5">
                    <label
                      className={`font-bold ${isNightMode ? "text-neutral-300" : "text-slate-700"}`}
                    >
                      Spacer Height
                    </label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {[
                        { id: "sm", label: "Small (14px)" },
                        { id: "md", label: "Medium (28px)" },
                        { id: "lg", label: "Large (48px)" },
                      ].map((sp) => (
                        <button
                          key={sp.id}
                          type="button"
                          onClick={() => handleUpdateSelected({ spaceHeight: sp.id as any }, true)}
                          className={`py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                            (selectedElement.spaceHeight || "md") === sp.id
                              ? "bg-[#ff5500] text-white border-[#ff5500]"
                              : isNightMode
                              ? "bg-white/5 border-white/10 text-neutral-300 hover:text-white"
                              : "bg-slate-50 border-slate-200 text-slate-700 hover:border-[#ff5500]"
                          }`}
                        >
                          {sp.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* 11. Placeholder (for input fields) */}
                {[
                  "text_field",
                  "text_box",
                  "number",
                  "amount",
                  "calculation",
                  "date",
                  "time",
                  "email",
                  "phone",
                  "iban",
                ].includes(selectedElement.kind) && (
                  <div className="space-y-1.5">
                    <label
                      className={`font-bold ${isNightMode ? "text-neutral-300" : "text-slate-700"}`}
                    >
                      Placeholder Text
                    </label>
                    <input
                      type="text"
                      value={selectedElement.placeholder || ""}
                      onChange={(e) => handleUpdateSelected({ placeholder: e.target.value })}
                      onBlur={commitHistory}
                      placeholder="e.g. Enter details..."
                      className={`w-full border rounded-lg px-3 py-2 outline-none focus:border-[#ff5500] transition-colors ${
                        isNightMode
                          ? "bg-[#1c1c22] border-white/15 text-white placeholder:text-neutral-500"
                          : "bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-400"
                      }`}
                    />
                  </div>
                )}

                {/* 12. Width Layout Selector (Full vs Half) */}
                <div className="space-y-1.5">
                  <label
                    className={`font-bold ${isNightMode ? "text-neutral-300" : "text-slate-700"}`}
                  >
                    Layout Width
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleUpdateSelected({ width: "half" }, true)}
                      className={`py-2 rounded-lg font-bold border transition-all cursor-pointer ${
                        selectedElement.width === "half"
                          ? "bg-[#ff5500] text-white border-[#ff5500] shadow-sm"
                          : isNightMode
                          ? "bg-white/5 text-neutral-400 border-white/10 hover:text-white"
                          : "bg-slate-100 text-slate-600 border-slate-300 hover:text-slate-900"
                      }`}
                    >
                      Half (50%)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleUpdateSelected({ width: "full" }, true)}
                      className={`py-2 rounded-lg font-bold border transition-all cursor-pointer ${
                        selectedElement.width === "full"
                          ? "bg-[#ff5500] text-white border-[#ff5500] shadow-sm"
                          : isNightMode
                          ? "bg-white/5 text-neutral-400 border-white/10 hover:text-white"
                          : "bg-slate-100 text-slate-600 border-slate-300 hover:text-slate-900"
                      }`}
                    >
                      Full (100%)
                    </button>
                  </div>
                  <p className="text-[10px] text-neutral-400 leading-tight">
                    Two consecutive 50% fields will automatically arrange side-by-side in a 2-column row.
                  </p>
                </div>

                {/* 13. Required Toggle */}
                {![
                  "h1",
                  "h2",
                  "text",
                  "line",
                  "space",
                  "page_break",
                  "image",
                  "button",
                  "calculation",
                ].includes(selectedElement.kind) && (
                  <label
                    className={`flex items-center gap-2.5 p-3 rounded-lg border cursor-pointer transition-colors ${
                      isNightMode
                        ? "bg-white/5 border-white/10"
                        : "bg-slate-50 border-slate-200"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={!!selectedElement.required}
                      onChange={(e) => handleUpdateSelected({ required: e.target.checked }, true)}
                      className="h-4 w-4 rounded border-neutral-300 text-[#ff5500] focus:ring-[#ff5500] cursor-pointer"
                    />
                    <div className="flex-1">
                      <span
                        className={`font-bold block ${isNightMode ? "text-white" : "text-slate-900"}`}
                      >
                        Required Field (*)
                      </span>
                      <span className="text-[10px] text-neutral-400">
                        Mark with red asterisk on the PDF
                      </span>
                    </div>
                  </label>
                )}

                {/* 14. Options Editor (for dropdown, radio_group, checkbox_group) */}
                {["dropdown", "radio_group", "checkbox_group"].includes(selectedElement.kind) && (
                  <div
                    className={`space-y-2.5 pt-2 border-t ${
                      isNightMode ? "border-white/10" : "border-slate-200"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <label
                        className={`font-bold ${isNightMode ? "text-neutral-300" : "text-slate-700"}`}
                      >
                        Choices / Options ({selectedElement.options?.length || 0})
                      </label>
                      {/* Option Presets */}
                      <div className="flex gap-1 text-[10px]">
                        <button
                          type="button"
                          onClick={() => handleUpdateSelected({ options: ["Yes", "No"] }, true)}
                          className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-white/10 hover:bg-[#ff5500] hover:text-white transition-colors cursor-pointer font-bold"
                        >
                          Yes/No
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateSelected(
                              { options: ["Male", "Female", "Prefer not to say"] },
                              true
                            )
                          }
                          className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-white/10 hover:bg-[#ff5500] hover:text-white transition-colors cursor-pointer font-bold"
                        >
                          Gender
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateSelected(
                              { options: ["1 ★", "2 ★", "3 ★", "4 ★", "5 ★"] },
                              true
                            )
                          }
                          className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-white/10 hover:bg-[#ff5500] hover:text-white transition-colors cursor-pointer font-bold"
                        >
                          1-5 ★
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1 custom-scrollbar">
                      {(selectedElement.options || []).map((opt, optIdx) => (
                        <div key={optIdx} className="flex items-center gap-1.5">
                          <span className="text-[10px] font-mono text-neutral-400 w-4 text-center">
                            {optIdx + 1}
                          </span>
                          <input
                            type="text"
                            value={opt}
                            onChange={(e) => {
                              const newOpts = [...(selectedElement.options || [])];
                              newOpts[optIdx] = e.target.value;
                              handleUpdateSelected({ options: newOpts });
                            }}
                            onBlur={commitHistory}
                            className={`flex-1 border rounded-lg px-2.5 py-1.5 text-xs outline-none focus:border-[#ff5500] transition-colors ${
                              isNightMode
                                ? "bg-[#1c1c22] border-white/15 text-white"
                                : "bg-slate-50 border-slate-300 text-slate-900"
                            }`}
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const newOpts = (selectedElement.options || []).filter(
                                (_, i) => i !== optIdx
                              );
                              handleUpdateSelected({ options: newOpts }, true);
                            }}
                            className="p-1.5 text-neutral-400 hover:text-rose-500 cursor-pointer"
                            title="Remove option"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        const newOpts = [
                          ...(selectedElement.options || []),
                          `Option ${(selectedElement.options || []).length + 1}`,
                        ];
                        handleUpdateSelected({ options: newOpts }, true);
                      }}
                      className={`w-full py-1.5 rounded-lg border border-dashed text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer mt-1 ${
                        isNightMode
                          ? "border-white/20 text-neutral-400 hover:text-white hover:border-[#ff5500]"
                          : "border-slate-300 text-slate-600 hover:text-slate-950 hover:border-[#ff5500]"
                      }`}
                    >
                      <Plus className="h-3 w-3 text-[#ff5500]" />
                      <span>Add Option</span>
                    </button>
                  </div>
                )}

                {/* 15. Delete button */}
                <div
                  className={`pt-4 border-t ${
                    isNightMode ? "border-white/10" : "border-slate-200"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleDelete(selectedElement.id)}
                    className="w-full py-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 border border-rose-500/30 rounded-lg font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Delete This Field</span>
                  </button>
                </div>
              </div>
            )}

            {/* TAB CONTENT 2: PAGE & DESIGN SETTINGS */}
            {(activeRightTab === "page" || !selectedElement) && (
              <div className="p-4 space-y-6 text-xs">
                {/* Form Title */}
                <div className="space-y-1.5">
                  <label
                    className={`font-bold ${isNightMode ? "text-neutral-300" : "text-slate-700"}`}
                  >
                    Document Title
                  </label>
                  <input
                    type="text"
                    value={settings.title}
                    onChange={(e) => setSettings({ ...settings, title: e.target.value })}
                    className={`w-full border rounded-lg px-3 py-2 font-bold outline-none focus:border-[#ff5500] transition-colors ${
                      isNightMode
                        ? "bg-[#1c1c22] border-white/15 text-white"
                        : "bg-slate-50 border-slate-300 text-slate-900"
                    }`}
                  />
                </div>

                {/* PAGE SETTINGS */}
                <div
                  className={`space-y-3 pt-2 border-t ${
                    isNightMode ? "border-white/10" : "border-slate-200"
                  }`}
                >
                  <span
                    className={`text-[10px] font-black uppercase tracking-wider block ${
                      isNightMode ? "text-neutral-500" : "text-slate-400"
                    }`}
                  >
                    Page Format
                  </span>

                  {/* Paper size */}
                  <div className="space-y-1">
                    <label
                      className={`font-semibold ${isNightMode ? "text-neutral-400" : "text-slate-600"}`}
                    >
                      Paper size
                    </label>
                    <ThemedSelect
                      value={settings.pageSize}
                      onChange={(e) =>
                        setSettings({ ...settings, pageSize: e.target.value as "a4" | "letter" })
                      }
                      className={`w-full border rounded-lg px-3 py-2 outline-none focus:border-[#ff5500] transition-colors ${
                        isNightMode
                          ? "bg-[#1c1c22] border-white/15 text-white"
                          : "bg-slate-50 border-slate-300 text-slate-900"
                      }`}
                    >
                      <option value="a4">A4 (210 × 297 mm)</option>
                      <option value="letter">US Letter (8.5 × 11 in)</option>
                    </ThemedSelect>
                  </div>

                  {/* Landscape orientation */}
                  <label className="flex items-center gap-2.5 cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={settings.orientation === "landscape"}
                      onChange={(e) =>
                        setSettings({ ...settings, orientation: e.target.checked ? "landscape" : "portrait" })
                      }
                      className="h-4 w-4 rounded border-neutral-300 text-[#ff5500] focus:ring-[#ff5500] cursor-pointer"
                    />
                    <span
                      className={`font-medium ${isNightMode ? "text-neutral-300" : "text-slate-700"}`}
                    >
                      Landscape Orientation
                    </span>
                  </label>

                  {/* Margins */}
                  <div className="space-y-1.5 pt-2">
                    <label
                      className={`font-semibold ${isNightMode ? "text-neutral-400" : "text-slate-600"}`}
                    >
                      Margins (mm)
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <span className="text-[10px] text-neutral-400 block mb-0.5">Top (mm)</span>
                        <input
                          type="number"
                          value={settings.margins.top}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              margins: { ...settings.margins, top: parseInt(e.target.value, 10) || 10 },
                            })
                          }
                          className={`w-full border rounded-lg px-2.5 py-1.5 font-mono text-center outline-none focus:border-[#ff5500] transition-colors ${
                            isNightMode
                              ? "bg-[#1c1c22] border-white/15 text-white"
                              : "bg-slate-50 border-slate-300 text-slate-900"
                          }`}
                        />
                      </div>
                      <div>
                        <span className="text-[10px] text-neutral-400 block mb-0.5">Right (mm)</span>
                        <input
                          type="number"
                          value={settings.margins.right}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              margins: { ...settings.margins, right: parseInt(e.target.value, 10) || 10 },
                            })
                          }
                          className={`w-full border rounded-lg px-2.5 py-1.5 font-mono text-center outline-none focus:border-[#ff5500] transition-colors ${
                            isNightMode
                              ? "bg-[#1c1c22] border-white/15 text-white"
                              : "bg-slate-50 border-slate-300 text-slate-900"
                          }`}
                        />
                      </div>
                      <div>
                        <span className="text-[10px] text-neutral-400 block mb-0.5">Bottom (mm)</span>
                        <input
                          type="number"
                          value={settings.margins.bottom}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              margins: { ...settings.margins, bottom: parseInt(e.target.value, 10) || 10 },
                            })
                          }
                          className={`w-full border rounded-lg px-2.5 py-1.5 font-mono text-center outline-none focus:border-[#ff5500] transition-colors ${
                            isNightMode
                              ? "bg-[#1c1c22] border-white/15 text-white"
                              : "bg-slate-50 border-slate-300 text-slate-900"
                          }`}
                        />
                      </div>
                      <div>
                        <span className="text-[10px] text-neutral-400 block mb-0.5">Left (mm)</span>
                        <input
                          type="number"
                          value={settings.margins.left}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              margins: { ...settings.margins, left: parseInt(e.target.value, 10) || 10 },
                            })
                          }
                          className={`w-full border rounded-lg px-2.5 py-1.5 font-mono text-center outline-none focus:border-[#ff5500] transition-colors ${
                            isNightMode
                              ? "bg-[#1c1c22] border-white/15 text-white"
                              : "bg-slate-50 border-slate-300 text-slate-900"
                          }`}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* HEADER & FOOTER */}
                <div
                  className={`space-y-3 pt-2 border-t ${
                    isNightMode ? "border-white/10" : "border-slate-200"
                  }`}
                >
                  <span
                    className={`text-[10px] font-black uppercase tracking-wider block ${
                      isNightMode ? "text-neutral-500" : "text-slate-400"
                    }`}
                  >
                    Header &amp; Footer
                  </span>

                  <div className="space-y-1">
                    <label
                      className={`font-semibold ${isNightMode ? "text-neutral-400" : "text-slate-600"}`}
                    >
                      Header Text (every page)
                    </label>
                    <input
                      type="text"
                      value={settings.headerText || ""}
                      onChange={(e) => setSettings({ ...settings, headerText: e.target.value })}
                      placeholder="e.g. Company Name · Intake Form"
                      className={`w-full border rounded-lg px-3 py-2 outline-none focus:border-[#ff5500] transition-colors ${
                        isNightMode
                          ? "bg-[#1c1c22] border-white/15 text-white"
                          : "bg-slate-50 border-slate-300 text-slate-900"
                      }`}
                    />
                  </div>

                  <div className="space-y-1">
                    <label
                      className={`font-semibold ${isNightMode ? "text-neutral-400" : "text-slate-600"}`}
                    >
                      Footer Text
                    </label>
                    <input
                      type="text"
                      value={settings.footerText || ""}
                      onChange={(e) => setSettings({ ...settings, footerText: e.target.value })}
                      placeholder="e.g. Confidential · All Rights Reserved"
                      className={`w-full border rounded-lg px-3 py-2 outline-none focus:border-[#ff5500] transition-colors ${
                        isNightMode
                          ? "bg-[#1c1c22] border-white/15 text-white"
                          : "bg-slate-50 border-slate-300 text-slate-900"
                      }`}
                    />
                  </div>

                  <label className="flex items-center gap-2.5 cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={settings.showPageNumbers}
                      onChange={(e) => setSettings({ ...settings, showPageNumbers: e.target.checked })}
                      className="h-4 w-4 rounded border-neutral-300 text-[#ff5500] focus:ring-[#ff5500] cursor-pointer"
                    />
                    <span
                      className={`font-medium ${isNightMode ? "text-neutral-300" : "text-slate-700"}`}
                    >
                      Include Page Numbers ("Page 1 of 1")
                    </span>
                  </label>

                  {/* Logo Upload */}
                  <div className="space-y-1 pt-1">
                    <label
                      className={`font-semibold ${isNightMode ? "text-neutral-400" : "text-slate-600"}`}
                    >
                      Header Logo
                    </label>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => logoInputRef.current?.click()}
                        className={`flex-1 py-1.5 px-3 rounded-lg border text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                          isNightMode
                            ? "border-white/15 bg-white/5 hover:bg-white/10 text-neutral-300"
                            : "border-slate-300 bg-slate-100 hover:bg-slate-200 text-slate-700"
                        }`}
                      >
                        <Upload className="h-3.5 w-3.5 text-[#ff5500]" />
                        <span>{settings.logoUrl ? "Change logo" : "Choose a logo"}</span>
                      </button>
                      {settings.logoUrl && (
                        <button
                          type="button"
                          onClick={() => setSettings({ ...settings, logoUrl: undefined })}
                          className="p-1.5 rounded-lg text-neutral-400 hover:text-rose-500 cursor-pointer"
                          title="Remove logo"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                    <input
                      ref={logoInputRef}
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onload = (ev) => {
                            setSettings({ ...settings, logoUrl: ev.target?.result as string });
                            toast.success("Logo uploaded");
                          };
                          reader.readAsDataURL(file);
                        }
                      }}
                      className="hidden"
                    />
                  </div>
                </div>

                {/* DESIGN & COLOUR (Brand Theme: White, Orange, and Black) */}
                <div
                  className={`space-y-3 pt-2 border-t ${
                    isNightMode ? "border-white/10" : "border-slate-200"
                  }`}
                >
                  <span
                    className={`text-[10px] font-black uppercase tracking-wider block ${
                      isNightMode ? "text-neutral-500" : "text-slate-400"
                    }`}
                  >
                    Design Theme
                  </span>

                  <div className="space-y-1.5">
                    <label
                      className={`font-semibold ${isNightMode ? "text-neutral-400" : "text-slate-600"}`}
                    >
                      Primary Colour
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={settings.accentColor}
                        onChange={(e) => setSettings({ ...settings, accentColor: e.target.value })}
                        className="h-9 w-9 rounded-lg border border-neutral-300 bg-transparent cursor-pointer p-0.5"
                      />
                      <input
                        type="text"
                        value={settings.accentColor}
                        onChange={(e) => setSettings({ ...settings, accentColor: e.target.value })}
                        className={`flex-1 border rounded-lg px-3 py-1.5 font-mono uppercase text-xs outline-none focus:border-[#ff5500] transition-colors ${
                          isNightMode
                            ? "bg-[#1c1c22] border-white/15 text-white"
                            : "bg-slate-50 border-slate-300 text-slate-900"
                        }`}
                      />
                    </div>
                  </div>

                  {/* Brand Theme Swatches: Orange, Black, Slate, Amber, Ruby, Emerald */}
                  <div className="flex items-center gap-2 pt-1">
                    {[
                      { hex: "#ff5500", name: "Brand Orange" },
                      { hex: "#111827", name: "Deep Black" },
                      { hex: "#475569", name: "Slate Grey" },
                      { hex: "#d97706", name: "Warm Amber" },
                      { hex: "#dc2626", name: "Ruby Red" },
                      { hex: "#059669", name: "Emerald" },
                    ].map((c) => (
                      <button
                        key={c.hex}
                        type="button"
                        onClick={() => setSettings({ ...settings, accentColor: c.hex })}
                        style={{ backgroundColor: c.hex }}
                        className={`h-6 w-6 rounded-full transition-transform cursor-pointer border ${
                          settings.accentColor === c.hex
                            ? "ring-2 ring-[#ff5500] scale-110 border-white"
                            : "hover:scale-105 border-neutral-300/40"
                        }`}
                        title={c.name}
                      />
                    ))}
                  </div>
                </div>
              </div>
            )}
          </aside>
        )}
      </div>

      {/* 3. TEMPLATES PICKER MODAL */}
      {showTemplateModal && (
        <div className="fixed inset-0 z-[100000] bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div
            className={`border rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4 ${
              isNightMode
                ? "bg-[#18181c] border-white/15 text-white"
                : "bg-white border-slate-200 text-slate-900"
            }`}
          >
            <div
              className={`flex items-center justify-between border-b pb-3 ${
                isNightMode ? "border-white/10" : "border-slate-200"
              }`}
            >
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-[#ff5500]" />
                <h3 className="font-extrabold text-base">Select Form Template</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowTemplateModal(false)}
                className={`p-1 cursor-pointer ${
                  isNightMode ? "text-neutral-400 hover:text-white" : "text-slate-400 hover:text-slate-800"
                }`}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  setSettings({ ...INITIAL_JOB_APPLICATION_SETTINGS });
                  setElements(INITIAL_JOB_APPLICATION_ELEMENTS);
                  pushHistory(INITIAL_JOB_APPLICATION_ELEMENTS);
                  setSelectedId("job_first_name");
                  setShowTemplateModal(false);
                  toast.success("Loaded Job Application Form template!");
                }}
                className="w-full text-left p-3.5 rounded-xl border border-orange-500/40 bg-orange-500/10 hover:bg-orange-500/20 transition-all cursor-pointer space-y-1"
              >
                <div className="font-bold text-sm text-[#ff5500]">1. Job Application Form (Complete)</div>
                <p className={`text-xs ${isNightMode ? "text-neutral-400" : "text-slate-600"}`}>
                  Personal info, position &amp; availability, work mode, experience, education, skills, declaration &amp; signature.
                </p>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSettings({ ...INITIAL_SETTINGS, title: "Registration" });
                  setElements(INITIAL_REGISTRATION_ELEMENTS);
                  pushHistory(INITIAL_REGISTRATION_ELEMENTS);
                  setSelectedId("el_first_name");
                  setShowTemplateModal(false);
                  toast.success("Loaded Registration Form template!");
                }}
                className={`w-full text-left p-3.5 rounded-xl border transition-all cursor-pointer space-y-1 ${
                  isNightMode
                    ? "border-white/10 bg-white/5 hover:bg-white/10 text-white"
                    : "border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-900"
                }`}
              >
                <div className="font-bold text-sm">2. Registration Form (Standard)</div>
                <p className={`text-xs ${isNightMode ? "text-neutral-400" : "text-slate-600"}`}>
                  Full name, email, phone, birth date, guests dropdown, meal choices, and terms agreement.
                </p>
              </button>

              <button
                type="button"
                onClick={() => {
                  const contactElements: FormElementItem[] = [
                    { id: "c_h1", kind: "h1", label: "Contact & Support Request", name: "title", width: "full" },
                    {
                      id: "c_text",
                      kind: "text",
                      label: "Please complete this form and our support team will respond within 24 hours.",
                      name: "intro",
                      width: "full",
                    },
                    { id: "c_fn", kind: "text_field", label: "Full Name", name: "full_name", required: true, width: "half" },
                    { id: "c_em", kind: "email", label: "Email Address", name: "email", required: true, width: "half" },
                    {
                      id: "c_subj",
                      kind: "dropdown",
                      label: "Inquiry Type",
                      name: "subject",
                      options: ["General Inquiry", "Billing Support", "Technical Bug", "Partnership"],
                      width: "full",
                    },
                    {
                      id: "c_msg",
                      kind: "text_box",
                      label: "Detailed Message",
                      name: "message",
                      placeholder: "Explain your inquiry...",
                      required: true,
                      width: "full",
                    },
                  ];
                  setSettings({ ...INITIAL_SETTINGS, title: "Contact & Support" });
                  setElements(contactElements);
                  pushHistory(contactElements);
                  setShowTemplateModal(false);
                  toast.success("Loaded Contact Form template!");
                }}
                className={`w-full text-left p-3.5 rounded-xl border transition-all cursor-pointer space-y-1 ${
                  isNightMode
                    ? "border-white/10 bg-white/5 hover:bg-white/10 text-white"
                    : "border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-900"
                }`}
              >
                <div className="font-bold text-sm">3. Contact &amp; Support Request</div>
                <p className={`text-xs ${isNightMode ? "text-neutral-400" : "text-slate-600"}`}>
                  Clean inquiry form with email, subject category dropdown, and multi-line message box.
                </p>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSettings({ ...INITIAL_SETTINGS, title: "Untitled Form" });
                  setElements([]);
                  pushHistory([]);
                  setSelectedId(null);
                  setShowTemplateModal(false);
                  toast.info("Created blank form.");
                }}
                className={`w-full text-left p-3.5 rounded-xl border transition-all cursor-pointer space-y-1 ${
                  isNightMode
                    ? "border-white/10 bg-white/5 hover:bg-white/10 text-neutral-300"
                    : "border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700"
                }`}
              >
                <div className="font-bold text-sm">4. Blank Form (Start from Scratch)</div>
                <p className={`text-xs ${isNightMode ? "text-neutral-400" : "text-slate-600"}`}>
                  Empty canvas ready for completely custom drag-and-drop form building.
                </p>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>,
    document.body
  );
}
