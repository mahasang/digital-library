import { describe, expect, it } from "vitest";
import { formatPublishedDate, intlLocale } from "./formatDate";

describe("formatPublishedDate", () => {
  const iso = "2026-11-19T00:00:00Z";

  it("ใช้ปี พ.ศ. เฉพาะหน้าไทย", () => {
    expect(formatPublishedDate(iso, "th")).toContain("2569");
  });

  it("หน้าลาว อังกฤษ เวียดนาม ใช้ปี ค.ศ.", () => {
    for (const locale of ["lo", "en", "vi"]) {
      const label = formatPublishedDate(iso, locale);
      expect(label).toContain("2026");
      expect(label).not.toContain("พ.ศ.");
    }
  });

  it("วันที่อ่านไม่ได้คืน null", () => {
    expect(formatPublishedDate("not-a-date", "lo")).toBeNull();
  });

  it("locale ที่ไม่รู้จักใช้อังกฤษ", () => {
    expect(intlLocale("xx")).toBe("en-US");
  });
});
