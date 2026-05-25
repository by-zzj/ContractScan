import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { profiles } from "@/lib/db/schema";
import { createClient } from "@/lib/supabase/server";
import { withErrorHandler } from "@/lib/api/route-handler";
import { unauthorized, validationError } from "@/lib/errors";
import { z } from "zod";
import { eq } from "drizzle-orm";

const updateProfileSchema = z.object({
  fullName: z.string().trim().min(1, "请输入姓名").max(100, "姓名不能超过100个字符"),
  language: z.enum(["zh-CN", "en-US"]).optional(),
});

export const GET = withErrorHandler(async () => {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw unauthorized();

  const [profile] = await db
    .select()
    .from(profiles)
    .where(eq(profiles.id, user.id))
    .limit(1);

  if (profile) {
    return NextResponse.json({ data: profile });
  }

  const [created] = await db
    .insert(profiles)
    .values({
      id: user.id,
      fullName: user.user_metadata?.full_name || user.email?.split("@")[0] || "用户",
    })
    .returning();

  return NextResponse.json({ data: created });
});

export const PUT = withErrorHandler(async (request: NextRequest) => {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw unauthorized();

  const body = await request.json();
  const parsed = updateProfileSchema.safeParse(body);
  if (!parsed.success) {
    throw validationError(
      parsed.error.issues.map((i) => ({
        field: i.path.join("."),
        message: i.message,
        code: i.code,
      })),
    );
  }

  // Check if profile exists
  const [existing] = await db
    .select({ id: profiles.id })
    .from(profiles)
    .where(eq(profiles.id, user.id))
    .limit(1);

  if (existing) {
    const [updated] = await db
      .update(profiles)
      .set(parsed.data)
      .where(eq(profiles.id, user.id))
      .returning();
    return NextResponse.json({ data: updated });
  }

  const [created] = await db
    .insert(profiles)
    .values({
      id: user.id,
      fullName: parsed.data.fullName,
      language: parsed.data.language,
    })
    .returning();

  return NextResponse.json({ data: created });
});
