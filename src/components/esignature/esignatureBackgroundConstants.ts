export interface BackgroundColorOption {
  id: string;
  label: string;
  value: string; // "transparent" or hex color e.g. "#ffffff", "#F8FAFC"
}

export const SIGNATURE_BACKGROUND_PRESETS: BackgroundColorOption[] = [
  { id: "transparent", label: "Transparent", value: "transparent" },
  { id: "white", label: "White", value: "#FFFFFF" },
  { id: "soft-slate", label: "Soft Slate", value: "#F8FAFC" },
  { id: "warm-cream", label: "Warm Cream", value: "#FFFDF7" },
  { id: "parchment", label: "Parchment", value: "#FDFBF7" },
  { id: "soft-blue", label: "Soft Blue", value: "#EBF2FE" },
  { id: "charcoal", label: "Charcoal", value: "#0F172A" },
];
