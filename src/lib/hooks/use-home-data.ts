"use client";

import { useEffect, useReducer } from "react";

export interface HomePost {
  id: string;
  title: string;
  excerpt: string | null;
  is_featured: boolean;
  like_count: number;
  comment_count: number;
  created_at: string;
  author: { display_name?: string | null; username?: string | null; avatar_url?: string | null } | null;
  category: { name?: string | null } | null;
}

export interface HomeTool {
  id: string;
  name: string;
  slug: string;
  description: string;
  website_url: string;
  logo_url: string | null;
  pricing_type: string;
  price_info: string | null;
  rating: number;
  review_count: number;
  favorite_count: number;
  created_at: string;
  category: { name?: string | null } | null;
  tags?: string[];
  editor_pick?: boolean;
}

export interface HomeProduct {
  id: string;
  name: string;
  slug: string;
  category: string;
  description: string;
  tags: string[];
  logo_url: string | null;
  website_url: string | null;
  is_featured: boolean;
  vote_count: number;
  created_at: string;
  owner: { display_name?: string | null; username?: string | null; avatar_url?: string | null } | null;
}

export interface HomeProject {
  id: string;
  title: string;
  description: string;
  stage: string;
  industry: string;
  budget: string | null;
  cooperation_type: string | null;
  roles: string[];
  status: string;
  applicant_count: number;
  created_at: string;
  owner: { display_name?: string | null; username?: string | null; avatar_url?: string | null } | null;
}

export interface HomeMarketItem {
  id: string;
  kind: "service" | "request";
  title: string;
  description: string;
  category: string;
  price_info?: string | null;
  budget?: string | null;
  status: string;
  created_at: string;
  requester?: { display_name?: string | null; username?: string | null } | null;
  provider?: { display_name?: string | null; username?: string | null } | null;
}

export interface HomeData {
  stats: {
    posts: number;
    tools: number;
    products: number;
    projects: number;
    users: number;
    opportunities: number;
  };
  posts: { latest: HomePost[]; hot: HomePost[] };
  tools: HomeTool[];
  products: HomeProduct[];
  projects: HomeProject[];
  market: HomeMarketItem[];
  categories: { tools: string[]; projects: string[]; market: string[] };
}

/**
 * 首页七个模块共享同一份公开数据，避免每个 section 各自请求 /api/v1/home。
 */
let cachedData: HomeData | null = null;
let cachedLoading = true;
let initialized = false;
const listeners = new Set<() => void>();

function publish() {
  listeners.forEach((listener) => listener());
}

function init() {
  if (initialized) return;
  initialized = true;

  fetch("/api/v1/home", { cache: "no-store" })
    .then((response) => response.json())
    .then((result: { success?: boolean; data?: HomeData }) => {
      cachedData = result.success && result.data ? result.data : null;
    })
    .catch(() => {
      cachedData = null;
    })
    .finally(() => {
      cachedLoading = false;
      publish();
    });
}

export function useHomeData() {
  const [, rerender] = useReducer((value: number) => value + 1, 0);

  useEffect(() => {
    const listener = () => rerender();
    listeners.add(listener);
    init();
    return () => {
      listeners.delete(listener);
    };
  }, []);

  return { data: cachedData, loading: cachedLoading };
}

export function formatNumber(value: number | undefined): string {
  if (!value) return "0";
  return value.toLocaleString("zh-CN");
}

export function displayName(
  owner: { display_name?: string | null; username?: string | null } | null | undefined,
): string {
  return owner?.display_name || owner?.username || "创客";
}

export function initial(name: string): string {
  return name.slice(0, 1).toUpperCase() || "创";
}

export function relativeDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const days = Math.floor((Date.now() - date.getTime()) / 86_400_000);
  if (days <= 0) return "今天";
  if (days < 30) return `${days} 天前`;
  if (days < 365) return `${Math.floor(days / 30)} 个月前`;
  return `${Math.floor(days / 365)} 年前`;
}
