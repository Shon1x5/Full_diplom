"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ContextRules = void 0;
class ContextRules {
    static applyRules(text, tokens, baseSentiment) {
        let sentiment = baseSentiment;
        for (const rule of this.RULES) {
            if (rule.name === 'double_negation') {
                // Принудительно приводим типы
                sentiment = rule.apply(tokens, sentiment);
            }
            else {
                sentiment = rule.apply(text, sentiment);
            }
        }
        return Math.max(-1, Math.min(1, sentiment));
    }
}
exports.ContextRules = ContextRules;
ContextRules.RULES = [
    {
        name: 'double_negation',
        apply: (tokens, sentiment) => {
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
        apply: (text, sentiment) => {
            // Восклицательные знаки усиливают эмоцию
            const exclamationCount = (text.match(/!/g) || []).length;
            return sentiment * (1 + exclamationCount * 0.1);
        }
    },
    {
        name: 'caps',
        apply: (text, sentiment) => {
            // Слова в верхнем регистре усиливают эмоцию
            const words = text.split(' ');
            const capsWords = words.filter(w => w === w.toUpperCase() && w.length > 2);
            return sentiment * (1 + capsWords.length * 0.2);
        }
    }
];
//# sourceMappingURL=contextRules.js.map