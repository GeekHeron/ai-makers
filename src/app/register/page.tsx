import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";
export const metadata: Metadata = { title: "注册", description: "注册 GEEKFORGE 苍鹭创客空间账号。" , robots: { index: false, follow: false } };
export default function RegisterPage() { return <AuthForm mode="register" />; }
