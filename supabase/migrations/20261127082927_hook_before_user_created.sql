create or replace function public.hook_before_user_created(event jsonb)
returns jsonb
language plpgsql
security definer -- 確保 supabase_auth_admin 執行時有權限讀取 identity schema
set search_path = public, identity
as $$
declare
  user_email text;
  email_exists boolean;
begin
  -- 1. 從 event payload 取出註冊者的 email
  user_email := event->'user'->>'email';

  -- 若沒有 email（例如純手機號碼註冊），直接拒絕或依需求放行
  if user_email is null or user_email = '' then
    return jsonb_build_object(
      'error', jsonb_build_object(
        'http_code', 400,
        'message', '註冊必須提供 Email。'
      )
    );
  end if;

  -- 2. 查詢 identity.users 的 email 欄位是否存在（使用 lower 忽略大小寫差異）
  select exists (
    select 1
    from identity.users
    where lower(email) = lower(user_email)
  ) into email_exists;

  -- 3. 若不存在則拒絕註冊；若要改成「已存在才拒絕」，將 not email_exists 改為 email_exists 即可
  if not email_exists then
    return jsonb_build_object(
      'error', jsonb_build_object(
        'http_code', 403,
        'message', '此 Email 不在允許註冊的名單內。'
      )
    );
  end if;

  -- 4. 驗證通過，允許建立帳號
  return '{}'::jsonb;
end;
$$;

-- Grant access to function to supabase_auth_admin
grant execute on function public.hook_before_user_created to supabase_auth_admin;

-- Grant access to schema to supabase_auth_admin
grant usage on schema public to supabase_auth_admin;

-- Revoke function permissions from authenticated, anon and public
revoke execute on function public.hook_before_user_created from authenticated, anon, public;