import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getCategoryName } from "@/lib/categoryName";
import type { Category } from "@/types/research";

/**
 * Redesign A — ดัชนีสาขาวิชาแบบบัตรรายการห้องสมุด: ชื่อ + จำนวนชิดขวา คั่นด้วยเส้นบาง
 * วางเป็นคอลัมน์ข้างรายการล่าสุดในหน้าแรก ซ่อนหมวดที่ยังไม่มีงานเผยแพร่
 * (ยังเลือกได้จากตัวกรองที่ /research)
 *
 * รับรายการหมวดหมู่และจำนวนที่นับไว้แล้วเป็น props ไม่มีการดึงข้อมูลในคอมโพเนนต์นี้
 */
export default async function CategorySection({
  categories,
  countByCategoryId,
}: {
  categories: Category[];
  countByCategoryId: Record<string, number>;
}) {
  const t = await getTranslations("home");
  const locale = await getLocale();
  const withItems = categories.filter((category) => (countByCategoryId[category.id] ?? 0) > 0);

  if (withItems.length === 0) return null;

  return (
    <section aria-labelledby="home-categories">
      <h2 id="home-categories" className="text-h2 font-semibold text-gray-900">
        {t("categoryHeading")}
      </h2>
      <ul className="mt-3 border-t border-ink">
        {withItems.map((category) => (
          <li key={category.id} className="border-b border-border">
            <Link
              href={`/research?category=${category.id}`}
              className="group flex min-h-11 items-center justify-between gap-3 py-2"
            >
              <span className="min-w-0 text-sm text-gray-900 group-hover:text-accent-ink group-hover:underline">
                {getCategoryName(category, locale)}
              </span>
              <span className="shrink-0 text-sm tabular-nums text-gray-500">
                {countByCategoryId[category.id]}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
