import { sql } from 'drizzle-orm';
import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const itemTypeEnum = pgEnum('item_type', ['PROJECT', 'CERTIFICATE']);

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

export const items = pgTable('items', {
  id: uuid('id').defaultRandom().primaryKey(),
  slug: varchar('slug', { length: 120 }).notNull().unique(),
  type: itemTypeEnum('type').notNull().default('PROJECT'),
  isFeatured: boolean('is_featured').notNull().default(false),
  titleEn: varchar('title_en', { length: 200 }).notNull(),
  titleId: varchar('title_id', { length: 200 }).notNull(),
  roleEn: varchar('role_en', { length: 160 }).notNull().default(''),
  roleId: varchar('role_id', { length: 160 }).notNull().default(''),
  descEn: text('desc_en').notNull().default(''),
  descId: text('desc_id').notNull().default(''),
  techStack: text('tech_stack')
    .array()
    .notNull()
    .default(sql`'{}'::text[]`),
  thumbUrl: text('thumb_url'),
  imageUrl: text('image_url'),
  liveUrl: text('live_url'),
  repoUrl: text('repo_url'),
  issuedDate: varchar('issued_date', { length: 32 }),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const skills = pgTable('skills', {
  id: varchar('id', { length: 64 }).primaryKey(),
  name: varchar('name', { length: 100 }).notNull(),
  symbol: varchar('symbol', { length: 8 }).notNull(),
  atomicNumber: integer('atomic_number').notNull().unique(),
  level: integer('level'),
  categoryEn: varchar('category_en', { length: 80 }).notNull(),
  categoryId: varchar('category_id', { length: 80 }).notNull(),
  summaryEn: text('summary_en').notNull().default(''),
  summaryId: text('summary_id').notNull().default(''),
  iconKey: varchar('icon_key', { length: 64 }).notNull(),
  capLabel: varchar('cap_label', { length: 16 }).notNull(),
  hotkey: varchar('hotkey', { length: 8 }).notNull(),
  status: varchar('status', { length: 16 }).notNull().default('core'),
  capBg: varchar('cap_bg', { length: 16 }).notNull(),
  capText: varchar('cap_text', { length: 16 }).notNull(),
  sortOrder: integer('sort_order').notNull().default(0),
});

export const guestbook = pgTable('guestbook', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: varchar('name', { length: 80 }).notNull(),
  message: varchar('message', { length: 500 }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const rateLimitHits = pgTable(
  'rate_limit_hits',
  {
    id: serial('id').primaryKey(),
    bucketKey: varchar('bucket_key', { length: 120 }).notNull(),
    ipHash: varchar('ip_hash', { length: 64 }).notNull(),
    hitAt: timestamp('hit_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('idx_rate_limit_hits_lookup').on(table.bucketKey, table.ipHash, table.hitAt)],
);

export type SiteContentRow = typeof siteContent.$inferSelect;
export type NewProjectInquiry = typeof projectInquiries.$inferInsert;
export type ProjectInquiry = typeof projectInquiries.$inferSelect;
export type ItemRow = typeof items.$inferSelect;
export type NewItemRow = typeof items.$inferInsert;
export type SkillRow = typeof skills.$inferSelect;
export type NewSkillRow = typeof skills.$inferInsert;
export type GuestbookRow = typeof guestbook.$inferSelect;
export type NewGuestbookRow = typeof guestbook.$inferInsert;
