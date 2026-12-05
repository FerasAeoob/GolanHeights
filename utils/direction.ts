import type { Locale } from "@/lib/get-dictionary";

export function getLocaleDirection(locale: Locale): "ltr" | "rtl" {
    return locale === "en" ? "ltr" : "rtl";
}
