import { jsonb, pgTable, serial, text, timestamp, varchar } from 'drizzle-orm/pg-core';

export const siteContent = pgTable('site_content', {
  sectionKey: varchar('section_key', { length: 64 }).primaryKey(),
  payload: jsonb('payload').notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const projectInquiries = pgTable('project_inquiries', {
  id: serial('id').primaryKey(),
  clientName: varchar('client_name', { length: 140 }).notNull(),
  clientEmail: varchar('client_email', { length: 180 }).notNull(),
  companyOrOrg: varchar('company_or_org', { length: 160 }),
  serviceType: varchar('service_type', { length: 100 }).notNull(),
  timelineTarget: varchar('timeline_target', { length: 100 }),
  projectSummary: text('project_summary').notNull(),
  preferredLocale: varchar('preferred_locale', { length: 10 }).default('id').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export type SiteContentRow = typeof siteContent.$inferSelect;
export type NewProjectInquiry = typeof projectInquiries.$inferInsert;
export type ProjectInquiry = typeof projectInquiries.$inferSelect;
