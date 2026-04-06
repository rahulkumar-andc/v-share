/**
 * Global error handler middleware.
 * Catches all errors and returns structured JSON responses.
 */
export function errorHandler(err, req, res, _next) {
    const statusCode = err.statusCode || 500;
    const message = err.message || 'An unexpected error occurred.';

    // Log server errors in development
    if (statusCode >= 500) {
        console.error(`[ERROR] ${new Date().toISOString()} - ${req.method} ${req.originalUrl}`);
        console.error(err.stack || err);
    }

    res.status(statusCode).json({
        error: statusCode >= 500 ? 'Internal Server Error' : 'Request Error',
        message: statusCode >= 500 && process.env.NODE_ENV === 'production'
            ? 'An unexpected error occurred. Please try again later.'
            : message,
        ...(process.env.NODE_ENV !== 'production' && { stack: err.stack }),
    });
}

export default errorHandler;
