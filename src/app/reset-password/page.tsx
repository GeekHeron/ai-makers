import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";
export const metadata: Metadata = { title: "重置密码", description: "重置 GEEKFORGE 账号密码。" , robots: { index: false, follow: false } };
export default function ResetPasswordPage() { return <AuthForm mode="reset" />; }
