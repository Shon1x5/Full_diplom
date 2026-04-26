import { Request, Response, NextFunction } from 'express';
type ValidationRule = {
    field: string;
    required?: boolean;
    type?: 'string' | 'number' | 'boolean' | 'email' | 'url';
    min?: number;
    max?: number;
    pattern?: RegExp;
    custom?: (value: any) => boolean;
    message?: string;
};
export declare const validate: (rules: ValidationRule[]) => (req: Request, res: Response, next: NextFunction) => Promise<void>;
export declare const validationSchemas: {
    register: ({
        field: string;
        required: boolean;
        type: "email";
        message: string;
        min?: undefined;
    } | {
        field: string;
        required: boolean;
        type: "string";
        min: number;
        message: string;
    })[];
    login: ({
        field: string;
        required: boolean;
        type: "email";
        message: string;
    } | {
        field: string;
        required: boolean;
        type: "string";
        message: string;
    })[];
    startParsing: ({
        field: string;
        required: boolean;
        type: "url";
        message: string;
    } | {
        field: string;
        required: boolean;
        type: "string";
        message: string;
    })[];
    addDictionaryWord: ({
        field: string;
        required: boolean;
        type: "string";
        min: number;
        message: string;
    } | {
        field: string;
        required: boolean;
        type: "string";
        message: string;
        min?: undefined;
    })[];
};
export {};
//# sourceMappingURL=validator.d.ts.map