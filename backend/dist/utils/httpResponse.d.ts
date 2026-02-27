import { Response } from 'express';
export declare const sendSuccess: <T>(res: Response, data: T, message?: string, statusCode?: number) => void;
export declare const sendError: (res: Response, error: string, statusCode?: number, details?: any) => void;
export declare const sendUnauthorized: (res: Response, message?: string) => void;
export declare const sendForbidden: (res: Response, message?: string) => void;
export declare const sendNotFound: (res: Response, message?: string) => void;
export declare const sendValidationError: (res: Response, errors: any[]) => void;
//# sourceMappingURL=httpResponse.d.ts.map