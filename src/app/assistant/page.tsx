import type { Metadata } from "next";
import { AssistantChat } from "@/components/ai/assistant-chat";
import { getCurrentSession } from "@/lib/auth/session";
import { isAiConfigured } from "@/lib/ai/client";
import { listConversations } from "@/lib/data/ai";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "AI 智能助手",
  description: "面向创客的 AI 创业助手，提供创业建议、竞品分析、商业计划书与营销文案辅助。",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

export default async function AssistantPage() {
  const configured = isSupabaseConfigured();
  const aiConfigured = isAiConfigured();
  const session = configured ? await getCurrentSession() : null;

  let conversations: Awaited<ReturnType<typeof listConversations>> = [];
  if (configured && session) {
    const supabase = await getSupabaseServerClient();
    if (supabase) {
      try {
        conversations = await listConversations(supabase, session.user.id);
      } catch (error) {
        console.error("[assistant] list conversations failed", error);
      }
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <AssistantChat
        initialConversations={conversations}
        isLoggedIn={Boolean(session)}
        aiConfigured={aiConfigured}
      />
    </div>
  );
}
