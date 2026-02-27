import { ParsingTask, Review, Product, User, ParsingTaskUpdate } from '../types';
export declare const dbQueries: {
    createUser(email: string, hashedPassword: string, role?: string): Promise<User>;
    findUserByEmail(email: string): Promise<User | null>;
    findUserById(id: number): Promise<User | null>;
    createProduct(marketplace: string, productUrl: string, productName?: string, productExternalId?: string): Promise<Product>;
    getProductById(id: number): Promise<Product | null>;
    updateProduct(productId: number, data: {
        product_name?: string | null;
        product_external_id?: string | null;
    }): Promise<void>;
    createReview(review: Omit<Review, "id" | "created_at">): Promise<Review>;
    getReviewsByProductId(productId: number, limit?: number, offset?: number, sentiment?: string): Promise<Review[]>;
    createParsingTask(userId: number, productId: number): Promise<ParsingTask>;
    updateParsingTask(taskId: number, updates: ParsingTaskUpdate): Promise<void>;
    updateParsingTaskProgress(taskId: number, progress: number, parsedReviews: number, status?: string): Promise<void>;
    getParsingTaskById(taskId: number): Promise<ParsingTask | null>;
    getUserTasks(userId: number): Promise<ParsingTask[]>;
    addDictionaryWord(type: string, word: string, weight?: number): Promise<void>;
    getDictionaryWords(type: string): Promise<Array<{
        word: string;
        weight: number;
    }>>;
    deleteDictionaryWord(type: string, word: string): Promise<void>;
};
//# sourceMappingURL=queries.d.ts.map