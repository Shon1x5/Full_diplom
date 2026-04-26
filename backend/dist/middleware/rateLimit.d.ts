import { Request, Response, NextFunction } from 'express';
/**
 * Создаёт middleware с заданным лимитом запросов за окно времени.
 * @param maxRequests  максимальное кол-во запросов
 * @param windowMs     окно в миллисекундах
 */
export declare const createRateLimit: (maxRequests: number, windowMs: number) => (req: Request, _res: Response, next: NextFunction) => void;
/** 10 запросов в 15 минут — для auth */
export declare const authRateLimit: (req: Request, _res: Response, next: NextFunction) => void;
/** 20 запросов в 15 минут — для запуска парсинга */
export declare const parsingRateLimit: (req: Request, _res: Response, next: NextFunction) => void;
//# sourceMappingURL=rateLimit.d.ts.map