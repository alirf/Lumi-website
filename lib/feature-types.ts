// Shared feature-key type. Kept in a dependency-free module so scripts
// compiled outside the Next.js tsconfig (for example Prisma seed) do not need
// to resolve the application's @/* path aliases.

export type FeatureKey =
  | "quotes"
  | "invoices"
  | "jobs"
  | "projects"
  | "planning"
  | "inventory"
  | "knowledge"
  | "portal"
  | "tracking"
  | "survey"
  | "timeline";
