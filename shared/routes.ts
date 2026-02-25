import { z } from "zod";
import { users, batches, addresses, exportsTable } from "./schema";

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
  unauthorized: z.object({
    message: z.string(),
  }),
};

export const api = {
  auth: {
    login: {
      method: "POST" as const,
      path: "/api/auth/login" as const,
      input: z.object({ 
        email: z.string().email(), 
        name: z.string(), 
        avatarUrl: z.string().optional() 
      }),
      responses: {
        200: z.custom<typeof users.$inferSelect>(),
      }
    },
    me: {
      method: "GET" as const,
      path: "/api/auth/me" as const,
      responses: {
        200: z.custom<typeof users.$inferSelect>().nullable(),
      }
    },
    logout: {
      method: "POST" as const,
      path: "/api/auth/logout" as const,
      responses: {
        200: z.object({ message: z.string() })
      }
    }
  },
  user: {
    profile: {
      method: "GET" as const,
      path: "/api/user/profile" as const,
      responses: {
        200: z.custom<typeof users.$inferSelect>(),
        401: errorSchemas.unauthorized,
      }
    },
    updateProfile: {
      method: "PUT" as const,
      path: "/api/user/profile" as const,
      input: z.object({
        companyName: z.string().optional(),
        senderPhone: z.string().min(10).max(13).optional(),
        senderAddressLine1: z.string().min(10).optional(),
        senderAddressLine2: z.string().optional(),
        senderCity: z.string().min(1).optional(),
        senderState: z.string().min(1).optional(),
        senderPincode: z.string().length(6).optional(),
        senderCountry: z.string().optional(),
      }),
      responses: {
        200: z.custom<typeof users.$inferSelect>(),
        400: errorSchemas.validation,
        401: errorSchemas.unauthorized,
      }
    }
  },
  batches: {
    list: {
      method: "GET" as const,
      path: "/api/batches" as const,
      responses: {
        200: z.array(z.custom<typeof batches.$inferSelect>()),
        401: errorSchemas.unauthorized,
      }
    },
    get: {
      method: "GET" as const,
      path: "/api/batches/:id" as const,
      responses: {
        200: z.object({
          batch: z.custom<typeof batches.$inferSelect>(),
          addresses: z.array(z.custom<typeof addresses.$inferSelect>())
        }),
        404: errorSchemas.notFound,
        401: errorSchemas.unauthorized,
      }
    },
    create: {
      method: "POST" as const,
      path: "/api/batches" as const,
      input: z.object({
        courierType: z.string(),
        csvData: z.string(), // Raw text from textarea or file
      }),
      responses: {
        201: z.custom<typeof batches.$inferSelect>(),
        400: errorSchemas.validation,
        401: errorSchemas.unauthorized,
      }
    }
  },
  exports: {
    create: {
      method: "POST" as const,
      path: "/api/exports" as const,
      input: z.object({
        batchId: z.string().uuid(),
        fileType: z.enum(["excel", "pdf"])
      }),
      responses: {
        200: z.object({
          url: z.string(),
          exportId: z.string().uuid()
        }),
        400: errorSchemas.validation,
        401: errorSchemas.unauthorized,
      }
    }
  }
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
