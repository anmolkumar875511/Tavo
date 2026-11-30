export const getErrorMessage = (error) =>
  error?.response?.data?.message ??
  (error?.request ? 'Cannot reach the server. Check your connection' : error?.message) ??
  'Something went wrong';

export const getFieldErrors = (error) => error?.response?.data?.details ?? {};
