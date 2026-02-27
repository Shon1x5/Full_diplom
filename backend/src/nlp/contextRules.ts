export class ContextRules {
    static readonly RULES = [
        {
            name: 'double_negation',
            apply: (tokens: string[], sentiment: number): number => {
                // Подсчет отрицаний (не, нет, никогда)
                let negCount = 0;
                for (let i = 0; i < tokens.length; i++) {
                    if (tokens[i].match(/^(не|нет|ни|never|not)$/i)) {
                        negCount++;
                    }
                }
                return negCount % 2 === 0 ? Math.abs(sentiment) : sentiment;
            }
        },
        {
            name: 'exclamation',
            apply: (text: string, sentiment: number): number => {
                // Восклицательные знаки усиливают эмоцию
                const exclamationCount = (text.match(/!/g) || []).length;
                return sentiment * (1 + exclamationCount * 0.1);
            }
        },
        {
            name: 'caps',
            apply: (text: string, sentiment: number): number => {
                // Слова в верхнем регистре усиливают эмоцию
                const words = text.split(' ');
                const capsWords = words.filter(w => w === w.toUpperCase() && w.length > 2);
                return sentiment * (1 + capsWords.length * 0.2);
            }
        }
    ];

    static applyRules(text: string, tokens: string[], baseSentiment: number): number {
    let sentiment = baseSentiment;
    
    for (const rule of this.RULES) {
        if (rule.name === 'double_negation') {
            // Принудительно приводим типы
            sentiment = rule.apply(tokens as any, sentiment as any);
        } else {
            sentiment = rule.apply(text as any, sentiment as any);
        }
    }
    
    return Math.max(-1, Math.min(1, sentiment));
}
}