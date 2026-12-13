import {
  CheckSquare,
  Type,
  AlignLeft,
  Mail,
  Hash,
  Star,
  ToggleLeft,
  Calendar,
  User,
  Phone,
  MapPin,
  Globe,
  Layers,
  Grid3X3,
  Gauge,
  SlidersHorizontal,
  PenTool,
  Upload,
  Clock,
  CreditCard,
  ChevronDownSquare,
  ListOrdered,
  Image as ImageIcon,
  Scale,
} from "lucide-react";
import { QuestionItem, QuestionType } from "@/lib/api";

export interface QuestionTypeMeta {
  type: QuestionType;
  variant?: string;
  label: string;
  badgeBg: string;
  badgeColor: string;
  Icon: React.ComponentType<{ className?: string }>;
}

export const QUESTION_TYPE_LIST: QuestionTypeMeta[] = [
  {
    type: "short_text",
    label: "Short Text",
    badgeBg: "#E6F0FA",
    badgeColor: "#1D4ED8",
    Icon: Type,
  },
  {
    type: "long_text",
    label: "Long Text",
    badgeBg: "#E6F0FA",
    badgeColor: "#1D4ED8",
    Icon: AlignLeft,
  },
  {
    type: "multiple_choice",
    label: "Multiple Choice",
    badgeBg: "#F3EAFB",
    badgeColor: "#7C3AED",
    Icon: CheckSquare,
  },
  {
    type: "multiple_choice",
    variant: "dropdown",
    label: "Dropdown",
    badgeBg: "#F3EAFB",
    badgeColor: "#7C3AED",
    Icon: ChevronDownSquare,
  },
  {
    type: "email",
    label: "Email",
    badgeBg: "#FCE7F3",
    badgeColor: "#BE185D",
    Icon: Mail,
  },
  {
    type: "number",
    label: "Number",
    badgeBg: "#FEF3C7",
    badgeColor: "#B45309",
    Icon: Hash,
  },
  {
    type: "yes_no",
    label: "Yes / No",
    badgeBg: "#FCE7F3",
    badgeColor: "#BE185D",
    Icon: ToggleLeft,
  },
  {
    type: "rating",
    label: "Rating",
    badgeBg: "#FEF3C7",
    badgeColor: "#D97706",
    Icon: Star,
  },
];

export function getQuestionTypeMeta(
  type: QuestionType,
  variant?: string
): QuestionTypeMeta {
  if (variant === "contact_info") {
    return { type, label: "Contact Info", badgeBg: "#FCE7F3", badgeColor: "#BE185D", Icon: User };
  }
  if (variant === "phone") {
    return { type, label: "Phone Number", badgeBg: "#FCE7F3", badgeColor: "#BE185D", Icon: Phone };
  }
  if (variant === "address") {
    return { type, label: "Address", badgeBg: "#FCE7F3", badgeColor: "#BE185D", Icon: MapPin };
  }
  if (variant === "website") {
    return { type, label: "Website", badgeBg: "#FCE7F3", badgeColor: "#BE185D", Icon: Globe };
  }
  if (variant === "question_group") {
    return { type, label: "Question Group", badgeBg: "#F1F1F3", badgeColor: "#555555", Icon: Layers };
  }
  if (variant === "matrix") {
    return { type, label: "Matrix", badgeBg: "#E6F4EE", badgeColor: "#137A63", Icon: Grid3X3 };
  }
  if (variant === "nps") {
    return { type, label: "NPS", badgeBg: "#E6F4EE", badgeColor: "#137A63", Icon: Gauge };
  }
  if (variant === "opinion_scale") {
    return { type, label: "Opinion Scale", badgeBg: "#E6F4EE", badgeColor: "#137A63", Icon: SlidersHorizontal };
  }
  if (variant === "ranking") {
    return { type, label: "Ranking", badgeBg: "#E6F4EE", badgeColor: "#137A63", Icon: ListOrdered };
  }
  if (variant === "dropdown") {
    return { type, label: "Dropdown", badgeBg: "#F3EAFB", badgeColor: "#7C3AED", Icon: ChevronDownSquare };
  }
  if (variant === "picture_choice") {
    return { type, label: "Picture Choice", badgeBg: "#F3EAFB", badgeColor: "#7C3AED", Icon: ImageIcon };
  }
  if (variant === "legal") {
    return { type, label: "Legal", badgeBg: "#F3EAFB", badgeColor: "#7C3AED", Icon: Scale };
  }
  if (variant === "signature") {
    return { type, label: "Signature", badgeBg: "#FEF3C7", badgeColor: "#B45309", Icon: PenTool };
  }
  if (variant === "file_upload") {
    return { type, label: "File Upload", badgeBg: "#FEF3C7", badgeColor: "#B45309", Icon: Upload };
  }
  if (variant === "scheduler") {
    return { type, label: "Scheduler", badgeBg: "#FEF3C7", badgeColor: "#B45309", Icon: Clock };
  }
  if (variant === "payment") {
    return { type, label: "Payment", badgeBg: "#FEF3C7", badgeColor: "#B45309", Icon: CreditCard };
  }
  if (type === "date") {
    return { type: "date", label: "Date", badgeBg: "#E0F2FE", badgeColor: "#0369A1", Icon: Calendar };
  }
  return (
    QUESTION_TYPE_LIST.find((t) => t.type === type && !t.variant) ||
    QUESTION_TYPE_LIST[0]
  );
}

export function createDefaultQuestion(
  type: QuestionType,
  variant?: string
): QuestionItem {
  const base: QuestionItem = {
    id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    type,
    variant: variant || undefined,
    title: "",
    description: "",
    required: false,
    options: [],
    multipleSelection: false,
    randomize: false,
    otherOption: false,
    noneOption: false,
    verticalAlignment: true,
    mediaUrl: "",
  };

  if (variant === "dropdown") {
    base.options = ["Option 1", "Option 2", "Option 3"];
  } else if (type === "multiple_choice") {
    base.options = ["Choice 1", "Choice 2"];
  } else if (type === "yes_no") {
    base.options = ["Yes", "No"];
  } else if (type === "rating") {
    base.options = ["1", "2", "3", "4", "5"];
  }
  return base;
}
