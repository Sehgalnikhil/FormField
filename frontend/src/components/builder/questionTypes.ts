import {
  CheckSquare,
  Type,
  AlignLeft,
  Mail,
  Hash,
  Star,
  ToggleLeft,
  Calendar,
} from "lucide-react";
import { QuestionItem, QuestionType } from "@/lib/api";

export interface QuestionTypeMeta {
  type: QuestionType;
  label: string;
  badgeBg: string;
  badgeColor: string;
  Icon: React.ComponentType<{ className?: string }>;
}

export const QUESTION_TYPE_LIST: QuestionTypeMeta[] = [
  {
    type: "multiple_choice",
    label: "Multiple Choice",
    badgeBg: "#F3EAFB",
    badgeColor: "#7C3AED",
    Icon: CheckSquare,
  },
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
    type: "email",
    label: "Email",
    badgeBg: "#E5F4F2",
    badgeColor: "#0F766E",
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
    type: "rating",
    label: "Rating",
    badgeBg: "#FEF3C7",
    badgeColor: "#D97706",
    Icon: Star,
  },
  {
    type: "yes_no",
    label: "Yes / No",
    badgeBg: "#FCE7F3",
    badgeColor: "#BE185D",
    Icon: ToggleLeft,
  },
  {
    type: "date",
    label: "Date",
    badgeBg: "#E0F2FE",
    badgeColor: "#0369A1",
    Icon: Calendar,
  },
];

export function getQuestionTypeMeta(type: QuestionType): QuestionTypeMeta {
  return (
    QUESTION_TYPE_LIST.find((t) => t.type === type) || QUESTION_TYPE_LIST[0]
  );
}

export function createDefaultQuestion(type: QuestionType): QuestionItem {
  const base: QuestionItem = {
    id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    type,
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

  if (type === "multiple_choice") {
    base.options = ["Choice 1", "Choice 2"];
  } else if (type === "yes_no") {
    base.options = ["Yes", "No"];
  } else if (type === "rating") {
    base.options = ["1", "2", "3", "4", "5"];
  }
  return base;
}
