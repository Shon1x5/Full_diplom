import { PublicUser, UserWithPassword, UserCreate, UserUpdate, Product, ProductCreate, Review, ReviewCreate, ParsingTask, ParsingTaskUpdate, DictionaryWord } from '../types';
export declare const queries: {
    /**
     * Создание нового пользователя
     */
    createUser(userData: UserCreate): Promise<PublicUser>;
    /**
     * Поиск пользователя по email (с паролем для аутентификации)
     */
    findUserByEmailWithPassword(email: string): Promise<UserWithPassword | null>;
    /**
     * Поиск пользователя по email (публичные данные без пароля)
     */
    findUserByEmail(email: string): Promise<PublicUser | null>;
    /**
     * Поиск пользователя по ID (публичные данные без пароля)
     */
    findUserById(id: number): Promise<PublicUser | null>;
    /**
     * Поиск пользователя по ID (с паролем для внутренних операций)
     */
    findUserByIdWithPassword(id: number): Promise<UserWithPassword | null>;
    /**
     * Обновление данных пользователя
     */
    updateUser(userId: number, updates: UserUpdate): Promise<PublicUser | null>;
    /**
     * Получение всех пользователей
     */
    getAllUsers(): Promise<PublicUser[]>;
    /**
     * Удаление пользователя
     */
    deleteUser(userId: number): Promise<boolean>;
    /**
     * Создание нового продукта
     */
    createProduct(productData: ProductCreate): Promise<Product>;
    /**
     * Поиск продукта по ID
     */
    findProductById(id: number): Promise<Product | null>;
    /**
     * Поиск продукта по external_id
     */
    findProductByExternalId(externalId: string, marketplace: string): Promise<Product | null>;
    /**
     * Получение продуктов пользователя
     */
    getProductsByUserId(userId: number): Promise<Product[]>;
    /**
     * Обновление продукта
     */
    updateProduct(productId: number, updates: Partial<{
        name: string;
        brand: string;
        external_id: string;
        marketplace: string;
        url: string;
        user_id: number;
    }>): Promise<Product | null>;
    /**
     * Удаление продукта
     */
    deleteProduct(productId: number): Promise<boolean>;
    /**
     * Создание отзыва
     */
    createReview(reviewData: ReviewCreate): Promise<Review>;
    /**
     * Поиск отзыва по external_id
     */
    findReviewByExternalId(externalId: string, marketplace: string): Promise<Review | null>;
    /**
     * Получение отзывов по продукту
     */
    getReviewsByProductId(productId: number, options?: {
        limit?: number;
        offset?: number;
        sentiment?: string;
        startDate?: Date;
        endDate?: Date;
    }): Promise<Review[]>;
    /**
     * Количество отзывов по продукту
     */
    getReviewsCountByProductId(productId: number): Promise<number>;
    /**
     * Удаление отзыва
     */
    deleteReview(reviewId: number): Promise<boolean>;
    /**
     * Создание задачи парсинга
     */
    createParsingTask(taskData: {
        id: string;
        user_id: number;
        marketplace: string;
        product_url: string;
        status: string;
        progress: number;
        created_at: Date;
        updated_at: Date;
    }): Promise<void>;
    /**
     * Обновление задачи парсинга
     */
    updateParsingTask(taskId: string, updates: ParsingTaskUpdate): Promise<void>;
    /**
     * Получение задачи по ID
     */
    getParsingTaskById(taskId: string): Promise<ParsingTask | null>;
    /**
     * Получение задач пользователя
     */
    getUserTasks(userId: number): Promise<ParsingTask[]>;
    /**
     * Получение активных задач
     */
    getActiveTasks(userId?: number): Promise<ParsingTask[]>;
    /**
     * Удаление задачи парсинга
     */
    deleteParsingTask(taskId: string): Promise<boolean>;
    /**
     * Добавление слова в словарь
     */
    addDictionaryWord(type: string, word: string, weight?: number): Promise<void>;
    /**
     * Получение слов из словаря
     */
    getDictionaryWords(type: string): Promise<DictionaryWord[]>;
    /**
     * Получение всех словарей
     */
    getAllDictionaries(): Promise<Record<string, DictionaryWord[]>>;
    /**
     * Удаление слова из словаря
     */
    deleteDictionaryWord(type: string, word: string): Promise<boolean>;
    /**
     * Обновление веса слова в словаре
     */
    updateDictionaryWord(type: string, word: string, weight: number): Promise<boolean>;
    /**
     * Статистика по словарям
     */
    getDictionaryStats(): Promise<Record<string, number>>;
    /**
     * Общая статистика
     */
    getOverallStats(userId?: number): Promise<{
        totalReviews: number;
        totalProducts: number;
        positive: number;
        negative: number;
        neutral: number;
    }>;
    /**
     * Тренды тональности по дням
     */
    getSentimentTrends(startDate: Date, endDate: Date): Promise<Array<{
        date: string;
        positive: number;
        negative: number;
        neutral: number;
    }>>;
    /**
     * Получение последних отзывов
     */
    getRecentReviews(limit?: number, userId?: number): Promise<Review[]>;
};
//# sourceMappingURL=queries.d.ts.map