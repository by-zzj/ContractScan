import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("请输入有效的邮箱地址"),
  password: z.string().min(8, "密码至少需要8个字符").max(128, "密码不能超过128个字符"),
});

export const signupSchema = z
  .object({
    fullName: z.string().trim().min(1, "请输入姓名").max(100, "姓名不能超过100个字符"),
    email: z.string().trim().toLowerCase().email("请输入有效的邮箱地址"),
    password: z
      .string()
      .min(8, "密码至少需要8个字符")
      .max(128, "密码不能超过128个字符")
      .regex(/[A-Z]/, "密码必须包含至少一个大写字母")
      .regex(/[a-z]/, "密码必须包含至少一个小写字母")
      .regex(/[0-9]/, "密码必须包含至少一个数字"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "两次输入的密码不一致",
    path: ["confirmPassword"],
  });

export type LoginInput = z.infer<typeof loginSchema>;
export type SignupInput = z.infer<typeof signupSchema>;
