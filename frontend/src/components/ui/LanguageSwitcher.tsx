"use client";

import { useTranslation } from "react-i18next";
import { useAppStore } from "@/store/useAppStore";
import { Globe } from "lucide-react";
import { useEffect } from "react";

export function LanguageSwitcher({ className = "" }: { className?: string }) {
  const { i18n } = useTranslation();
  const { language, setLanguage } = useAppStore();

  useEffect(() => {
    if (i18n.language !== language) {
      i18n.changeLanguage(language);
    }
  }, [language, i18n]);

  const toggleLanguage = () => {
    const nextLang = language === "en" ? "so" : "en";
    setLanguage(nextLang);
  };

  return (
    <button
      onClick={toggleLanguage}
      className={`flex items-center gap-2 px-3 py-1.5 rounded-md hover:bg-white/5 transition-colors text-sm font-medium text-[var(--text-secondary)] hover:text-white ${className}`}
      title="Toggle Language"
    >
      <Globe size={16} />
      <span>{language === "en" ? "English" : "Soomaali"}</span>
    </button>
  );
}
