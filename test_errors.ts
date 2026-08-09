import assert from 'assert';
import ErrorService, { ErrorType } from './src/services/ErrorService.js';
import { apiClient } from './src/services/apiClient.js';

// Mock window for Node environment
(global as any).window = {
  navigator: {
    onLine: true
  }
};

async function runTests() {
  console.log('Running Error Service Tests...');
  
  // Test 1: ErrorService mapping
  const msg404 = ErrorService.handle({ type: ErrorType.HTTP_404, message: 'Not Found' });
  assert.equal(msg404, 'The requested resource was not found.', '404 message mismatch');

  const msg500 = ErrorService.handle({ type: ErrorType.HTTP_500, message: 'Server Error' });
  assert.equal(msg500, 'An internal server error occurred. We are working on it.', '500 message mismatch');

  const msg429 = ErrorService.handle({ type: ErrorType.HTTP_429, message: 'Rate Limit' });
  assert.equal(msg429, 'Too many requests. Please try again later.', '429 message mismatch');

  console.log('✅ ErrorService correctly maps errors.');

  // Test 2: apiClient HTTP errors
  global.fetch = async (url: string | URL | Request, init?: RequestInit) => {
    const urlStr = url.toString();
    if (urlStr === '/api/401') {
      return { ok: false, status: 401, headers: new Headers() } as Response;
    }
    if (urlStr === '/api/500') {
      return { ok: false, status: 500, headers: new Headers() } as Response;
    }
    if (urlStr === '/api/success') {
      return { ok: true, status: 200, headers: new Headers(), json: async () => ({ data: 'ok' }) } as Response;
    }
    return { ok: false, status: 404, headers: new Headers() } as Response;
  };

  try {
    await apiClient('/api/401');
    assert.fail('Should have thrown an error for 401');
  } catch (err: any) {
    assert.equal(err.type, ErrorType.HTTP_401, 'Expected HTTP_401');
  }

  try {
    await apiClient('/api/500');
    assert.fail('Should have thrown an error for 500');
  } catch (err: any) {
    assert.equal(err.type, ErrorType.HTTP_500, 'Expected HTTP_500');
  }
  
  const successRes = await apiClient('/api/success');
  assert.deepEqual(successRes, { data: 'ok' }, 'Expected successful response');

  console.log('✅ apiClient correctly handles fetch responses.');

  console.log('All tests passed successfully! 🚀');
}

runTests().catch(err => {
  console.error('Test failed:', err);
  process.exit(1);
});
