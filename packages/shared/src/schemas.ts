import { z } from 'zod';

// ============================================================================
// CORE
// ============================================================================

export const verticalSchema = z.enum(['REAL_ESTATE', 'HOSPITALITY']);

export const propertyTypeSchema = z.enum([
  'APARTMENT',
  'HOUSE',
  'VILLA',
  'COMMERCIAL',
  'LAND',
  'BNB',
  'HOTEL_ROOM',
  'HOTEL_PROPERTY',
  'SHORT_TERM_RENTAL',
  'OTHER',
]);

export const tourStatusSchema = z.enum([
  'DRAFT',
  'UPLOADING',
  'QUEUED',
  'COLMAP',
  'TRAINING',
  'POSTPROCESS',
  'READY',
  'FAILED',
]);

// ============================================================================
// TENANT
// ============================================================================

export const createTenantSchema = z.object({
  name: z.string().min(2).max(100),
  slug: z
    .string()
    .min(3)
    .max(50)
    .regex(/^[a-z0-9-]+$/, 'lowercase letters, numbers, and hyphens only'),
  vertical: verticalSchema,
  ownerEmail: z.string().email(),
  ownerName: z.string().min(2).max(100),
});

export type CreateTenantInput = z.infer<typeof createTenantSchema>;

// ============================================================================
// PROPERTY
// ============================================================================

export const createPropertySchema = z.object({
  title: z.string().min(2).max(200),
  type: propertyTypeSchema,
  sizeM2: z.number().int().positive().max(10000).optional(),
  rooms: z.number().int().positive().max(100).optional(),
  floors: z.number().int().positive().max(20).default(1),
  address: z.string().max(500).optional(),
  city: z.string().max(100).optional(),
  region: z.string().max(100).optional(),
  country: z.string().length(2).default('IT'),
  askingPrice: z.number().int().positive().optional(), // euro cents
  bookingUrl: z.string().url().optional(),
  metadata: z.record(z.unknown()).default({}),
});

export type CreatePropertyInput = z.infer<typeof createPropertySchema>;

// ============================================================================
// TOUR
// ============================================================================

export const hotspotSchema = z.object({
  id: z.string().uuid(),
  position: z.tuple([z.number(), z.number(), z.number()]), // [x, y, z]
  rotation: z.tuple([z.number(), z.number(), z.number()]).optional(),
  label: z.string().min(1).max(100),
  description: z.string().max(1000).optional(),
  icon: z.string().optional(),
});

export type Hotspot = z.infer<typeof hotspotSchema>;

export const walkpointSchema = z.object({
  id: z.string().uuid(),
  position: z.tuple([z.number(), z.number(), z.number()]),
  lookAt: z.tuple([z.number(), z.number(), z.number()]),
  label: z.string().min(1).max(100),
  order: z.number().int().nonnegative(),
});

export type Walkpoint = z.infer<typeof walkpointSchema>;

export const createTourSchema = z.object({
  propertyId: z.string().uuid(),
});

export const updateTourSchema = z.object({
  hotspots: z.array(hotspotSchema).max(50).optional(),
  walkpoints: z.array(walkpointSchema).max(20).optional(),
  branding: z.record(z.unknown()).optional(),
});

export type UpdateTourInput = z.infer<typeof updateTourSchema>;

// ============================================================================
// UPLOAD
// ============================================================================

export const presignUploadSchema = z.object({
  tourId: z.string().uuid(),
  filename: z.string().min(1).max(255),
  contentType: z.string().min(1).max(100),
  contentLength: z.number().int().positive().max(2 * 1024 * 1024 * 1024), // 2GB max
});

export type PresignUploadInput = z.infer<typeof presignUploadSchema>;

// ============================================================================
// JOB EVENTS (worker -> api webhook)
// ============================================================================

export const jobEventSchema = z.discriminatedUnion('event', [
  z.object({
    event: z.literal('job.started'),
    jobId: z.string().uuid(),
    podId: z.string().optional(),
    startedAt: z.string().datetime(),
  }),
  z.object({
    event: z.literal('job.progress'),
    jobId: z.string().uuid(),
    progress: z.number().min(0).max(1),
    message: z.string().optional(),
  }),
  z.object({
    event: z.literal('job.succeeded'),
    jobId: z.string().uuid(),
    result: z.record(z.unknown()),
    finishedAt: z.string().datetime(),
    costCents: z.number().int().nonnegative().optional(),
  }),
  z.object({
    event: z.literal('job.failed'),
    jobId: z.string().uuid(),
    error: z.string(),
    finishedAt: z.string().datetime(),
  }),
]);

export type JobEvent = z.infer<typeof jobEventSchema>;
