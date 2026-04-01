import { Request, Response, NextFunction } from 'express';
import { errorResponse } from '../utils/response';

interface ValidationRules {
  required?: boolean;
  type?: 'email' | 'string' | 'number';
  minLength?: number;
  maxLength?: number;
  enum?: string[];
}

interface ValidationSchema {
  [key: string]: ValidationRules;
}

export const validateBody = (schema: ValidationSchema) => (req: Request, res: Response, next: NextFunction) => {
  const errors: string[] = [];

  for (const [field, rules] of Object.entries(schema)) {
    const value = req.body[field];

    if (rules.required && (value === undefined || value === null || value === '')) {
      errors.push(`${field} is required`);
      continue;
    }

    if (value !== undefined && value !== null && value !== '') {
      if (rules.type === 'email') {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(value)) errors.push(`${field} must be a valid email`);
      }
      if (rules.minLength && String(value).length < rules.minLength) {
        errors.push(`${field} must be at least ${rules.minLength} characters`);
      }
      if (rules.maxLength && String(value).length > rules.maxLength) {
        errors.push(`${field} must not exceed ${rules.maxLength} characters`);
      }
      if (rules.enum && !rules.enum.includes(value)) {
        errors.push(`${field} must be one of: ${rules.enum.join(', ')}`);
      }
    }
  }

  if (errors.length > 0) {
    return errorResponse(res, 'Validation failed', 422, errors);
  }

  return next();
};
