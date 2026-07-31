import { describe, expect, it } from 'vitest';
import { getApiError } from './api';

describe('getApiError', () => {
  it('returns a normal Error message', () => {
    expect(getApiError(new Error('Request failed'))).toBe('Request failed');
  });

  it('handles unknown thrown values', () => {
    expect(getApiError(null)).toBe('Unexpected error');
  });

  it('shows the first field validation error returned by the API', () => {
    const error = {
      isAxiosError: true,
      message: 'Request failed',
      response: {
        data: {
          success: false,
          error: {
            message: 'Invalid request',
            details: { fieldErrors: { password: ['Password must contain a symbol'] } },
          },
        },
      },
    };

    expect(getApiError(error)).toBe('Password must contain a symbol');
  });
});
