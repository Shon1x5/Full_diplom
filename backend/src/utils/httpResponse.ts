import { Response } from 'express';
import { ApiResponse } from '../types';

export const sendSuccess = <T>(
  res: Response,
  data: T,
  message?: string,
  statusCode: number = 200
): void => {
  const response: ApiResponse<T> = {
    success: true,
    data,
    message,
    timestamp: new Date().toISOString()
  };
  res.status(statusCode).json(response);
};

export const sendError = (
  res: Response,
  error: string,
  statusCode: number = 500,
  details?: any
): void => {
  const response: ApiResponse = {
    success: false,
    error,
    timestamp: new Date().toISOString()
  };
  if (details && process.env.NODE_ENV === 'development') {
    response.data = { details };
  }
  res.status(statusCode).json(response);
};

export const sendUnauthorized = (res: Response, message: string = 'Unauthorized'): void => {
  sendError(res, message, 401);
};

export const sendForbidden = (res: Response, message: string = 'Forbidden'): void => {
  sendError(res, message, 403);
};

export const sendNotFound = (res: Response, message: string = 'Resource not found'): void => {
  sendError(res, message, 404);
};

export const sendValidationError = (res: Response, errors: any[]): void => {
  sendError(res, 'Validation failed', 400, errors);
};