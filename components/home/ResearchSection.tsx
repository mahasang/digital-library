import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import ResearchGrid from "@/components/research/ResearchGrid";
import ResearchListItem from "@/components/research/ResearchListItem";
import type { Category, ResearchItem } from "@/types/research";

/**
 * Redesign A — รายการงานวิจัยในหน้าแรกเป็นแถวแบบบัตรรายการ (ปกเล็ก ชื่อเรื่อง ผู้วิจัย ปี สิทธิ์)
 * แทนกริดการ์ด อ่านง่ายทั้งเดสก์ท็อปและมือถือ จำนวนแถวตาม Settings
 * (homepageLatestCount/homepagePopularCount)
 */
export default async function ResearchSection({
  title,
  description,
  items,
  categories,
  variant = "default",
}: {
  title: string;
  description: string;
  items: ResearchItem[];
  categories: Category[];
  /** "latest" แสดงวันที่เผยแพร่แทนปี */
  variant?: "default" | "latest" | "popular";
}) {
  const t = await getTranslations("home");
  const footerMode = variant === "latest" ? "recency" : "default";

  return (
    <section>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <div>
          <h2 className="text-h2 font-semibold text-gray-900">{title}</h2>
          <p className="mt-0.5 text-sm text-gray-500">{description}</p>
        </div>
        <Link href="/research" className="text-sm font-medium text-accent hover:text-accent-strong hover:underline">
          {t("viewAllResearch")}
        </Link>
      </div>

      {items.length === 0 ? (
        <div className="mt-4">
          <ResearchGrid items={[]} categories={categories} />
        </div>
      ) : (
        <ul className="mt-3 border-t border-ink">
          {items.map((item) => (
            <li key={item.id}>
              <ResearchListItem item={item} categories={categories} footerMode={footerMode} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
