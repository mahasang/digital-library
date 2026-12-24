-- ============================================================================
-- ปิดจุดเสี่ยงที่ Supabase Security Advisor เตือน (ตรวจเมื่อ 21 ธ.ค. 2026)
--
-- ปัญหาหลัก: ฟังก์ชัน SECURITY DEFINER ทุกตัวได้สิทธิ์ EXECUTE กับ PUBLIC/anon/
-- authenticated อัตโนมัติ (ค่าเริ่มต้นของ Postgres + default privileges ของ
-- Supabase) จึงเรียกผ่าน /rest/v1/rpc/<ชื่อ> ได้ด้วย anon key ที่ฝังอยู่ใน
-- เว็บ/แอป — รวมถึงฟังก์ชันภายในของคิวงาน (claim/complete/fail job, lock)
-- และฟังก์ชันที่ไม่มีการตรวจสิทธิ์ในตัว เช่น superadmin_orphaned_storage_objects
-- (คืนชื่อไฟล์ใน Storage ให้ใครก็ได้)
--
-- หลักการ: ตัดสิทธิ์ให้เหลือเท่าที่ "ผู้เรียกจริง" ต้องใช้ ตรวจจากโค้ดทั้งสองที่
-- ที่ใช้ฐานข้อมูลนี้:
--   * เว็บ (repo นี้) — แยกว่าเรียกผ่าน createClient() (anon/authenticated)
--     หรือ createServiceRoleClient() (service_role)
--   * แอป Android (mahasang/digital-library-app) — เรียก RPC ตรงด้วย anon key:
--     get_rating_stats, get_favorites_count, get_comments, get_blog_comments,
--     get_blog_favorites_count, increment_research_views(uuid, uuid),
--     log_reading_history, delete_own_account
--   * RLS policy หลายสิบตัวเรียก user_max_role_rank(uuid) — ต้องคงสิทธิ์
--     anon/authenticated ไว้ ไม่เช่นนั้น query ตารางเหล่านั้นจะ error
--
-- ฟังก์ชันที่ "ตั้งใจ" ให้ anon เรียกได้ต่อ (Advisor จะยังเตือนอยู่ ถือว่ายอมรับ):
--   get_comments, get_blog_comments, get_rating_stats, get_favorites_count,
--   get_blog_favorites_count — ข้อมูลสาธารณะของหน้ารายละเอียด
--   increment_research_views (2 overload), log_research_download — นับสถิติผู้อ่าน
--   ที่ไม่ล็อกอิน
--   log_reading_history, log_blog_reading_history — return เงียบเมื่อไม่ล็อกอิน
--   (หน้าเว็บเรียกให้ทุกคน ถ้าตัดสิทธิ์จะเกิด error log ทุกครั้งที่ guest เปิดหน้า)
--   search_research_document_excerpts — ค้นหาเนื้อหา PDF (ตรวจสิทธิ์ในตัวอยู่แล้ว)
--   user_max_role_rank(uuid) — ใช้ใน RLS policy
--
-- ไม่รวมใน migration นี้ (ดูรายละเอียดใน PR):
--   * ย้าย extension pg_trgm/pg_net ออกจาก schema public — ฟังก์ชันหลายตัวตั้ง
--     search_path = public และเรียก similarity() ตรงๆ การย้ายต้องแก้ทุกตัวพร้อมกัน
--   * Leaked password protection — เปิดได้จาก Dashboard เท่านั้น
--   * คำเตือนด้านประสิทธิภาพ (auth_rls_initplan, multiple_permissive_policies)
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. View research_favorites_count (ERROR: security_definer_view)
--    view นี้รันด้วยสิทธิ์เจ้าของ (postgres) จึงข้าม RLS ของ favorites
--    (policy favorites_select_own) — ไม่มีโค้ดเว็บหรือแอปใช้ view นี้ ยอดรวมสาธารณะ
--    ใช้ RPC get_favorites_count() แทน จึงเปลี่ยนเป็น security_invoker ให้เคารพ RLS
--    ของผู้เรียก และตัดสิทธิ์เขียนที่ไม่มีความหมายกับ view รวมยอด
-- ----------------------------------------------------------------------------
alter view public.research_favorites_count set (security_invoker = true);
revoke insert, update, delete, truncate, references, trigger
  on public.research_favorites_count from anon, authenticated;

-- ----------------------------------------------------------------------------
-- 2. ฟังก์ชันภายในของระบบ — เรียกจาก Service Role client เท่านั้น
--    (คิวงานพื้นหลัง, lock ของ OCR/extraction, งาน cron, rate limit)
--    ตัด PUBLIC ด้วย เพราะ anon/authenticated ได้สิทธิ์ผ่าน PUBLIC อีกทางหนึ่ง
-- ----------------------------------------------------------------------------
do $$
declare
  fn text;
begin
  foreach fn in array array[
    'public.acquire_extraction_lock(uuid, text)',
    'public.acquire_ocr_lock(uuid)',
    'public.cancel_active_jobs_for_entity(text, uuid, text[])',
    'public.check_rate_limit(text, integer, integer)',
    'public.claim_background_jobs(text, integer, text[])',
    'public.claim_background_jobs_with_concurrency(text, text, integer, integer)',
    'public.cleanup_old_rate_limit_events(integer)',
    'public.complete_background_job(uuid)',
    'public.fail_background_job(uuid, text)',
    'public.finalize_job_batch_if_drained(uuid)',
    'public.get_background_job_status_counts()',
    'public.get_queue_health()',
    'public.notify_job_batch_finished(uuid)',
    'public.warn_expiring_access_grants(integer)'
  ]
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', fn);
    execute format('grant execute on function %s to service_role', fn);
  end loop;
end;
$$;

-- ----------------------------------------------------------------------------
-- 3. ฟังก์ชันที่ต้องล็อกอิน — เว็บเรียกผ่าน createClient() ของผู้ใช้ที่ล็อกอินแล้ว
--    (หน้า dashboard/superadmin, ลบบัญชีตัวเอง) ตัดเฉพาะ PUBLIC/anon
--    ฟังก์ชันกลุ่มนี้ตรวจ rank ในตัวอยู่แล้ว ยกเว้น 3 ตัวที่จัดการเพิ่มด้านล่าง
-- ----------------------------------------------------------------------------
do $$
declare
  fn text;
begin
  foreach fn in array array[
    'public.delete_own_account()',
    'public.create_duplicate_detection_rule_version(numeric, numeric, numeric, numeric, numeric, numeric, numeric, numeric)',
    'public.create_job_batch_if_not_exists(text, jsonb, integer, integer, uuid)',
    'public.find_similar_authors_by_name(text, uuid)',
    'public.find_similar_organizations_by_name(text, uuid)',
    'public.find_similar_research_items(uuid)',
    'public.merge_authors(uuid, uuid, text)',
    'public.merge_organizations(uuid, uuid, text)',
    'public.merge_research_items(uuid, uuid, text)',
    'public.notify_category_subscribers_published(uuid)',
    'public.retry_failed_jobs_in_batch(uuid)',
    'public.set_job_batch_status(uuid, text, uuid)',
    'public.superadmin_move_category(uuid, uuid, uuid[])',
    'public.superadmin_orphaned_storage_objects(text)',
    'public.superadmin_reorder_categories(uuid, uuid[])',
    'public.superadmin_reorder_organizations(uuid[])',
    'public.superadmin_storage_usage()',
    'public.superadmin_update_bucket_limit(text, bigint)'
  ]
  loop
    execute format('revoke execute on function %s from public, anon', fn);
    execute format('grant execute on function %s to authenticated, service_role', fn);
  end loop;
end;
$$;

-- ----------------------------------------------------------------------------
-- 4. Trigger function — Postgres ตรวจสิทธิ์ EXECUTE ของ trigger function เฉพาะ
--    ตอน CREATE TRIGGER ไม่ใช่ตอน trigger ทำงาน จึงตัดสิทธิ์ได้โดยไม่กระทบการ
--    insert/update ของผู้ใช้ (เหมือน notify_on_new_blog_post ที่ตั้งไว้แบบนี้อยู่แล้ว)
--    เรียกผ่าน RPC ตรงไม่ได้อยู่แล้ว แต่ตัดเพื่อให้สิทธิ์สะอาดและ Advisor ไม่เตือน
-- ----------------------------------------------------------------------------
do $$
declare
  fn text;
begin
  foreach fn in array array[
    'public.assign_next_sort_order()',
    'public.close_access_on_scan_failure()',
    'public.handle_new_user()',
    'public.log_research_status_change()',
    'public.notify_access_grant_revoked()',
    'public.notify_access_request_status_change()',
    'public.notify_on_new_comment()',
    'public.notify_on_new_research()',
    'public.notify_staff_new_access_request()',
    'public.prevent_category_cycle()',
    'public.prevent_last_super_admin_removal()',
    'public.prevent_organization_cycle()',
    'public.prevent_publish_unscanned_file()',
    'public.protect_superadmin_settings_columns()',
    'public.protect_superadmin_sort_order()'
  ]
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', fn);
  end loop;
end;
$$;

-- ----------------------------------------------------------------------------
-- 5. superadmin_orphaned_storage_objects() ไม่มีการตรวจสิทธิ์ในตัว — สมาชิกทั่วไป
--    ที่ล็อกอินแล้วเรียก RPC ตรงแล้วได้รายชื่อไฟล์ใน bucket ส่วนตัวไปได้
--    เพิ่ม guard rank >= 50 (Super Admin) แบบเดียวกับ superadmin_update_bucket_limit
--    ตัวเนื้อคำสั่งคัดลอกจากฐานข้อมูลจริง ไม่เปลี่ยนผลลัพธ์สำหรับ Super Admin
-- ----------------------------------------------------------------------------
create or replace function public.superadmin_orphaned_storage_objects(p_bucket_id text)
returns table (name text, size_bytes bigint, created_at timestamptz)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if public.user_max_role_rank() < 50 then
    raise exception 'ต้องมีสิทธิ์ Super Admin จึงจะดูไฟล์ที่ไม่มีการอ้างอิงได้'
      using errcode = 'P0001';
  end if;

  if p_bucket_id = 'research-documents' then
    return query
      select o.name, coalesce((o.metadata->>'size')::bigint, 0), o.created_at
      from storage.objects o
      where o.bucket_id = p_bucket_id
        and o.name not in (
          select pdf_file from public.research_items where pdf_file is not null
        );
  elsif p_bucket_id = 'submission-attachments' then
    return query
      select o.name, coalesce((o.metadata->>'size')::bigint, 0), o.created_at
      from storage.objects o
      where o.bucket_id = p_bucket_id
        and o.name not in (
          select attachment_file from public.research_items where attachment_file is not null
        );
  elsif p_bucket_id = 'research-covers' then
    return query
      select o.name, coalesce((o.metadata->>'size')::bigint, 0), o.created_at
      from storage.objects o
      where o.bucket_id = p_bucket_id
        and not exists (
          select 1 from public.research_items ri
          where ri.cover_image is not null and ri.cover_image like '%' || o.name
        );
  end if;
end;
$$;

-- ----------------------------------------------------------------------------
-- 6. increment_research_views(uuid, uuid) รับ p_user_id จาก client ตรงๆ — ใครก็ได้
--    บันทึก view log ในชื่อผู้ใช้คนอื่นได้ เปลี่ยนให้ใช้ auth.uid() ของผู้เรียกจริง
--    (เว็บและแอปส่ง id ของตัวเองอยู่แล้ว จึงได้ค่าเดิม) ยอมรับ p_user_id เฉพาะเมื่อ
--    เรียกด้วย service_role — CREATE OR REPLACE คงสิทธิ์ EXECUTE เดิมไว้
-- ----------------------------------------------------------------------------
create or replace function public.increment_research_views(p_research_id uuid, p_user_id uuid default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  -- เพิ่ม counter
  update public.research_items
  set views = views + 1
  where id = p_research_id and status = 'published';

  -- บันทึก log
  if found then
    insert into public.research_view_logs(research_id, user_id)
    values (
      p_research_id,
      coalesce(auth.uid(), case when auth.role() = 'service_role' then p_user_id end)
    );
  end if;
end;
$$;

-- ----------------------------------------------------------------------------
-- 7. ตั้ง search_path แบบคงที่ (WARN: function_search_path_mutable)
--    กันการ hijack ชื่อ object ผ่าน search_path ของผู้เรียก — ทุกตัวอ้างแค่ตาราง/
--    ฟังก์ชันใน public, pg_catalog และ net.http_post (ระบุ schema เต็มอยู่แล้ว)
--    pg_temp ไว้ท้ายสุดเพื่อไม่ให้ temp object บังชื่อจริง
-- ----------------------------------------------------------------------------
alter function public.set_updated_at() set search_path = public, pg_temp;
alter function public.authors_set_normalized_name() set search_path = public, pg_temp;
alter function public.organizations_set_normalized_name() set search_path = public, pg_temp;
alter function public.research_items_set_normalized_title() set search_path = public, pg_temp;
alter function public.normalize_text_for_matching(text) set search_path = public, pg_temp;
alter function public.normalize_person_name(text) set search_path = public, pg_temp;
alter function public.expire_stale_access_requests() set search_path = public, pg_temp;
alter function public.expire_stale_access_grants() set search_path = public, pg_temp;
alter function public.set_published_at() set search_path = public, pg_temp;
alter function public.set_blog_posts_updated_at() set search_path = public, pg_temp;
alter function public.notify_on_new_comment() set search_path = public, pg_temp;
alter function public.notify_on_new_research() set search_path = public, pg_temp;
