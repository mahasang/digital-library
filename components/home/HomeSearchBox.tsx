"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { useState, type FormEvent } from "react";
import { Search } from "lucide-react";

/**
 * Hallmark — หน้าแรก H1: ช่องค้นหาแถวเดียวทุกขนาดจอ (เดิมบนมือถือแยกเป็น 2 แถว
 * ทำให้ Hero สูงขึ้นโดยไม่จำเป็น)
 * - ตัวอักษรใน input เป็น text-base (16px) เพื่อไม่ให้ iOS Safari ซูมหน้าเองตอน
 *   แตะช่องค้นหา (ต่ำกว่า 16px จะซูม)
 * - กรอบ focus อยู่ที่ <form> ทั้งก้อน เป็นเส้นขาวรอบนอก เพราะวางบนแถบสีหลักใน Hero
 * - ข้อความ placeholder เล็กลงบนมือถือเพื่อให้แสดงครบ ไม่กระทบกฎ 16px ข้างบน
 *   เพราะ iOS Safari ดูขนาดตัวอักษรของ input ไม่ใช่ placeholder
 * - ปุ่มสีทองกับตัวอักษรเกือบดำ (5.6:1) อ่านออกทั้งสองโหมด
 */
export default function HomeSearchBox() {
  const t = useTranslations("home");
  const [query, setQuery] = useState("");
  const router = useRouter();

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    router.push(`/research${params.toString() ? `?${params.toString()}` : ""}`);
  }

  return (
    <form
      role="search"
      onSubmit={handleSubmit}
      className="flex w-full items-stretch bg-surface focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-white"
    >
      <Search className="ml-4 h-5 w-5 shrink-0 self-center text-gray-500" aria-hidden="true" />
      <input
        type="search"
        name="q"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={t("searchPlaceholder")}
        aria-label={t("searchPlaceholder")}
        autoComplete="off"
        enterKeyHint="search"
        className="min-w-0 flex-1 border-0 bg-transparent px-3 py-4 text-base sm:text-lg text-gray-900 placeholder:text-sm placeholder:text-gray-500 placeholder:text-ellipsis sm:placeholder:text-base focus:outline-none focus:ring-0"
      />
      <button
        type="submit"
        className="shrink-0 bg-gilt px-6 text-base font-semibold text-[#1A1205] transition-[filter] hover:brightness-95 sm:px-8"
      >
        {t("searchButton")}
      </button>
    </form>
  );
}
