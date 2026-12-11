/**
 * 站点合规信息集中配置。
 *
 * 运营主体与统一社会信用代码由运营方据实提供，作为默认值写入；
 * ICP 备案尚未取得、AI 供应商/模型暂未接入，均保持未配置状态，页面明确
 * 显示「备案办理中」「待配置」，绝不展示虚假信息。环境变量可覆盖默认值。
 */

export interface SiteLegalInfo {
  /** ICP 备案号，例如「京ICP备12345678号-1」 */
  icpNumber: string | null;
  /** 公安备案号，例如「京公网安备11010802000000号」 */
  policeNumber: string | null;
  /** 运营主体全称（营业执照上的名称） */
  operatorName: string | null;
  /** 统一社会信用代码 */
  unifiedSocialCreditCode: string | null;
  /** 联系邮箱 */
  contactEmail: string;
  /** 投诉举报受理电话（选填） */
  complaintPhone: string | null;
  /** 条款版本号 */
  termsVersion: string;
  /** 条款生效日期 */
  effectiveDate: string;
  /** ICP 备案是否已取得（未取得时页面显示「备案办理中」） */
  icpPending: boolean;
}

/**
 * 运营方据实提供的主体信息（默认值）。
 * 这两个字段是已确认的法律事实，不是推测或编造；如需变更，通过同名环境变量覆盖。
 */
const DEFAULT_OPERATOR_NAME = "深圳市龙华区苍鹭信息技术工作室（个体工商户）";
const DEFAULT_USCC = "92440300MAK5DTCJX2";

function envValue(value: string | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

export function getSiteLegalInfo(): SiteLegalInfo {
  const icpNumber = envValue(process.env.NEXT_PUBLIC_ICP_NUMBER);
  return {
    icpNumber,
    policeNumber: envValue(process.env.NEXT_PUBLIC_POLICE_NUMBER),
    operatorName: envValue(process.env.NEXT_PUBLIC_OPERATOR_NAME) ?? DEFAULT_OPERATOR_NAME,
    unifiedSocialCreditCode: envValue(process.env.NEXT_PUBLIC_USCC) ?? DEFAULT_USCC,
    contactEmail: process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || "geekjianfeng@gmail.com",
    complaintPhone: envValue(process.env.NEXT_PUBLIC_COMPLAINT_PHONE),
    termsVersion: process.env.NEXT_PUBLIC_TERMS_VERSION?.trim() || "v1.0",
    effectiveDate: process.env.NEXT_PUBLIC_TERMS_EFFECTIVE_DATE?.trim() || "2026-11-25",
    icpPending: !icpNumber,
  };
}

/** 是否已具备完整的主体公示信息（用于判断是否满足合规上线前置条件）。 */
export function hasCompleteLegalInfo(info: SiteLegalInfo): boolean {
  return Boolean(info.icpNumber && info.operatorName);
}
