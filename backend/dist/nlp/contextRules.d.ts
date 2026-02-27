export declare class ContextRules {
    static readonly RULES: ({
        name: string;
        apply: (tokens: string[], sentiment: number) => number;
    } | {
        name: string;
        apply: (text: string, sentiment: number) => number;
    })[];
    static applyRules(text: string, tokens: string[], baseSentiment: number): number;
}
//# sourceMappingURL=contextRules.d.ts.map