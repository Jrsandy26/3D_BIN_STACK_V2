// Centralized error management service
export enum ErrorType {
  HTTP_400 = 400,
  HTTP_401 = 401,
  HTTP_403 = 403,
  HTTP_404 = 404,
  HTTP_429 = 429,
  HTTP_500 = 500,
  HTTP_503 = 503,
  NETWORK = 'NETWORK',
  TIMEOUT = 'TIMEOUT',
  UNKNOWN = 'UNKNOWN',
}

export interface AppError {
  type: ErrorType;
  message: string;
  traceId?: string;
  originalError?: any;
}

class ErrorService {
  public static handle(error: AppError) {
    // 1. Log to external services (Sentry, Datadog, etc.)
    this.logToTelemetry(error);

    // 2. Return user-friendly message
    return this.getUserFriendlyMessage(error);
  }

  private static logToTelemetry(error: AppError) {
    console.error(`[ErrorService] Trace: ${error.traceId || 'N/A'}`, error);
    // TODO: Integrate Sentry/Datadog here
  }

  private static getUserFriendlyMessage(error: AppError): string {
    switch (error.type) {
      case ErrorType.HTTP_401:
        return 'Your session has expired. Please log in again.';
      case ErrorType.HTTP_403:
        return 'You do not have permission to access this resource.';
      case ErrorType.HTTP_404:
        return 'The requested resource was not found.';
      case ErrorType.HTTP_429:
        return 'Too many requests. Please try again later.';
      case ErrorType.HTTP_500:
        return 'An internal server error occurred. We are working on it.';
      case ErrorType.HTTP_503:
        return 'The service is currently unavailable (maintenance).';
      case ErrorType.NETWORK:
        return 'Please check your internet connection.';
      case ErrorType.TIMEOUT:
        return 'The request timed out. Please try again.';
      default:
        return 'An unexpected error occurred.';
    }
  }
}

export default ErrorService;
