import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import Container from "@/components/ui/Container";
import HomeSearchBox from "@/components/home/HomeSearchBox";

/**
 * Redesign A (คลังเอกสาร) — จอแรกคือการค้นหา: หัวเรื่อง serif ขนาดใหญ่บนแถบสีหลัก
 * ช่องค้นหาเต็มความกว้าง (ค้นได้ทั้งชื่อเรื่องและเนื้อหา PDF ที่ /research) และบรรทัดสถิติสั้นๆ
 * แทนชั้นหนังสือ 3D เดิม เพื่อให้จอแรกโหลดเร็วบนเครือข่ายมือถือ
 *
 * ไม่มีการดึงข้อมูลในคอมโพเนนต์นี้ — รับจำนวนเป็น props จาก app/[locale]/page.tsx
 */
export default async function Hero({
  publishedCount,
  categoryCount,
}: {
  publishedCount: number;
  /** นับเฉพาะหมวดที่มีงานเผยแพร่แล้ว */
  categoryCount: number;
}) {
  const t = await getTranslations("home");

  return (
    <section className="bg-brand-600 text-white">
      <Container className="py-14 sm:py-20">
        <h1 className="max-w-3xl text-3xl font-semibold leading-snug sm:text-[2.75rem] sm:leading-[1.4]">
          {t("heroHeadingLine1")} {t("heroHeadingLine2")}
        </h1>
        <div className="mt-8 max-w-3xl">
          <HomeSearchBox />
        </div>
        <p className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm text-brand-100">
          <span>
            {publishedCount} {t("statPublished")}
          </span>
          <span>
            {categoryCount} {t("statCategories")}
          </span>
          <Link
            href="/research"
            className="text-white underline decoration-white/50 underline-offset-4 hover:decoration-white"
          >
            {t("browseAllResearch")}
          </Link>
        </p>
      </Container>
    </section>
  );
}
