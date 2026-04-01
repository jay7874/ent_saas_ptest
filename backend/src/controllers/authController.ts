import { Request, Response, NextFunction } from 'express';
import { registerUser, loginUser, refreshTokens, logoutUser } from '../services/authService';
import { successResponse, errorResponse } from '../utils/response';

export const register = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password, firstName, lastName, orgName, inviteToken } = req.body;
    const result = await registerUser({ email, password, firstName, lastName, orgName, inviteToken });
    return successResponse(res, result, 'Registration successful', 201);
  } catch (err) {
    return next(err);
  }
};

export const login = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password } = req.body;
    const result = await loginUser({ email, password });
    return successResponse(res, result, 'Login successful');
  } catch (err) {
    return next(err);
  }
};

export const refresh = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) return errorResponse(res, 'Refresh token required', 400);
    const tokens = await refreshTokens(refreshToken);
    return successResponse(res, tokens, 'Tokens refreshed');
  } catch (err) {
    return next(err);
  }
};

export const logout = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { refreshToken } = req.body;
    if (refreshToken) await logoutUser(refreshToken);
    return successResponse(res, null, 'Logged out');
  } catch (err) {
    return next(err);
  }
};

export const me = async (req: Request, res: Response) => {
  return successResponse(res, { userId: req.user?.userId });
};
