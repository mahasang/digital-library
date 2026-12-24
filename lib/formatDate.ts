/** locale ของเว็บ → locale ของ Intl: ไทยใช้ปี พ.ศ. ส่วนลาว เวียดนาม อังกฤษ ใช้ ค.ศ. */
export function intlLocale(locale: string): string {
  switch (locale) {
    case "th":
      return "th-TH-u-ca-buddhist";
    case "lo":
      return "lo-LA";
    case "vi":
      return "vi-VN";
    default:
      return "en-US";
  }
}

/** วันที่เผยแพร่แบบสั้น (วัน เดือนย่อ ปี) ตามภาษาของหน้า — คืน null ถ้าวันที่อ่านไม่ได้ */
export function formatPublishedDate(publishedAt: string, locale: string): string | null {
  const date = new Date(publishedAt);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat(intlLocale(locale), {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}
