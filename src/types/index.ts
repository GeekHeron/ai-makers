export type UserRole = "member" | "verified" | "moderator" | "admin";

export interface Profile {
  id: string;
  username: string;
  display_name: string;
  avatar_url: string | null;
  bio: string | null;
  role: UserRole;
  is_verified: boolean;
  is_banned: boolean;
  skills?: string[];
  created_at: string;
  updated_at: string;
}

export interface UserStats {
  posts: number;
  products: number;
  projects: number;
  favorites: number;
  notifications: number;
  followers: number;
  following: number;
}

export type ModuleKey = "community" | "tools" | "products" | "projects" | "market" | "assistant";

export interface FeatureModule {
  key: ModuleKey;
  title: string;
  description: string;
  href: string;
  icon: string;
  tint: string;
  stat: string;
}

export interface AiTool {
  slug: string;
  name: string;
  description: string;
  category: string;
  price: "免费" | "免费增值" | "付费";
  website: string;
  mark: string;
  color: string;
  favorites: number;
  featured?: boolean;
}

export interface Product {
  slug: string;
  name: string;
  description: string;
  category: string;
  author: string;
  authorInitial: string;
  cover: string;
  votes: number;
  tags: string[];
}

export interface Post {
  id: string;
  title: string;
  excerpt: string;
  category: string;
  author: string;
  authorInitial: string;
  time: string;
  likes: number;
  comments: number;
  featured?: boolean;
}

export type ModerationStatus = "pending" | "approved" | "rejected" | "suspended";

export interface PostAuthor {
  id: string;
  username: string;
  display_name: string;
  avatar_url: string | null;
  is_verified: boolean;
}

export interface PostCategoryRef {
  id: string;
  name: string;
  slug: string;
}

export interface CommunityPost {
  id: string;
  title: string;
  excerpt: string | null;
  content: string;
  cover_url: string | null;
  status: ModerationStatus;
  is_featured: boolean;
  view_count: number;
  like_count: number;
  comment_count: number;
  bookmark_count: number;
  created_at: string;
  updated_at: string;
  author_id: string;
  author: PostAuthor | null;
  category: PostCategoryRef | null;
  tags: PostCategoryRef[];
  liked_by_me: boolean;
  bookmarked_by_me: boolean;
}

export interface PostComment {
  id: string;
  post_id: string;
  author_id: string;
  parent_id: string | null;
  content: string;
  is_deleted: boolean;
  created_at: string;
  author: PostAuthor | null;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface PostListOptions {
  q?: string;
  category?: string;
  tag?: string;
  sort?: "latest" | "hot" | "featured";
  page?: number;
  pageSize?: number;
  viewerId?: string | null;
}

export interface Project {
  id: string;
  title: string;
  description: string;
  stage: string;
  budget: string;
  roles: string[];
  industry: string;
  owner: string;
  ownerInitial: string;
}

export interface MarketItem {
  id: string;
  title: string;
  description: string;
  type: "服务" | "需求";
  category: string;
  price: string;
  company: string;
  location: string;
}

export interface SearchItem {
  type: "帖子" | "AI 工具" | "AI 产品" | "创业项目" | "商业服务" | "商业需求" | "用户";
  title: string;
  description: string;
  href: string;
  category: string;
}

// ---- 第五阶段：AI 工具与产品富类型（与数据库字段对应）----

export type PricingType = "free" | "freemium" | "paid";

export interface ToolCategoryRef {
  id: string;
  name: string;
  slug: string;
  /** 0007 迁移后可用；未迁移时为 undefined。 */
  parent_id?: string | null;
  sort_order?: number;
}

export interface ToolSubmitter {
  id: string;
  display_name: string;
  username: string;
  avatar_url: string | null;
}

export interface AiToolDetail {
  id: string;
  name: string;
  slug: string;
  description: string;
  website_url: string;
  logo_url: string | null;
  pricing_type: PricingType;
  price_info: string | null;
  rating: number;
  review_count: number;
  favorite_count: number;
  status: ModerationStatus;
  submitted_by: string | null;
  created_at: string;
  updated_at: string;
  category: ToolCategoryRef | null;
  submitter: ToolSubmitter | null;
  favorited_by_me: boolean;
  /** 以下字段来自 0007 迁移；未迁移时读取不到，UI 统一显示「待补充」。 */
  tags?: string[];
  use_cases?: string[];
  pros?: string[];
  cons?: string[];
  tutorial?: string | null;
  editor_pick?: boolean;
}

export interface ToolReview {
  id: string;
  tool_id: string;
  user_id: string;
  rating: number;
  content: string;
  created_at: string;
  author: PostAuthor | null;
}

export interface ToolListOptions {
  q?: string;
  category?: string;
  tag?: string;
  editorPick?: boolean;
  pricing?: PricingType;
  sort?: "latest" | "popular" | "rating" | "editor";
  page?: number;
  pageSize?: number;
  viewerId?: string | null;
}

export interface ProductAuthor {
  id: string;
  username: string;
  display_name: string;
  avatar_url: string | null;
  is_verified: boolean;
  bio?: string | null;
}

export interface ProductDetail {
  id: string;
  name: string;
  slug: string;
  category: string;
  description: string;
  content: string | null;
  logo_url: string | null;
  cover_url: string | null;
  website_url: string | null;
  video_url: string | null;
  tags: string[];
  status: ModerationStatus;
  is_featured: boolean;
  view_count: number;
  vote_count: number;
  comment_count: number;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
  owner_id: string;
  owner: ProductAuthor | null;
  voted_by_me: boolean;
  /** 以下字段来自 0008 迁移；未迁移时为空/0，UI 显示待补充。 */
  screenshots?: string[];
  features?: string[];
  use_cases?: string[];
  favorite_count?: number;
  favorited_by_me?: boolean;
}

export interface ProductUpdate {
  id: string;
  product_id: string;
  version: string | null;
  title: string;
  content: string;
  created_at: string;
}

export interface ProductComment {
  id: string;
  product_id: string;
  author_id: string;
  parent_id: string | null;
  content: string;
  is_deleted: boolean;
  created_at: string;
  author: ProductAuthor | null;
}

export interface ProductListOptions {
  q?: string;
  category?: string;
  sort?: "latest" | "popular" | "featured";
  page?: number;
  pageSize?: number;
  viewerId?: string | null;
}

// ---- 第六阶段：项目合作与商业市场富类型（与数据库字段对应）----

export type ProjectStage = "idea" | "prototype" | "pilot" | "growth";
export type ApplicationStatus = "pending" | "accepted" | "rejected";

export interface ProjectOwner {
  id: string;
  username: string;
  display_name: string;
  avatar_url: string | null;
  is_verified: boolean;
}

export interface ProjectDetail {
  id: string;
  title: string;
  description: string;
  stage: ProjectStage;
  industry: string;
  budget: string | null;
  cooperation_type: string | null;
  roles: string[];
  status: ModerationStatus;
  applicant_count: number;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
  owner_id: string;
  owner: ProjectOwner | null;
  applied_by_me: boolean;
  is_owner: boolean;
  /** 0009 迁移后可用，公开字段，不含联系方式。 */
  tech_requirements?: string[];
  collaboration_status?: string;
}

export interface ProjectApplicant {
  id: string;
  username: string;
  display_name: string;
  avatar_url: string | null;
}

export interface ProjectApplication {
  id: string;
  project_id: string;
  applicant_id: string;
  message: string;
  status: ApplicationStatus;
  created_at: string;
  updated_at: string;
  applicant: ProjectApplicant | null;
  project?: { id: string; title: string; owner_id: string } | null;
}

export interface ProjectListOptions {
  q?: string;
  stage?: ProjectStage;
  industry?: string;
  sort?: "latest" | "popular";
  page?: number;
  pageSize?: number;
  viewerId?: string | null;
}

export interface ServiceDetail {
  id: string;
  title: string;
  category: string;
  description: string;
  price_info: string | null;
  price_cents: number | null;
  status: ModerationStatus;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
  provider_id: string;
  provider: ProjectOwner | null;
  is_owner: boolean;
}

export interface MarketRequestDetail {
  id: string;
  title: string;
  category: string;
  description: string;
  budget: string | null;
  status: ModerationStatus;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
  user_id: string;
  requester: ProjectOwner | null;
  is_owner: boolean;
  /** 0009 迁移后可用，公开字段，不含联系方式。 */
  tech_requirements?: string[];
  project_duration?: string | null;
  collaboration_status?: string;
  completion_status?: string;
}

export interface RequestApplication {
  id: string;
  request_id: string;
  applicant_id: string;
  message: string;
  status: "pending" | "accepted" | "rejected";
  created_at: string;
  updated_at: string;
  applicant: { id: string; username: string; display_name: string; avatar_url: string | null } | null;
  applied_by_me?: boolean;
}

/** 仅通过授权接口返回，绝不进入公开查询。 */
export interface UserContact {
  email: string | null;
  phone: string | null;
  wechat: string | null;
}

export interface MarketListOptions {
  q?: string;
  category?: string;
  sort?: "latest" | "popular";
  page?: number;
  pageSize?: number;
  viewerId?: string | null;
}

// ---- 第八阶段：管理后台类型 ----

export type ContentKind = "post" | "tool" | "product" | "project" | "service" | "request";
export type ReportStatus = "pending" | "resolved" | "rejected";
export type ReportReason = "spam" | "abuse" | "illegal" | "copyright" | "fraud" | "other";

/** 管理后台统一审核项：各内容表字段映射到同一结构。 */
export interface AdminContentItem {
  id: string;
  kind: ContentKind;
  title: string;
  summary: string;
  authorName: string;
  status: ModerationStatus;
  createdAt: string;
  href: string;
}

export interface AdminUserItem {
  id: string;
  username: string;
  display_name: string;
  avatar_url: string | null;
  role: UserRole;
  is_verified: boolean;
  is_banned: boolean;
  created_at: string;
  postCount: number;
}

export interface AdminReport {
  id: string;
  reporter_id: string;
  reporter_name: string | null;
  target_type: string;
  target_id: string;
  reason: ReportReason;
  detail: string | null;
  status: ReportStatus;
  handled_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface AdminAuditLog {
  id: string;
  actor_id: string | null;
  actor_name: string | null;
  action: string;
  target_type: string | null;
  target_id: string | null;
  detail: Record<string, unknown>;
  created_at: string;
}

export interface AdminOverview {
  users: number;
  pendingContent: number;
  pendingContentByKind: Record<ContentKind, number>;
  pendingReports: number;
  approvedContent: number;
  aiConversations: number;
}

// ---- 第七阶段：AI 助手富类型（与数据库字段对应）----

export type AiMessageRole = "user" | "assistant" | "system";

export interface AiConversation {
  id: string;
  title: string;
  user_id: string;
  created_at: string;
  updated_at: string;
}

export interface AiMessage {
  id: string;
  conversation_id: string;
  role: AiMessageRole;
  content: string;
  tokens_used: number;
  created_at: string;
}

export interface AiUsageLog {
  id: string;
  user_id: string;
  conversation_id: string | null;
  prompt_tokens: number;
  completion_tokens: number;
  success: boolean;
  error_message: string | null;
  created_at: string;
}

export interface AiUsageSummary {
  conversations: number;
  messages: number;
  totalTokens: number;
  totalCalls: number;
  failedCalls: number;
}

export interface ChatStreamMeta {
  conversationId: string;
  userMessageId: string;
  assistantMessageId: string;
  title: string;
  createdConversation: boolean;
}

export interface ApiSuccess<T> {
  success: true;
  data: T;
  message: string;
}

export interface ApiFailure {
  success: false;
  error: { code: string; message: string };
}

export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;

// ---- 支付闭环类型 ----

export type PaymentOrderStatus = "pending" | "paid" | "failed" | "cancelled" | "refunded" | "partially_refunded";
export type PaymentProviderName = "wechat" | "alipay" | "mock";

export interface PaymentOrder {
  id: string;
  order_no: string;
  buyer_id: string;
  seller_id: string;
  service_id: string;
  title: string;
  amount_cents: number;
  currency: string;
  platform_fee_cents: number;
  seller_amount_cents: number;
  status: PaymentOrderStatus;
  provider: PaymentProviderName;
  provider_trade_no: string | null;
  paid_at: string | null;
  refunded_cents: number;
  invoice_title: string | null;
  invoice_tax_no: string | null;
  invoice_email: string | null;
  created_at: string;
  updated_at: string;
}

export interface PaymentRefund {
  id: string;
  order_id: string;
  refund_no: string;
  amount_cents: number;
  reason: string | null;
  status: "pending" | "succeeded" | "failed";
  created_at: string;
}

