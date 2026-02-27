"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Tokenizer = void 0;
const textHelpers_1 = require("../utils/textHelpers");
class Tokenizer {
    static tokenize(text) {
        const cleaned = (0, textHelpers_1.cleanText)(text);
        const tokens = [];
        let position = 0;
        const words = cleaned.split(' ');
        for (const word of words) {
            if (word.length > 0) {
                tokens.push({
                    text: word,
                    position: position++,
                    isWord: true
                });
            }
        }
        return tokens;
    }
    static extractWords(text) {
        return this.tokenize(text)
            .filter(t => t.isWord)
            .map(t => t.text);
    }
}
exports.Tokenizer = Tokenizer;
//# sourceMappingURL=tokenizer.js.map