export const dynamic = "force-dynamic";
import Image from "next/image";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { Link, redirect } from "@/i18n/navigation";
import { BookOpenText } from "lucide-react";
import Container from "@/components/ui/Container";
import { LinkButton } from "@/components/ui/Button";
import AccessBadge from "@/components/research/AccessBadge";
import CategoryCover from "@/components/research/CategoryCover";
import DownloadButton from "@/components/research/DownloadButton";
import FavoriteButton from "@/components/research/FavoriteButton";
import CitationButton from "@/components/research/CitationButton";
import ShareButton from "@/components/research/ShareButton";
import ResearchGrid from "@/components/research/ResearchGrid";
import { hasRealCoverImage } from "@/lib/categoryCover";
import { getCategoryName } from "@/lib/categoryName";
import {
  getResearchById,
  getRelatedResearch,
  getMergedRedirectSlug,
} from "@/lib/data/research.server";
import { getCategories, getCategoryById } from "@/lib/data/categories.server";
import { canDownload, canReadOnline } from "@/lib/labels";
import { getSessionUser } from "@/lib/supabase/session";
import { isResearchFavorited } from "@/lib/data/favorites.server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getMyActiveGrantsBySlug } from "@/lib/data/access-grants.server";
import { getMyLatestRequestForItem } from "@/lib/data/access-requests.server";
import AccessRequestButton from "@/components/research/AccessRequestButton";
import BibliographicInfo from "@/components/research/BibliographicInfo";
import RatingSection from "@/components/research/RatingSection";
import { intlLocale } from "@/lib/formatDate";
import CommentSection from "@/components/research/CommentSection";
import {
  getRatingStatsAction,
  getMyRatingAction,
  getCommentsAction,
} from "./actions";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}): Promise<Metadata> {
  const { locale, id } = await params;
  const item = await getResearchById(id);
  if (!item) {
    const t = await getTranslations({ locale, namespace: "research.detail" });
    return { title: t("notFoundTitle") };
  }
  return {
    title: item.titleTh,
    description: item.abstract.slice(0, 150),
  };
}

export default async function ResearchDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const locale = await getLocale();
  const item = await getResearchById(id);
  if (!item || item.status !== "published") {
    // งานวิจัยนี้อาจถูกรวม (merge) เข้ากับรายการอื่นไปแล้ว — redirect ไปยัง
    // รายการหลักแทนการแสดง 404 เฉยๆ ถ้าเป็นกรณีนี้จริง
    const redirectSlug = await getMergedRedirectSlug(id);
    if (redirectSlug) return redirect({ href: `/research/${redirectSlug}`, locale });
    notFound();
  }

  // category/related ขึ้นกับ item เท่านั้น ส่วน user (session) ไม่ขึ้นกับ item
  // เลย — ทั้งสามไม่พึ่งผลของกันและกัน จึงยิงพร้อมกันได้ (Phase 3 — parallel
  // data fetching) ratingStats/myRating/comments ก็เช่นกัน ขึ้นกับ item.id
  // เท่านั้น (getMyRatingAction ดึง user เองภายในฟังก์ชัน ไม่ต้องรอ user
  // ตัวแปรนี้ก่อน) จึงยิงรวมชุดเดียวกันได้เลย
  const [category, categories, related, user, ratingStats, myRating, comments] = await Promise.all([
    getCategoryById(item.categoryId),
    getCategories(),
    getRelatedResearch(item),
    getSessionUser(),
    getRatingStatsAction(item.id),
    getMyRatingAction(item.id),
    getCommentsAction(item.id),
  ]);

  // grants = สิทธิ์เสริมจากระบบขอสิทธิ์เข้าถึงเอกสาร (ช่วงที่ 18) — OR เข้ากับ
  // canReadOnline/canDownload(access_level) เดิมเสมอ ไม่เคยแทนที่ค่าเดิม เอกสาร
  // public ที่ทุกคนอ่าน/ดาวน์โหลดได้อยู่แล้วจึงไม่มีวันแสดงปุ่มขอสิทธิ์เพิ่ม
  //
  // initialFavorited และ grants ต่างก็ขึ้นกับ user + item.id เท่านั้น ไม่ขึ้นกับ
  // กันเอง จึงยิงพร้อมกันได้เช่นกัน (เงื่อนไข guard ของแต่ละตัวยังคงเดิมทุก
  // ประการ — initialFavorited เช็คแค่ user, grants เช็ค isSupabaseConfigured()
  // && user เหมือนโค้ดเดิม)
  const [initialFavorited, grants] = await Promise.all([
    user ? isResearchFavorited(user.id, item.id) : Promise.resolve(false),
    isSupabaseConfigured() && user
      ? getMyActiveGrantsBySlug(item.id)
      : Promise.resolve({ read: false, download: false }),
  ]);
  const readable = canReadOnline(item.accessLevel) || grants.read;
  const downloadable = canDownload(item.accessLevel) || grants.download;

  const [latestReadRequest, latestDownloadRequest] =
    isSupabaseConfigured() && user
      ? await Promise.all([
          !readable ? getMyLatestRequestForItem(item.id, "read") : Promise.resolve(null),
          !downloadable ? getMyLatestRequestForItem(item.id, "download") : Promise.resolve(null),
        ])
      : [null, null];

  const t = await getTranslations("research.detail");
  const tAccessDescriptions = await getTranslations("accessLevels.descriptions");
  const dateLocale = intlLocale(locale);

  return (
    <section className="py-8 sm:py-12">
      <Container>
        <nav aria-label={t("breadcrumbLabel")} className="mb-6 flex flex-wrap items-center gap-1 text-xs text-gray-500">
          <Link href="/" className="hover:text-accent">
            {t("breadcrumbHome")}
          </Link>
          <span>/</span>
          <Link href="/research" className="hover:text-accent">
            {t("breadcrumbResearch")}
          </Link>
          {category && (
            <>
              <span>/</span>
              <Link
                href={`/research?category=${category.id}`}
                className="hover:text-accent"
              >
                {getCategoryName(category, locale)}
              </Link>
            </>
          )}
        </nav>

        {/* Redesign A — บัตรรายการห้องสมุด: เนื้อหาหลักซ้าย, ปกและข้อมูลบรรณานุกรมขวา
            (บนมือถือ ปกและข้อมูลอยู่ใต้ปุ่มอ่าน เพื่อให้ปุ่มหลักอยู่ในจอแรก) */}
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1fr_300px] lg:gap-14">
          <article className="flex min-w-0 flex-col gap-8">
            <header>
              <p className="text-sm font-semibold text-gilt-ink">
                {category ? `${getCategoryName(category, locale)} · ` : ""}
                {item.year}
              </p>
              <h1 className="mt-2 text-h1 font-semibold leading-snug text-gray-900 sm:text-[2.25rem]">
                {item.titleTh}
              </h1>
              {item.titleEn && (
                <p className="mt-1 font-serif text-base italic text-gray-500">{item.titleEn}</p>
              )}
              {item.researchers.length > 0 && (
                <p className="mt-3 text-sm text-gray-700">
                  {item.researchers.map((r, index) => (
                    <span key={r.name}>
                      {index > 0 && ", "}
                      {r.authorId ? (
                        <Link href={`/authors/${r.authorId}`} className="font-medium text-accent-ink hover:underline">
                          {r.name}
                        </Link>
                      ) : (
                        r.name
                      )}
                    </span>
                  ))}
                </p>
              )}

              <div className="mt-6 flex flex-wrap items-start gap-3">
                {/* Action หลัก: อ่านออนไลน์ หรือขอสิทธิ์อ่าน (ถ้ายังไม่มีสิทธิ์) */}
                {readable ? (
                  <LinkButton href={`/research/${item.id}/read`} variant="primary" size="lg" className="w-full sm:w-auto">
                    <BookOpenText className="h-4 w-4" />
                    {t("readOnline")}
                  </LinkButton>
                ) : (
                  <AccessRequestButton
                    researchSlug={item.id}
                    requestType="read"
                    isLoggedIn={Boolean(user)}
                    latestStatus={latestReadRequest?.status ?? null}
                    variant="primary"
                  />
                )}

                {/* Action รอง: ดาวน์โหลด หรือขอสิทธิ์ดาวน์โหลด (ถ้ายังไม่มีสิทธิ์) */}
                {downloadable ? (
                  <DownloadButton
                    accessLevel={item.accessLevel}
                    pdfFile={item.pdfFile}
                    fileName={`${item.id}.pdf`}
                    researchSlug={item.id}
                    hasDownloadGrant={grants.download}
                  />
                ) : (
                  <AccessRequestButton
                    researchSlug={item.id}
                    requestType="download"
                    isLoggedIn={Boolean(user)}
                    latestStatus={latestDownloadRequest?.status ?? null}
                  />
                )}
              </div>

              {/* รายการโปรด / อ้างอิง / แชร์ ไม่ผูกกับสิทธิ์การเข้าถึงเอกสาร จึงแสดงเสมอ */}
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <FavoriteButton
                  researchSlug={item.id}
                  initialFavorited={initialFavorited}
                  isLoggedIn={Boolean(user)}
                  variant="compact"
                />
                <CitationButton item={item} />
                <ShareButton title={item.titleTh} />
              </div>
            </header>

            {item.abstract && (
              <section>
                <h2 className="border-t border-ink pt-4 text-h2 font-semibold text-gray-900">{t("abstractTitle")}</h2>
                <p className="mt-3 max-w-prose text-base leading-relaxed text-gray-700">{item.abstract}</p>
              </section>
            )}

            {item.keywords.length > 0 && (
              <section>
                <h2 className="border-t border-ink pt-4 text-h2 font-semibold text-gray-900">{t("keywordsTitle")}</h2>
                <div className="mt-3 flex flex-wrap gap-2">
                  {item.keywords.map((kw) => (
                    <Link
                      key={kw}
                      href={`/research?q=${encodeURIComponent(kw)}`}
                      className="rounded-full bg-accent-soft px-3 py-1 text-sm text-accent-ink hover:bg-accent-soft-hover"
                    >
                      #{kw}
                    </Link>
                  ))}
                </div>
              </section>
            )}

            <BibliographicInfo
              publisher={item.publisher}
              language={item.language}
              license={item.license}
              licenseUrl={item.licenseUrl}
              sourceUrl={item.sourceUrl}
              locale={locale}
            />
          </article>

          <aside className="flex flex-col gap-6">
            <div className="relative aspect-[3/4] w-full max-w-[300px] overflow-hidden border border-gray-200 bg-gray-100">
              {hasRealCoverImage(item.coverImage) ? (
                <Image
                  src={item.coverImage}
                  alt={t("coverAlt", { title: item.titleTh })}
                  fill
                  sizes="(max-width: 1024px) 80vw, 300px"
                  className="object-cover"
                  priority
                />
              ) : (
                <CategoryCover
                  category={category}
                  title={item.titleTh}
                  author={item.researchers.map((r) => r.name).join(", ")}
                  year={item.year}
                />
              )}
            </div>

            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2.5 border-t border-ink pt-4 text-sm">
              {item.organization && (
                <>
                  <dt className="text-gray-500">{t("organizationLabel")}</dt>
                  <dd className="text-gray-900">{item.organization}</dd>
                </>
              )}
              <dt className="text-gray-500">{t("statYear")}</dt>
              <dd className="text-gray-900">{item.year}</dd>
              {item.pageCount > 0 && (
                <>
                  <dt className="text-gray-500">{t("statPages")}</dt>
                  <dd className="text-gray-900">{item.pageCount} {t("pagesUnit")}</dd>
                </>
              )}
              <dt className="text-gray-500">{t("statViews")}</dt>
              <dd className="tabular-nums text-gray-900">{item.views.toLocaleString(dateLocale)}</dd>
              <dt className="text-gray-500">{t("statDownloads")}</dt>
              <dd className="tabular-nums text-gray-900">{item.downloads.toLocaleString(dateLocale)}</dd>
            </dl>

            <div className="border-t border-gray-200 pt-4 text-sm">
              <p className="flex items-center gap-2 font-semibold text-gray-900">
                {t("accessTitle")} <AccessBadge accessLevel={item.accessLevel} />
              </p>
              <p className="mt-1.5 text-gray-600">{tAccessDescriptions(item.accessLevel)}</p>
            </div>
          </aside>
        </div>

        <div className="mt-10 flex flex-col gap-6">
          <RatingSection
            researchId={item.id}
            avgScore={ratingStats.avgScore}
            ratingCount={ratingStats.ratingCount}
            myRating={myRating}
            isLoggedIn={!!user}
          />
          <CommentSection
            researchId={item.id}
            initialComments={comments}
            isLoggedIn={!!user}
          />
        </div>

        {related.length > 0 && (
          <div className="mt-14 border-t border-gray-100 pt-10">
            <h2 className="mb-4 text-h2 font-semibold text-gray-900">
              {t("relatedTitle")}
            </h2>
            <ResearchGrid items={related} categories={categories} />
          </div>
        )}
      </Container>
    </section>
  );
}
