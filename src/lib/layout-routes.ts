/**
 * 路由布局判定：只有「浏览/信息流」类页面使用左中右三栏外壳。
 * 认证、结算、个人中心、管理后台、条款与各类编辑器保留原有全宽布局。
 */

const FEED_SECTIONS = new Set(["community", "tools", "products", "projects", "market", "requests"]);
const EDITOR_ROUTES = new Set(["create", "submit", "new", "edit"]);

export function usesThreeColumnShell(pathname: string): boolean {
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length === 0) return true;

  const top = segments[0] ?? "";
  const second = segments[1] ?? "";
  if (top === "search" || top === "assistant" || top === "u" || top === "creators") return true;
  if (!FEED_SECTIONS.has(top)) return false;
  if (segments.length === 1) return true;

  // /community/[id] 属于信息流详情；/community/create、/community/[id]/edit 属于编辑器。
  return segments.length === 2 && !EDITOR_ROUTES.has(second);
}

const TITLES: Record<string, string> = {
  community: "创业社区",
  tools: "AI 工具",
  products: "产品发布",
  projects: "项目合作",
  market: "商业市场",
  requests: "商业需求",
  search: "全站搜索",
  assistant: "AI 助手",
  u: "创客主页",
  creators: "优秀创作者",
};

export function shellTitle(pathname: string): string {
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length === 0) return "首页";
  return TITLES[segments[0] ?? ""] ?? "GEEKFORGE";
}
