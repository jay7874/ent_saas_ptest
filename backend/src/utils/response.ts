import { Response } from 'express';

export const successResponse = (res: Response, data: unknown, message = 'Success', statusCode = 200) => {
  return res.status(statusCode).json({ success: true, message, data });
};

export const errorResponse = (res: Response, message = 'Error', statusCode = 500, errors: unknown = null) => {
  const body: { success: boolean; message: string; errors?: unknown } = { success: false, message };
  if (errors) body.errors = errors;
  return res.status(statusCode).json(body);
};
