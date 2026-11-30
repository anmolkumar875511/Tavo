import { AppError } from './AppError.js';

// Edit forms send the version they opened with. If it moved, someone else saved first
export const assertFresh = (currentVersion, expectedVersion) => {
  if (expectedVersion !== undefined && expectedVersion !== currentVersion) {
    throw new AppError(
      'Someone else changed this while you were editing. Close this window and reopen it to see their changes.',
      409,
    );
  }
};
