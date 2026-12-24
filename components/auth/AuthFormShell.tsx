import type { ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import { BookOpen } from "lucide-react";
import { getTranslations } from "next-intl/server";
import Container from "@/components/ui/Container";

export default async function AuthFormShell({
  title,
  description,
  children,
  footer,
}: {
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const t = await getTranslations("authFormShell");
  return (
    // Redesign A — แถบสีหลักพร้อมหัวเรื่อง serif ด้านบน ฟอร์มอยู่ในแผ่นขาวขอบบนสีทองซ้อนขึ้นมา
    <div className="flex min-h-[calc(100vh-4rem)] flex-col bg-surface-muted">
      <div className="bg-brand-600 text-white">
        <Container className="flex max-w-md flex-col items-center pb-14 pt-10 text-center">
          <Link
            href="/"
            aria-label={t("backToHome")}
            className="flex h-12 w-12 items-center justify-center border-b-2 border-gilt bg-white/10"
          >
            <BookOpen className="h-6 w-6 text-white" />
          </Link>
          <h1 className="mt-5 text-2xl font-semibold sm:text-3xl">{title}</h1>
          <p className="mt-2 text-sm text-brand-100">{description}</p>
        </Container>
      </div>

      <Container className="-mt-8 max-w-md pb-12">
        <div className="border-t-4 border-gilt bg-surface p-6 shadow-elevated-md sm:p-8">{children}</div>
        {footer && <div className="mt-6 text-center text-sm text-gray-600">{footer}</div>}
      </Container>
    </div>
  );
}
