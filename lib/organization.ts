import { orgRoles, type SiteSettings } from "./catalog-store";

type OrgFields = Pick<SiteSettings, "legalName" | "orgRole" | "taxId" | "registration" | "address" | "licenseNumber" | "insurance">;

// Only filled fields are returned, so empty details never appear on the site.
export function organizationDetails(settings: OrgFields): { label: string; value: string }[] {
  const rows: [string, string][] = [
    ["Организация", settings.legalName],
    ["Статус", settings.orgRole ? orgRoles[settings.orgRole] : ""],
    ["ИНН", settings.taxId],
    ["Регистрация", settings.registration],
    ["Адрес", settings.address],
    ["Реестр или лицензия", settings.licenseNumber],
    ["Страхование туристов", settings.insurance],
  ];
  return rows.filter(([, value]) => value).map(([label, value]) => ({ label, value }));
}
