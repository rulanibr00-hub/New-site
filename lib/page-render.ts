import "server-only";
import { getSiteSettings } from "./catalog-store";
import { orgRoles } from "./catalog-store";
import { fillPlaceholders, type PageSlug } from "./page-content";
import { getPageText } from "./page-store";

export function renderPageBody(slug: PageSlug) {
  const settings = getSiteSettings();
  const page = getPageText(slug);
  const values = {
    name: settings.name,
    legalName: settings.legalName,
    orgRole: settings.orgRole ? orgRoles[settings.orgRole] : "",
    taxId: settings.taxId,
    registration: settings.registration,
    address: settings.address,
    licenseNumber: settings.licenseNumber,
    insurance: settings.insurance,
    email: settings.email,
    phone: settings.phone,
  };
  return { title: page.title, body: fillPlaceholders(page.body, values) };
}
