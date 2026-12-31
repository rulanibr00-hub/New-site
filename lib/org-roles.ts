// Kept apart from the catalog store so client components can use it.
export const orgRoles = { "": "Не указан", operator: "Туроператор", agent: "Турагент" } as const;
export type OrgRole = keyof typeof orgRoles;
