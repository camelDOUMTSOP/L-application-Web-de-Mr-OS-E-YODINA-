import { z } from 'zod';
import {
  CONTACT_STATUSES,
  LOCALES,
  MEMBER_STATUSES,
  REPRESENTATION_STATUSES,
  TESTIMONIAL_STATUSES,
} from './options.js';

export const memberFiltersSchema = z.object({
  q: z.string().trim().max(100).optional(),
  country: z.string().length(2).toUpperCase().optional(),
  city: z.string().trim().max(100).optional(),
  profession: z.string().max(40).optional(),
  program: z.string().max(60).optional(),
  status: z.enum(MEMBER_STATUSES).optional(),
  representation: z.enum(REPRESENTATION_STATUSES).optional(),
  from: z.iso.date().optional(),
  to: z.iso.date().optional(),
  page: z.coerce.number().int().min(1).max(10000).default(1),
  pageSize: z.coerce.number().int().min(5).max(100).default(25),
});

export const memberUpdateSchema = z
  .object({
    status: z.enum(MEMBER_STATUSES).optional(),
    representationStatus: z.enum(REPRESENTATION_STATUSES).optional(),
    adminNote: z.string().trim().max(2000).nullable().optional(),
  })
  .refine((v) => Object.keys(v).length > 0, 'empty_update');

export const contactStatusSchema = z.object({ status: z.enum(CONTACT_STATUSES) });

export const testimonialInputSchema = z.object({
  displayName: z.string().trim().min(2).max(100),
  country: z.string().trim().max(100).nullable().optional(),
  content: z.string().trim().min(10).max(1500),
  locale: z.enum(LOCALES),
  publicationConsent: z.boolean(),
  photoConsent: z.boolean().default(false),
  status: z.enum(TESTIMONIAL_STATUSES).default('draft'),
});
export const testimonialUpdateSchema = testimonialInputSchema.partial();
