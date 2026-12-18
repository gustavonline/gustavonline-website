// Binding names/types come from `wrangler types`; widen literal vars for fixtures.
type StringBindings = {
  [K in keyof CloudflareBindings as CloudflareBindings[K] extends string ? K : never]: string;
};
export type Env = Omit<StringBindings, "COURSE_MODE" | "COURSE_DRAFT_IDS"> & Partial<Pick<CloudflareBindings, "NEWSLETTER_DRAFTS" | "CONTENT_DASHBOARD" | "COURSE_ENROLLMENTS">> & {
  KIT_API_KEY: string;
  COURSE_MODE?: string;
  COURSE_TEST_EMAIL?: string;
  COURSE_DRAFT_IDS?: string;
  NOTION_TOKEN: string;
  YOUTUBE_CHANNEL_ID?: string;
  DASHBOARD_TOKEN?: string;
  CF_ACCESS_TEAM_DOMAIN?: string;
  CF_ACCESS_AUD?: string;
  DASHBOARD_ACCESS_EMAIL?: string;
};
