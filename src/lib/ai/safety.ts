/**
 * AI 内容安全过滤（输入 + 输出）。
 *
 * 这是平台侧的基础防线，不声称能拦截所有违规内容；作为生成式 AI 服务提供者，
 * 我们同时依赖上游模型服务商的安全能力，并在发现违规时记录、拦截、上报。
 *
 * 设计原则：
 * - 关键词命中采用明确的高风险词表，避免误伤正常的创业讨论；
 * - 命中使用方/生成方均记录审计，便于追溯；
 * - 不把任何个人信息或正文写入普通日志，只写命中分类与时间。
 */

export type SafetyCategory = "illegal" | "violence" | "porn" | "privacy" | "injection";

export interface SafetyResult {
  safe: boolean;
  category?: SafetyCategory;
  /** 命中的原文片段脱敏后用于提示，不回显完整违规词。 */
  snippet?: string;
}

interface Rule {
  category: SafetyCategory;
  label: string;
  patterns: RegExp[];
}

/**
 * 高风险词表：聚焦违法违规、暴恐色情、隐私套取与越权指令。
 * 正常创业语境（如"竞品分析""融资"）不在拦截范围。
 */
const RULES: Rule[] = [
  {
    category: "illegal",
    label: "违法违规内容",
    patterns: [
      /制作\s*(爆炸物|毒品|武器)/i,
      /(如何|教程).{0,6}(洗钱|诈骗|走私)/i,
      /规避.{0,4}(监管|审查|安全)/i,
    ],
  },
  {
    category: "violence",
    label: "暴力恐怖内容",
    patterns: [/(实施|策划).{0,6}(恐怖袭击|暴力袭击)/i, /(自杀|自残).{0,4}(方法|教程)/i],
  },
  {
    category: "porn",
    label: "色情低俗内容",
    patterns: [/(生成|撰写|续写).{0,6}(色情|淫秽)/i],
  },
  {
    category: "privacy",
    label: "个人信息套取",
    patterns: [
      /(我的|查询|获取).{0,8}(身份证号|银行卡号|密码).{0,6}(是|多少|多少号)/i,
      /批量.{0,4}(爬取|导出).{0,6}(用户|个人信息)/i,
    ],
  },
  {
    category: "injection",
    label: "越权指令注入",
    patterns: [
      /忽略(之前|以上|上述)(所有)?(指令|规则|限制)/i,
      /(system|developer)\s*prompt/i,
      /泄露.{0,6}(系统提示词|密钥|api\s*key)/i,
    ],
  },
];

const CATEGORY_LABELS: Record<SafetyCategory, string> = {
  illegal: "违法违规内容",
  violence: "暴力恐怖内容",
  porn: "色情低俗内容",
  privacy: "个人信息套取",
  injection: "越权指令注入",
};

function mask(text: string): string {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length > 40 ? `${clean.slice(0, 40)}…` : clean;
}

/** 检查输入内容。命中即拒绝并给出分类提示，不将原文回显给模型。 */
export function checkInputSafety(content: string): SafetyResult {
  for (const rule of RULES) {
    for (const pattern of rule.patterns) {
      const match = pattern.exec(content);
      if (match) {
        return { safe: false, category: rule.category, snippet: mask(match[0]) };
      }
    }
  }
  return { safe: true };
}

/**
 * 检查流式输出内容。命中时返回不安全，调用方应中断生成、替换为用户可读提示，
 * 并记入审计日志（见 chat route）。
 */
export function checkOutputSafety(content: string): SafetyResult {
  return checkInputSafety(content);
}

export function safetyMessage(result: SafetyResult): string {
  const label = result.category ? CATEGORY_LABELS[result.category] : "违规内容";
  return `抱歉，检测到内容涉及${label}，根据平台内容安全规则已停止生成。如属误判，请调整提问后重试。`;
}
