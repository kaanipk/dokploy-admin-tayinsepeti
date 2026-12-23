import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat("tr-TR").format(value);
}

export function formatDate(value?: string | null): string {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "-";
  return new Intl.DateTimeFormat("tr-TR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(d);
}

export function formatShortDate(value?: string | null): string {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "-";
  return new Intl.DateTimeFormat("tr-TR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(d);
}

export function formatDateTime(value?: string | null): string {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "-";
  return new Intl.DateTimeFormat("tr-TR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export function getFallbackMediaUrl(primaryUrl?: string | null): string | null {
  if (!primaryUrl) return null;
  if (primaryUrl.includes("api.tayinsepeti.com/Upload/")) {
    return primaryUrl.replace(
      "https://api.tayinsepeti.com/Upload/",
      "https://tayinsepeti.com/Upload/"
    );
  }
  return null;
}

export function buildNewsHref(slug: string, id: number): string {
  const safeSlug = encodeURIComponent(slug || "haber");
  return `/haber/${safeSlug}/${id}`;
}

export function normalizeTrMobileDigits(raw: string): string {
  let digits = raw.replace(/\D/g, "");
  if (digits.startsWith("0090") && digits.length >= 14) {
    digits = digits.slice(4);
  } else if (digits.startsWith("90") && digits.length >= 11) {
    digits = digits.slice(2);
  }
  digits = digits.replace(/^0+/, "");
  return digits.slice(0, 10);
}
