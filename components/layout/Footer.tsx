"use client";

import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { BookOpen, Mail, MapPin, Phone } from "lucide-react";
import Container from "@/components/ui/Container";
import { getCategoryName } from "@/lib/categoryName";
import type { AppSettings, Category } from "@/types/research";

export default function Footer({
  settings,
  categories,
}: {
  settings: AppSettings;
  categories: Category[];
}) {
  const t = useTranslations("footer");
  const locale = useLocale();

  return (
    <footer className="border-t-4 border-gilt bg-brand-800 text-brand-100">
      <Container className="grid grid-cols-1 gap-8 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center border-b-2 border-gilt bg-brand-600 text-white">
              <BookOpen className="h-5 w-5" />
            </span>
            <span className="font-serif text-sm font-semibold text-white">{settings.siteName}</span>
          </div>
          <p className="text-sm leading-relaxed text-brand-100">
            {t("tagline")}
          </p>
        </div>

        <div>
          <h2 className="text-sm font-semibold text-white">{t("researchCategories")}</h2>
          <ul className="mt-3 space-y-2">
            {categories.slice(0, 5).map((c) => (
              <li key={c.id}>
                <Link
                  href={`/research?category=${c.id}`}
                  className="text-sm text-brand-100 hover:text-white hover:underline"
                >
                  {getCategoryName(c, locale)}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="text-sm font-semibold text-white">{t("quickLinks")}</h2>
          <ul className="mt-3 space-y-2">
            <li>
              <Link href="/research" className="text-sm text-brand-100 hover:text-white hover:underline">
                {t("browseResearch")}
              </Link>
            </li>
            <li>
              <Link href="/about" className="text-sm text-brand-100 hover:text-white hover:underline">
                {t("about")}
              </Link>
            </li>
            <li>
              <Link href="/contact" className="text-sm text-brand-100 hover:text-white hover:underline">
                {t("contact")}
              </Link>
            </li>
            <li>
              <Link href="/privacy" className="text-sm text-brand-100 hover:text-white hover:underline">
                {t("privacy")}
              </Link>
            </li>
            <li>
              <Link href="/terms" className="text-sm text-brand-100 hover:text-white hover:underline">
                {t("terms")}
              </Link>
            </li>
            <li>
              <Link href="/register" className="text-sm text-brand-100 hover:text-white hover:underline">
                {t("register")}
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h2 className="text-sm font-semibold text-white">{t("contact")}</h2>
          <ul className="mt-3 space-y-2.5 text-sm text-brand-100">
            {settings.contactAddress && (
              <li className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{settings.contactAddress}</span>
              </li>
            )}
            {settings.contactPhone && (
              <li className="flex items-center gap-2">
                <Phone className="h-4 w-4 shrink-0" />
                <span>{settings.contactPhone}</span>
              </li>
            )}
            {settings.contactEmail && (
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 shrink-0" />
                <span>{settings.contactEmail}</span>
              </li>
            )}
          </ul>
        </div>
      </Container>
      <div className="border-t border-white/15 py-4">
        <Container>
          <p className="text-center text-xs text-brand-100">
            © {new Date().getFullYear()} {settings.siteName} {settings.copyrightText}
          </p>
        </Container>
      </div>
    </footer>
  );
}
