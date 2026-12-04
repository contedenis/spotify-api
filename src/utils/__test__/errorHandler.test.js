// @own
import { errorHandler } from '../errorHandler';
import { sessionExpiredError } from '../../services/session/auth';

jest.mock('axios', () => ({ create: () => ({}) }));

function thrownBy(error) {
  try {
    errorHandler(error);
  } catch (thrown) {
    return thrown;
  }
  throw new Error('errorHandler did not throw');
}

describe('errorHandler', () => {
  it('flags an expired session so the app logs out', () => {
    expect(thrownBy(sessionExpiredError())).toMatchObject({ serverError: true, message: null });
  });

  it('keeps the API message for ordinary errors', () => {
    const error = { response: { status: 404, data: { error: { status: 404, message: 'Not found' } } } };

    expect(thrownBy(error)).toEqual({ message: 'Not found', serverError: false, status: 404 });
  });
});
