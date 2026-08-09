import ErrorService, { ErrorType, AppError } from './ErrorService';

interface FetchOptions extends RequestInit {
  timeout?: number;
}

/**
 * A production-grade wrapper around native fetch that handles timeouts, 
 * standardizes error responses, and integrates with the centralized ErrorService.
 */
export async function apiClient(endpoint: string, options: FetchOptions = {}) {
  const { timeout = 8000, ...customConfig } = options;
  
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeout);

  const config: RequestInit = {
    ...customConfig,
    signal: controller.signal,
    headers: {
      'Content-Type': 'application/json',
      ...customConfig.headers,
    },
  };

  try {
    const response = await fetch(endpoint, config);
    clearTimeout(id);

    if (!response.ok) {
      // Determine error type based on status code
      let errorType = ErrorType.UNKNOWN;
      if (response.status === 401) errorType = ErrorType.HTTP_401;
      else if (response.status === 403) errorType = ErrorType.HTTP_403;
      else if (response.status === 404) errorType = ErrorType.HTTP_404;
      else if (response.status === 429) errorType = ErrorType.HTTP_429;
      else if (response.status >= 500 && response.status < 600) {
        errorType = response.status === 503 ? ErrorType.HTTP_503 : ErrorType.HTTP_500;
      }

      const appError: AppError = {
        type: errorType,
        message: `HTTP Error ${response.status}`,
        traceId: response.headers.get('x-trace-id') || undefined,
      };
      
      ErrorService.handle(appError);
      throw appError;
    }

    // Attempt to parse JSON
    try {
      return await response.json();
    } catch {
      return null;
    }
  } catch (err: any) {
    clearTimeout(id);
    
    let errorType = ErrorType.UNKNOWN;
    if (err.name === 'AbortError') {
      errorType = ErrorType.TIMEOUT;
    } else if (!window.navigator.onLine) {
      errorType = ErrorType.NETWORK;
    } else if (err.type) {
      // Already handled AppError
      throw err;
    }

    const appError: AppError = {
      type: errorType,
      message: err.message || 'Network request failed',
      originalError: err
    };
    
    ErrorService.handle(appError);
    throw appError;
  }
}
