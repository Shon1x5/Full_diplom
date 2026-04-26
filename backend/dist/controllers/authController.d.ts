import { Request, Response, NextFunction } from 'express';
export declare class AuthController {
    /**
     * POST /api/auth/register
     * Тело: { email, password, name? }
     */
    register(req: Request, res: Response, next: NextFunction): Promise<void>;
    /**
     * POST /api/auth/login
     * Тело: { email, password }
     */
    login(req: Request, res: Response, next: NextFunction): Promise<void>;
    /**
     * GET /api/auth/me
     * Требует Bearer-токен
     */
    getMe(req: Request, res: Response, next: NextFunction): Promise<void>;
}
export declare const authController: AuthController;
//# sourceMappingURL=authController.d.ts.map