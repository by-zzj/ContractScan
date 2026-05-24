import { createBrowserClient } from "@supabase/ssr";

export function createClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    throw new Error(
      "缺少 Supabase 环境变量。请复制 .env.local.example 为 .env.local 并填入你的 Supabase 项目凭据。",
    );
  }

  return createBrowserClient(url, key);
}
