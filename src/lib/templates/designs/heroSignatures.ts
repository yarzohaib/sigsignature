import type { TemplateSignatureData } from "@/types/template";
import {
  escapeHtml,
  getContrastColor,
  normalizeWebsite,
  renderSocialLinks,
  resolveSafeFontStack,
  safeUrl,
  telHref,
  validateThemeColor,
} from "./shared";

const table = 'role="presentation" cellpadding="0" cellspacing="0" border="0"';
const navy = "#0B1F5C";

function signatureTable(font: string, rows: string): string {
  return `<table ${table} width="100%" bgcolor="#FFFFFF" style="width:100%;max-width:480px;border-collapse:separate;border:1px solid #E2E8F0;border-radius:12px;background-color:#FFFFFF;font-family:${font};color:#101B30;line-height:1.4;mso-table-lspace:0pt;mso-table-rspace:0pt;">${rows}</table>`;
}

function image(url: string | undefined, alt: string, size: number, round = false): string {
  const value = url?.trim();
  if (!value || !/^(https:\/\/|\/(?!\/))/i.test(value)) return "";
  const src = safeUrl(value.startsWith("/") ? `https://www.sigsignature.com${value}` : value);
  if (!src) return "";
  return `<img src="${src}" alt="${escapeHtml(alt)}" width="${size}" height="${size}" style="display:block;border:0;outline:none;text-decoration:none;${round ? "border-radius:50%;" : ""}" />`;
}

function identity(data: TemplateSignatureData, subtitleColor: string, includeCompany = true): string {
  const subtitle = [data.jobTitle?.trim(), includeCompany && data.companyName?.trim()].filter(Boolean).join(" · ");
  return `<strong style="font-size:20px;line-height:1.2;word-break:break-word;">${escapeHtml(data.fullName)}</strong>${subtitle ? `<br /><span style="font-size:12px;color:${subtitleColor};word-break:break-word;">${escapeHtml(subtitle)}</span>` : ""}`;
}

function contacts(data: TemplateSignatureData) {
  return {
    email: contactLink(data.email, `mailto:${data.email}`),
    phone: contactLink(data.phone, telHref(data.phone)),
    website: contactLink(data.website, normalizeWebsite(data.website)),
    address: escapeHtml(data.optional?.address?.trim() || ""),
  };
}

function contactLink(value: string, href: string): string {
  const label = escapeHtml(value?.trim() || "");
  const url = label && safeUrl(href);
  return url ? `<a href="${url}" style="color:inherit;text-decoration:none;">${label}</a>` : label;
}

function contactLines(items: [string, string][], color: string): string {
  const rows = items.filter(([, value]) => value).map(([label, value]) =>
    `<tr><td width="26" align="center" bgcolor="#EDF1F9" style="padding:4px;background-color:#EDF1F9;color:${color};font-size:10px;font-weight:bold;border-radius:5px;">${label}</td><td style="padding:4px 0 4px 8px;font-size:11px;color:#334155;word-break:break-word;">${value}</td></tr>`
  ).join("");
  return rows ? `<table ${table} style="border-spacing:0 3px;">${rows}</table>` : "";
}

function labeledContact(label: string, value: string, labelColor: string): string {
  return value ? `<strong style="color:${labelColor};font-size:10px;">${label}</strong><br />${value}<br />` : "";
}

function socialRow(data: TemplateSignatureData, color: string, font: string, centered = false): string {
  const links = renderSocialLinks(data, color, font);
  return links ? `<tr><td align="${centered ? "center" : "left"}" style="padding-top:7px;">${links}</td></tr>` : "";
}

export function renderOrbit(data: TemplateSignatureData): string {
  const theme = validateThemeColor(data.themeColor);
  const font = resolveSafeFontStack(data.fontFamily);
  const { email, phone, website, address } = contacts(data);
  const logo = image(data.companyLogoUrl, data.companyName || "Company logo", 64);
  const mark = logo ? `<td width="114" align="center" valign="middle" bgcolor="#FAE5DF" style="padding:12px;background-color:#FAE5DF;border-radius:54px 0 0 54px;">
    <table ${table}><tr><td align="center" bgcolor="#FFFFFF" style="padding:12px;background-color:#FFFFFF;border-radius:50%;">${logo}</td></tr></table>
  </td>` : "";

  return signatureTable(font, `<tr>
    <td valign="middle" style="padding:18px 14px 18px 20px;">
      <table ${table}>
        <tr><td style="padding-bottom:9px;">${identity(data, "#475569")}</td></tr>
        <tr><td>${contactLines([["E", email], ["W", website], ["T", phone], ["A", address]], theme)}</td></tr>
        ${socialRow(data, theme, font)}
      </table>
    </td>
    ${mark}
    <td width="14" bgcolor="${theme}" style="width:14px;background-color:${theme};border-radius:0 11px 11px 0;">&nbsp;</td>
  </tr>`);
}

export function renderCentered(data: TemplateSignatureData): string {
  const theme = validateThemeColor(data.themeColor);
  const font = resolveSafeFontStack(data.fontFamily);
  const { email, phone, website, address } = contacts(data);
  const logo = image(data.companyLogoUrl, data.companyName || "Company logo", 20);
  const avatar = image(data.avatarUrl, data.fullName || "Profile photo", 52, true);
  const panelText = getContrastColor(theme);

  return signatureTable(font, `<tr><td style="padding:14px 16px 0;">
    <table ${table} width="100%">
      ${logo || data.companyName?.trim() ? `<tr><td><table ${table}><tr>
        ${logo ? `<td bgcolor="${theme}" style="padding:4px;background-color:${theme};border-radius:5px;">${logo}</td>` : ""}
        ${data.companyName?.trim() ? `<td style="padding-left:${logo ? 6 : 0}px;font-size:11px;font-weight:bold;word-break:break-word;">${escapeHtml(data.companyName)}</td>` : ""}
      </tr></table></td></tr>` : ""}
      ${avatar ? `<tr><td align="center" style="padding:4px 0 6px;">${avatar}</td></tr>` : ""}
      <tr><td align="center" style="padding:3px 0 10px;">${identity(data, "#475569", false)}</td></tr>
      ${socialRow(data, theme, font, true)}
      ${email || phone || website || address ? `<tr><td style="padding-top:6px;">
        <table ${table} width="100%" bgcolor="${theme}" style="background-color:${theme};border-radius:7px 7px 0 0;">
          <tr>
            ${website || phone ? `<td valign="top" style="padding:9px 14px;color:${panelText};font-size:11px;word-break:break-word;">${labeledContact("Website", website, panelText)}${labeledContact("Phone number", phone, panelText)}</td>` : ""}
            ${email || address ? `<td valign="top" style="padding:9px 14px;color:${panelText};font-size:11px;word-break:break-word;${website || phone ? "border-left:1px solid #899494;" : ""}">${labeledContact("Email", email, panelText)}${labeledContact("Location", address, panelText)}</td>` : ""}
          </tr>
        </table>
      </td></tr>` : ""}
    </table>
  </td></tr>`);
}

export function renderSplit(data: TemplateSignatureData): string {
  const theme = validateThemeColor(data.themeColor);
  const font = resolveSafeFontStack(data.fontFamily);
  const { email, phone, website, address } = contacts(data);
  const logo = image(data.companyLogoUrl, data.companyName || "Company logo", 58);
  const company = data.companyName?.trim();

  return signatureTable(font, `<tr>
    ${logo || company ? `<td width="110" align="center" valign="middle" bgcolor="${navy}" style="padding:14px;background-color:${navy};border-radius:11px 0 0 11px;">
      <table ${table}>
        ${logo ? `<tr><td align="center">${logo}</td></tr>` : ""}
        ${company ? `<tr><td align="center" style="padding-top:${logo ? 5 : 0}px;font-size:9px;font-weight:bold;color:#D9E5FF;letter-spacing:1px;text-transform:uppercase;word-break:break-word;">${escapeHtml(company)}</td></tr>` : ""}
      </table>
    </td>` : ""}
    <td valign="middle" style="padding:16px 18px;">
      <table ${table} width="100%">
        <tr><td style="padding-bottom:8px;border-bottom:1px solid #E2E8F0;">${identity(data, theme, false)}</td></tr>
        <tr><td style="padding-top:5px;">${contactLines([["E", email], ["W", website], ["T", phone], ["A", address]], theme)}</td></tr>
        ${socialRow(data, theme, font)}
      </table>
    </td>
  </tr>`);
}

export function renderBanner(data: TemplateSignatureData): string {
  const theme = validateThemeColor(data.themeColor);
  const font = resolveSafeFontStack(data.fontFamily);
  const { email, phone, website, address } = contacts(data);
  const logo = image(data.companyLogoUrl, data.companyName || "Company logo", 36);
  const footerText = getContrastColor(theme);
  const cells = [["Website", website], ["Phone number", phone], ["Address", address], ["Email", email]]
    .filter(([, value]) => value)
    .map(([label, value]) => `<td valign="top" style="padding:8px 6px;color:${footerText};font-size:10px;word-break:break-word;">${labeledContact(label, value, footerText)}</td>`)
    .join("");

  return signatureTable(font, `<tr><td bgcolor="#A9C0F7" style="padding:16px 18px;background-color:#A9C0F7;border-radius:11px 11px 0 0;">
    <table ${table} width="100%">
      <tr>
        ${logo ? `<td width="58" valign="middle" style="padding-right:12px;"><table ${table}><tr>
          <td align="center" bgcolor="#FFFFFF" style="padding:7px;background-color:#FFFFFF;border-radius:50%;">${logo}</td>
        </tr></table></td>` : ""}
        <td valign="middle" style="word-break:break-word;">
          <table ${table}>
            <tr><td>${identity(data, "#233B76")}</td></tr>
            ${socialRow(data, navy, font)}
          </table>
        </td>
      </tr>
    </table>
  </td></tr>
  ${cells ? `<tr><td bgcolor="${theme}" style="padding:4px 12px;background-color:${theme};border-radius:0 0 11px 11px;">
    <table ${table} width="100%"><tr>${cells}</tr></table>
  </td></tr>` : ""}`);
}
