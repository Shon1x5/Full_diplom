export interface Token {
    text: string;
    position: number;
    isWord: boolean;
}
export declare class Tokenizer {
    static tokenize(text: string): Token[];
    static extractWords(text: string): string[];
}
//# sourceMappingURL=tokenizer.d.ts.map