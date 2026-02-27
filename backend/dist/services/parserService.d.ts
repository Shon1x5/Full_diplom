import { ParsingTask } from '../types';
export declare class ParserService {
    /**
     * Запуск парсинга отзывов
     */
    static startParsing(userId: number, productUrl: string, marketplace: string): Promise<ParsingTask>;
    /**
     * Фоновый процесс парсинга
     */
    private static runParsing;
    /**
     * Обработка одного отзыва
     */
    private static processReview;
    /**
     * Отправка прогресса через Socket.IO
     */
    private static emitProgress;
    /**
     * Отправка завершения
     */
    private static emitComplete;
    /**
     * Отправка ошибки
     */
    private static emitError;
    /**
     * Получение статуса задачи
     */
    static getTaskStatus(taskId: number): Promise<ParsingTask | null>;
    /**
     * Получение задач пользователя
     */
    static getUserTasks(userId: number): Promise<ParsingTask[]>;
}
//# sourceMappingURL=parserService.d.ts.map