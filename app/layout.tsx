import type { Metadata, Viewport } from "next";
import { Noto_Sans_Lao, Noto_Sans_Thai, Noto_Serif_Lao, Noto_Serif_Thai } from "next/font/google";
import { getLocale } from "next-intl/server";
import { Analytics } from "@vercel/analytics/next";
import { ServiceWorkerRegister } from "@/components/pwa/ServiceWorkerRegister";
import "./globals.css";

const notoSansThai = Noto_Sans_Thai({
  subsets: ["thai", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-noto-thai",
  display: "swap",
});

// Redesign A: เนื้อหาภาษาลาวใช้ sans, หัวเรื่องใช้ serif (ดู globals.css)
const notoSansLao = Noto_Sans_Lao({
  subsets: ["lao"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-noto-lao-sans",
  display: "swap",
});

const notoSerifThai = Noto_Serif_Thai({
  subsets: ["thai", "latin"],
  weight: ["500", "600", "700"],
  variable: "--font-noto-serif-thai",
  display: "swap",
});

const notoSerifLao = Noto_Serif_Lao({
  subsets: ["lao"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-noto-lao",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "ห้องสมุดดิจิทัลเพื่อเผยแพร่งานวิจัยขององค์กร",
    template: "%s | ห้องสมุดดิจิทัลเพื่อเผยแพร่งานวิจัยขององค์กร",
  },
  description:
    "แหล่งรวมงานวิจัยและเอกสาร eBook ขององค์กร ค้นหา อ่าน และดาวน์โหลดงานวิจัยตามสิทธิ์การเข้าถึง",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "ຫ້ອງສະໝຸດ",
  },
  icons: {
    apple: "/icons/apple-touch-icon.png",
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  },
};

// PWA Phase 1 — themeColor ต้องอยู่ใน viewport export แยกต่างหาก ไม่ใช่ใน
// metadata (Next.js 15 deprecate metadata.themeColor แล้ว — ใส่ใน metadata
// จะขึ้น console warning ตอน build/dev แม้ยังทำงานได้ก็ตาม)
export const viewport: Viewport = {
  themeColor: "#0D5C63",
};

/**
 * i18n Phase 0A — root layout ตัวจริงตามข้อบังคับของ Next.js App Router
 * (<html>/<body> เรนเดอร์ได้ที่จุดเดียวในทั้งแอปเท่านั้น) คงไว้ที่นี่เพื่อรองรับ
 * route ที่อยู่นอก app/[locale]/ เช่น app/not-found.tsx และ app/api/* — UI จริง
 * ทั้งหมด (Header, Footer, ThemeProvider, IdleLogout, NextIntlClientProvider)
 * ย้ายไปอยู่ที่ app/[locale]/layout.tsx (nested layout) แล้วทั้งหมด
 *
 * lang ใช้ getLocale() จาก next-intl/server แทนการ hardcode "th" เพื่อให้ถูก
 * ต้องแม้ในหน้าภาษาอังกฤษ/ลาว — next-intl resolve locale จาก request ที่
 * middleware.ts กำหนดไว้แล้วเสมอสำหรับ route ปกติทุกเส้นทาง ส่วน route ที่หลุด
 * จาก [locale] จริงๆ (ไม่ผ่าน intl middleware เลย) จะได้ routing.defaultLocale
 * ("th") เป็นค่าเริ่มต้นอย่างปลอดภัยจาก i18n/request.ts
 */
export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getLocale();

  return (
    <html
      lang={locale}
      className={`${notoSansThai.variable} ${notoSansLao.variable} ${notoSerifThai.variable} ${notoSerifLao.variable}`}
      suppressHydrationWarning
    >
      <body
        className="flex min-h-screen flex-col font-sans antialiased"
        suppressHydrationWarning
      >
        {children}
        <ServiceWorkerRegister />
        <Analytics />
      </body>
    </html>
  );
}
