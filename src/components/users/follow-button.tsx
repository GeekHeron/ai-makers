"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Check, Loader2, UserPlus } from "lucide-react";
import { useToast } from "@/components/ui/toast-provider";
import { cn } from "@/lib/utils";

interface FollowButtonProps {
  targetId: string;
  username: string;
  initialFollowing: boolean;
  initialFollowers: number;
  isLoggedIn: boolean;
  showCount?: boolean;
}

export function FollowButton({ targetId, username, initialFollowing, initialFollowers, isLoggedIn, showCount = true }: FollowButtonProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [following, setFollowing] = useState(initialFollowing);
  const [followers, setFollowers] = useState(initialFollowers);
  const [loading, setLoading] = useState(false);

  if (!isLoggedIn) {
    return (
      <Link href={`/login?next=${encodeURIComponent(`/u/${username}`)}`} className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700">
        <UserPlus className="h-4 w-4" /> 登录后关注
      </Link>
    );
  }

  async function toggle() {
    setLoading(true);
    try {
      const response = await fetch(`/api/v1/users/${targetId}/follow`, { method: following ? "DELETE" : "POST" });
      const result = (await response.json()) as { success: boolean; data?: { followers: number }; error?: { message: string } };
      if (!response.ok || !result.success) throw new Error(result.error?.message || "操作失败");
      setFollowing(!following);
      setFollowers(result.data?.followers ?? followers + (following ? -1 : 1));
      toast(following ? "已取消关注" : "关注成功");
      router.refresh();
    } catch (error) {
      toast(error instanceof Error ? error.message : "操作失败", "info");
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={loading}
      className={cn(
        "inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:opacity-60",
        following ? "border border-slate-200 bg-white text-ink-700 hover:border-brand-300 hover:text-brand-700" : "bg-brand-600 text-white hover:bg-brand-700",
      )}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : following ? <Check className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
      {following ? "已关注" : "关注"}
      {showCount ? <span className="opacity-70">· {followers}</span> : null}
    </button>
  );
}
