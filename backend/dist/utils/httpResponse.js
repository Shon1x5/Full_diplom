"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendValidationError = exports.sendNotFound = exports.sendForbidden = exports.sendUnauthorized = exports.sendError = exports.sendSuccess = void 0;
const sendSuccess = (res, data, message, statusCode = 200) => {
    const response = {
        success: true,
        data,
        message,
        timestamp: new Date().toISOString()
    };
    res.status(statusCode).json(response);
};
exports.sendSuccess = sendSuccess;
const sendError = (res, error, statusCode = 500, details) => {
    const response = {
        success: false,
        error,
        timestamp: new Date().toISOString()
    };
    if (details && process.env.NODE_ENV === 'development') {
        response.data = { details };
    }
    res.status(statusCode).json(response);
};
exports.sendError = sendError;
const sendUnauthorized = (res, message = 'Unauthorized') => {
    (0, exports.sendError)(res, message, 401);
};
exports.sendUnauthorized = sendUnauthorized;
const sendForbidden = (res, message = 'Forbidden') => {
    (0, exports.sendError)(res, message, 403);
};
exports.sendForbidden = sendForbidden;
const sendNotFound = (res, message = 'Resource not found') => {
    (0, exports.sendError)(res, message, 404);
};
exports.sendNotFound = sendNotFound;
const sendValidationError = (res, errors) => {
    (0, exports.sendError)(res, 'Validation failed', 400, errors);
};
exports.sendValidationError = sendValidationError;
//# sourceMappingURL=httpResponse.js.map