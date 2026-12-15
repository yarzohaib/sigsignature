import type { TemplateSignatureData } from "@/types/template";
import { safeImageUrl } from "@/lib/email-core";
import {
  emailIconUrl,
  escapeHtml,
  getContrastColor,
  normalizeWebsite,
  resolveSafeFontStack,
  safeUrl,
  telHref,
  validateThemeColor,
  type SocialNetwork,
} from "./shared";

const table = 'role="presentation" cellpadding="0" cellspacing="0" border="0"';
const navy = "#0B1F5C";
const periwinkle = "#A9C0F7";
const peach = "#FAD9CC";
const nameColor = "#0B0B0D";
const assetOrigin = "https://www.sigsignature.com";
const assets = `${assetOrigin}/landing/hero-carousel`;
const orbitPanel = `${assets}/orbit-panel.png`;
const bannerCircles = `${assets}/banner-circles.png`;

function signatureTable(data: TemplateSignatureData, rows: string): string {
  const font = resolveSafeFontStack(data.fontFamily);
  return `<table ${table} width="380" bgcolor="#FFFFFF" style="width:380px;max-width:100%;height:190px;table-layout:fixed;border-collapse:separate;border:1px solid #E3E8F2;border-radius:20px;overflow:hidden;background-color:#FFFFFF;font-family:${font};font-size:10px;color:${nameColor};line-height:1.4;mso-table-lspace:0pt;mso-table-rspace:0pt;">${rows}</table>`;
}

function image(url: string | undefined, alt: string, size: number, round = false): string {
  const value = url?.trim();
  if (!value || !/^(https?:\/\/|\/(?!\/)|data:image\/(?:png|jpe?g);base64,)/i.test(value)) return "";
  const src = safeImageUrl(value.startsWith("/") ? `${assetOrigin}${value}` : value);
  if (!src) return "";
  return `<img src="${src}" alt="${escapeHtml(alt)}" width="${size}" height="${size}" style="display:block;border:0;object-fit:${round ? "cover" : "contain"};${round ? "border-radius:50%;" : ""}" />`;
}

function name(value: string, size = 18): string {
  return `<span style="display:block;font-size:${size}px;font-weight:400;line-height:1.25;overflow-wrap:anywhere;">${escapeHtml(value)}</span>`;
}

function role(value: string, color = nameColor, size = 10): string {
  return value ? `<span style="display:block;margin-top:4px;font-size:${size}px;color:${color};overflow-wrap:anywhere;">${escapeHtml(value)}</span>` : "";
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

function icon(network: SocialNetwork, label: string, color: string, size: number, style = "minimal"): string {
  return `<img src="${escapeHtml(emailIconUrl(style, color, network))}" alt="${escapeHtml(label)}" width="${size}" height="${size}" style="display:block;border:0;" />`;
}

type ContactRow = [network: SocialNetwork, label: string, value: string];

function contactRows(data: TemplateSignatureData): ContactRow[] {
  const { email, website, phone, address } = contacts(data);
  return [
    ["email", "Email", email],
    ["website", "Website", website],
    ["phone", "Phone", phone],
    ["address", "Address", address],
  ];
}

function contactTable(data: TemplateSignatureData, stackedIcons: boolean): string {
  const rows = contactRows(data).filter(([, , value]) => value);
  if (!rows.length) return "";

  const cells = rows.map(([network, label, value], index) => {
    const radius = stackedIcons
      ? `${index === 0 ? "5px 5px" : "0 0"} ${index === rows.length - 1 ? "5px 5px" : "0 0"}`
      : "5px";
    const color = stackedIcons ? peach : "#E3EAFC";
    const glyph = network === "address"
      ? icon(network, label, stackedIcons ? nameColor : navy, 13)
      : image(`${assets}/${stackedIcons ? "orbit" : "split"}-${network}.png`, label, 12);
    const row = `<tr>
      <td width="${stackedIcons ? 23 : 20}" height="${stackedIcons ? 25 : 20}" align="center" valign="middle" bgcolor="${color}" style="background-color:${color};border-radius:${radius};">${glyph}</td>
      <td valign="middle" style="padding-left:${stackedIcons ? 10 : 7}px;font-size:10px;overflow-wrap:anywhere;">${value}</td>
    </tr>`;
    return !stackedIcons && index < rows.length - 1
      ? `${row}<tr><td colspan="2" height="5" style="height:5px;font-size:0;line-height:0;">&nbsp;</td></tr>`
      : row;
  });
  return `<table ${table} width="100%" style="width:100%;table-layout:fixed;">${cells.join("")}</table>`;
}

function contact(label: string, value: string, labelColor: string, valueColor: string, valueSize = "0.92em"): string {
  return value ? `<span style="display:block;font-size:0.92em;color:${labelColor};">${label}</span>
    <span style="display:block;margin-top:2px;font-size:${valueSize};color:${valueColor};overflow-wrap:anywhere;">${value}</span>` : "";
}

const socialNetworks = [
  ["facebook", "Facebook"],
  ["instagram", "Instagram"],
  ["twitter", "X"],
  ["linkedin", "LinkedIn"],
  ["github", "GitHub"],
  ["youtube", "YouTube"],
  ["website", "Website"],
] as const;

function socialLinks(data: TemplateSignatureData, color: string, includeUpwork = false): string[] {
  const links = socialNetworks.flatMap(([network, label]) => {
    const href = safeUrl(normalizeWebsite(data.socials?.[network]));
    if (!href) return [];
    return [`<a href="${href}" aria-label="${label}" target="_blank" style="display:block;line-height:1;text-decoration:none;">${icon(network, label, color, 18, data.socialIconsStyle)}</a>`];
  });
  const upwork = includeUpwork && safeUrl(normalizeWebsite(data.upworkUrl));
  if (upwork) {
    links.push(`<a href="${upwork}" aria-label="Upwork" target="_blank" style="display:block;color:${color};font-size:0.9em;font-weight:bold;line-height:1;text-decoration:none;">up</a>`);
  }
  return links;
}

function horizontalSocials(links: string[]): string {
  return links.length ? `<table ${table}><tr>${links.map((link) =>
    `<td align="center" valign="middle" style="padding-right:2px;">${link}</td>`
  ).join("")}</tr></table>` : "";
}

export function renderOrbit(data: TemplateSignatureData): string {
  const theme = validateThemeColor(data.themeColor);
  const logo = image(data.companyLogoUrl, data.companyName || "Company logo", 64);
  const subtitle = [data.jobTitle?.trim(), data.companyName?.trim()].filter(Boolean).join(" · ");
  const socials = socialLinks(data, "#2A1209");

  return signatureTable(data, `<tr>
    <td width="178" valign="top" style="padding:30px 5px 22px 22px;">
      ${name(data.fullName)}${role(subtitle, "#5B5B5B", 11)}
      <table ${table} width="100%"><tr><td style="padding-top:15px;">${contactTable(data, true)}</td></tr></table>
    </td>
    <td valign="middle" bgcolor="${theme}" background="${orbitPanel}" style="background-color:${theme};background-image:url('${orbitPanel}');background-repeat:no-repeat;background-position:right center;background-size:100% 100%;border-radius:0 19px 19px 0;">
      <table ${table} width="100%" style="width:100%;table-layout:fixed;"><tr>
        <td width="146" align="left" valign="middle">
          ${logo ? `<table ${table}><tr><td width="134" height="134" align="center" valign="middle" bgcolor="#FFFFFF" style="background-color:#FFFFFF;border-radius:50%;box-shadow:0 6px 16px -6px rgba(150,45,12,0.28);">${logo}</td></tr></table>` : ""}
        </td>
        <td align="center" valign="middle" style="padding-right:8px;">
          ${socials.length ? `<table ${table}>${socials.map((link) => `<tr><td align="center" style="padding:1px 0;">${link}</td></tr>`).join("")}</table>` : ""}
        </td>
      </tr></table>
    </td>
  </tr>`);
}

export function renderCentered(data: TemplateSignatureData): string {
  const theme = validateThemeColor(data.themeColor);
  const { email, phone, website, address } = contacts(data);
  const logo = image(data.companyLogoUrl, data.companyName || "Company logo", 15);
  const avatar = image(data.avatarUrl, data.fullName || "Profile photo", 36, true);
  const labelColor = getContrastColor(theme);
  const valueColor = labelColor === "#FFFFFF" ? "#C5CFCF" : "#111827";
  const socials = horizontalSocials(socialLinks(data, theme));

  return signatureTable(data, `<tr><td valign="top" style="padding:11px 17px 0;">
    <table ${table} width="100%" style="width:100%;table-layout:fixed;">
      <tr>
        <td width="42%" valign="top" style="padding-top:3px;">
          <table ${table}><tr>
            ${logo ? `<td width="24" height="24" align="center" valign="middle" bgcolor="${theme}" style="background-color:${theme};border-radius:6px;">${logo}</td>` : ""}
            ${data.companyName?.trim() ? `<td style="padding-left:${logo ? 5 : 0}px;font-family:Montserrat,Arial,sans-serif;font-size:9px;font-weight:bold;overflow-wrap:anywhere;">${escapeHtml(data.companyName)}</td>` : ""}
          </tr></table>
        </td>
        <td width="16%" height="36" align="center" valign="top">${avatar}</td>
        <td width="42%"></td>
      </tr>
      <tr><td colspan="3" align="center" style="padding:8px 0 12px;">
        ${name(data.fullName, 17)}${role(data.jobTitle)}
        ${socials ? `<table ${table}><tr><td style="padding-top:4px;">${socials}</td></tr></table>` : ""}
      </td></tr>
    </table>
  </td></tr>
  ${email || phone || website || address ? `<tr><td valign="bottom" style="padding:0 17px;">
    <table ${table} width="100%" bgcolor="${theme}" style="width:100%;table-layout:fixed;background-color:${theme};border-radius:6px 6px 0 0;">
      <tr>
        ${website || phone ? `<td height="82" width="50%" valign="middle" style="height:82px;box-sizing:border-box;padding:6px 6px 6px 25px;">${contact("Website", website, labelColor, valueColor, "0.85em")}${website && phone ? '<div style="height:6px;line-height:6px;font-size:0;">&nbsp;</div>' : ""}${contact("Phone number", phone, labelColor, valueColor, "0.85em")}</td>` : ""}
        ${email || address ? `<td height="82" width="50%" valign="middle" style="height:82px;box-sizing:border-box;padding:6px 6px 6px 20px;${website || phone ? "border-left:1px solid #FFFFFF66;" : ""}">${contact("Mail", email, labelColor, valueColor, "0.85em")}${email && address ? '<div style="height:6px;line-height:6px;font-size:0;">&nbsp;</div>' : ""}${contact("Location", address, labelColor, valueColor, "0.85em")}</td>` : ""}
      </tr>
    </table>
  </td></tr>` : ""}`);
}

export function renderSplit(data: TemplateSignatureData): string {
  const theme = validateThemeColor(data.themeColor);
  const logo = image(data.companyLogoUrl, data.companyName || "Company logo", 56);
  const company = data.companyName?.trim();
  const socials = horizontalSocials(socialLinks(data, navy));
  const details = contactTable(data, false);

  return signatureTable(data, `<tr>
    ${logo || company ? `<td width="125" align="center" valign="middle" bgcolor="${navy}" style="padding:12px 12px 20px;background-color:${navy};border-radius:19px 0 0 19px;">
      <table ${table}>
        ${logo ? `<tr><td align="center">${logo}</td></tr>` : ""}
        ${company ? `<tr><td align="center" style="font-size:8.5px;font-weight:bold;color:${periwinkle};letter-spacing:2.4px;text-transform:uppercase;overflow-wrap:anywhere;">${escapeHtml(company)}</td></tr>` : ""}
      </table>
    </td>` : ""}
    <td valign="top" style="padding:26px 20px 22px 25px;">
      ${name(data.fullName)}${role(data.jobTitle, theme)}
      ${details || socials ? `<table ${table} width="100%" style="width:100%;margin-top:9px;border-top:1px solid #E2E8F0;">
        ${details ? `<tr><td style="padding-top:9px;">${details}</td></tr>` : ""}
        ${socials ? `<tr><td style="padding-top:6px;">${socials}</td></tr>` : ""}
      </table>` : ""}
    </td>
  </tr>`);
}

export function renderBanner(data: TemplateSignatureData): string {
  const theme = validateThemeColor(data.themeColor);
  const { email, phone, website, address } = contacts(data);
  const logo = image(data.companyLogoUrl, data.companyName || "Company logo", 31);
  const socials = horizontalSocials(socialLinks(data, navy, true));
  const valueColor = getContrastColor(theme);
  const labelColor = valueColor === "#FFFFFF" ? periwinkle : "#111827";
  const cells = [["Website", website], ["Phone number", phone], ["Address", address]]
    .filter(([, value]) => value)
    .map(([label, value]) => `<td valign="top" width="${label === "Address" ? 117 : 100}" style="padding-right:8px;">${contact(label, value, labelColor, valueColor)}</td>`)
    .join("");

  return signatureTable(data, `<tr>
    <td height="114" valign="middle" bgcolor="${periwinkle}" background="${bannerCircles}" style="padding:21px 5px 13px 29px;background-color:${periwinkle};background-image:url('${bannerCircles}');background-repeat:no-repeat;background-position:right center;background-size:160px 100%;border-radius:19px 19px 0 0;">
      <table ${table} width="100%" style="width:100%;table-layout:fixed;"><tr>
        ${logo ? `<td width="64" valign="middle">
          <table ${table}><tr><td width="50" height="50" align="center" valign="middle" bgcolor="#FFFFFF" style="background-color:#FFFFFF;border-radius:50%;">${logo}</td></tr></table>
        </td>` : ""}
        <td valign="middle" style="padding-right:5px;">${name(data.fullName, 17.5)}${role(data.jobTitle)}</td>
        ${socials ? `<td width="100" align="right" valign="middle">${socials}</td>` : ""}
      </tr></table>
    </td>
  </tr>
  ${cells || email ? `<tr><td height="74" valign="top" bgcolor="${theme}" style="padding:14px 15px 14px 25px;background-color:${theme};border-radius:0 0 19px 19px;">
    ${cells ? `<table ${table} width="100%" style="width:100%;table-layout:fixed;"><tr>${cells}<td></td></tr></table>` : ""}
    ${email ? `<div style="padding-top:${cells ? 6 : 0}px;">${contact("Email", email, labelColor, valueColor)}</div>` : ""}
  </td></tr>` : ""}`);
}
