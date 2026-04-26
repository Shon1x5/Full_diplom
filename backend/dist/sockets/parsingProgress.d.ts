export interface ProgressPayload {
    taskId: string;
    progress: number;
    parsedReviews: number;
    totalReviews: number;
    message: string;
    timestamp: Date;
}
export interface CompletePayload {
    taskId: string;
    productId: number;
    totalReviews: number;
    message: string;
    timestamp: Date;
}
export interface ErrorPayload {
    taskId: string;
    error: string;
    message: string;
    timestamp: Date;
}
/**
 * Отправить прогресс парсинга подписчикам комнаты задачи
 */
export declare const emitProgress: (taskId: string, progress: number, parsedReviews: number, totalReviews: number, message?: string) => void;
/**
 * Отправить событие успешного завершения парсинга
 */
export declare const emitComplete: (taskId: string, productId: number, totalReviews: number) => void;
/**
 * Отправить событие ошибки парсинга
 */
export declare const emitError: (taskId: string, error: string) => void;
/**
 * Отправить событие отмены задачи
 */
export declare const emitCancelled: (taskId: string) => void;
//# sourceMappingURL=parsingProgress.d.ts.map