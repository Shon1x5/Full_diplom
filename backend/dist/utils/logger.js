"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.logger = exports.LogLevel = void 0;
var LogLevel;
(function (LogLevel) {
    LogLevel[LogLevel["DEBUG"] = 0] = "DEBUG";
    LogLevel[LogLevel["INFO"] = 1] = "INFO";
    LogLevel[LogLevel["WARN"] = 2] = "WARN";
    LogLevel[LogLevel["ERROR"] = 3] = "ERROR";
})(LogLevel || (exports.LogLevel = LogLevel = {}));
const currentLevel = process.env.NODE_ENV === 'production' ? LogLevel.INFO : LogLevel.DEBUG;
exports.logger = {
    debug: (...args) => {
        if (currentLevel <= LogLevel.DEBUG) {
            console.log('\x1b[36m[DEBUG]\x1b[0m', ...args);
        }
    },
    info: (...args) => {
        if (currentLevel <= LogLevel.INFO) {
            console.log('\x1b[32m[INFO]\x1b[0m', ...args);
        }
    },
    warn: (...args) => {
        if (currentLevel <= LogLevel.WARN) {
            console.log('\x1b[33m[WARN]\x1b[0m', ...args);
        }
    },
    error: (...args) => {
        if (currentLevel <= LogLevel.ERROR) {
            console.log('\x1b[31m[ERROR]\x1b[0m', ...args);
        }
    }
};
//# sourceMappingURL=logger.js.map