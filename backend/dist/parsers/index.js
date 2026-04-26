"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.YandexParser = exports.OzonParser = exports.WildberriesParser = exports.BaseParser = void 0;
exports.getParser = getParser;
const baseParser_1 = require("./baseParser");
Object.defineProperty(exports, "BaseParser", { enumerable: true, get: function () { return baseParser_1.BaseParser; } });
const wildberriesParser_1 = require("./wildberriesParser");
Object.defineProperty(exports, "WildberriesParser", { enumerable: true, get: function () { return wildberriesParser_1.WildberriesParser; } });
const ozonParser_1 = require("./ozonParser");
Object.defineProperty(exports, "OzonParser", { enumerable: true, get: function () { return ozonParser_1.OzonParser; } });
const yandexParser_1 = require("./yandexParser");
Object.defineProperty(exports, "YandexParser", { enumerable: true, get: function () { return yandexParser_1.YandexParser; } });
function getParser(marketplace) {
    switch (marketplace.toLowerCase()) {
        case 'wildberries':
            return new wildberriesParser_1.WildberriesParser();
        case 'ozon':
            return new ozonParser_1.OzonParser();
        case 'yandex':
        case 'yandex_market':
            return new yandexParser_1.YandexParser();
        default:
            throw new Error(`Unsupported marketplace: ${marketplace}`);
    }
}
//# sourceMappingURL=index.js.map