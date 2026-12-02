"use client";

import { useEffect } from "react";

/**
 * Sets <html lang> for the EN pages. The root layout ships lang="pt"
 * (the public default); EN routes mount this so assistive tech and the
 * browser use the right language for the English copy.
 */
export default function SetLang({ lang }: { lang: string }) {
  useEffect(() => {
    const previous = document.documentElement.lang;
    document.documentElement.lang = lang;
    return () => {
      document.documentElement.lang = previous;
    };
  }, [lang]);
  return null;
}
