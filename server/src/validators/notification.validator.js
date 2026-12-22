import { z } from 'zod';

export const notificationIdParamSchema = {
  params: z.object({
    id: z.coerce.number().int().positive('Invalid id'),
  }),
};
