import type { SiteSettings } from "./catalog-store";
import { orgRoles } from "./org-roles";
import { translate, type Locale } from "./i18n";

type OrgFields = Pick<SiteSettings, "legalName" | "orgRole" | "taxId" | "registration" | "address" | "licenseNumber" | "insurance">;

// Only filled fields are returned, so empty details never appear on the site.
export function organizationDetails(settings: OrgFields, locale: Locale = "ru"): { label: string; value: string }[] {
  const role = !settings.orgRole ? ""
    : locale === "en" ? translate("en", settings.orgRole === "operator" ? "org.operator" : "org.agent")
    : orgRoles[settings.orgRole];
  const rows: [string, string][] = [
    [translate(locale, "org.name"), settings.legalName],
    [translate(locale, "org.role"), role],
    [translate(locale, "org.taxId"), settings.taxId],
    [translate(locale, "org.registration"), settings.registration],
    [translate(locale, "org.address"), settings.address],
    [translate(locale, "org.license"), settings.licenseNumber],
    [translate(locale, "org.insurance"), settings.insurance],
  ];
  return rows.filter(([, value]) => value).map(([label, value]) => ({ label, value }));
}
