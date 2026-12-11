import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";
export const metadata: Metadata = { title: "登录", description: "登录 GEEKFORGE 苍鹭创客空间。" , robots: { index: false, follow: false } };
export default function LoginPage() { return <AuthForm mode="login" />; }
