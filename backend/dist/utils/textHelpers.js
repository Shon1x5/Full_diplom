"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.tokenize = exports.cleanText = void 0;
const cleanText = (text) => {
    return text
        .toLowerCase()
        .replace(/[^\p{L}\p{N}\s]/gu, ' ')
        .replace(/\s+/g, ' ')
        .trim();
};
exports.cleanText = cleanText;
const tokenize = (text) => {
    return (0, exports.cleanText)(text).split(' ').filter(word => word.length > 0);
};
exports.tokenize = tokenize;
//# sourceMappingURL=textHelpers.js.map