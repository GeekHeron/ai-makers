import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";
export const metadata: Metadata = { title: "找回密码", description: "找回 GEEKFORGE 账号密码。" , robots: { index: false, follow: false } };
export default function ForgotPasswordPage() { return <AuthForm mode="forgot" />; }
