import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { FileSearch } from "lucide-react";
import Container from "@/components/ui/Container";

const buttonBaseClasses =
  "inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2";

/** หน้า 404 ตามภาษาของ request (เดิมเป็นภาษาไทยอย่างเดียว) ลิงก์ใส่ locale เองเพราะอยู่นอก [locale] */
export default async function NotFound() {
  const locale = await getLocale();
  const t = await getTranslations("errors");

  return (
    <div className="flex min-h-[60vh] items-center justify-center py-16">
      <Container className="flex max-w-md flex-col items-center text-center">
        <span className="mb-4 flex h-14 w-14 items-center justify-center border-b-2 border-gilt bg-accent-soft text-accent-ink">
          <FileSearch className="h-7 w-7" aria-hidden="true" />
        </span>
        <h1 className="text-2xl font-semibold text-gray-900">{t("notFound")}</h1>
        <p className="mt-2 text-sm text-gray-600">{t("notFoundBody")}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href={`/${locale}`}
            className={`${buttonBaseClasses} bg-brand-600 text-white hover:bg-brand-700 focus-visible:outline-brand-600`}
          >
            {t("backHome")}
          </Link>
          <Link
            href={`/${locale}/research`}
            className={`${buttonBaseClasses} border border-border-strong text-gray-800 hover:bg-surface-muted focus-visible:outline-brand-600`}
          >
            {t("searchResearch")}
          </Link>
        </div>
      </Container>
    </div>
  );
}
