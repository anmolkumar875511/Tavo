import { useQuery } from '@tanstack/react-query';
import { searchPlacesRequest } from '../api/places.api.js';
import { useDebouncedValue } from './useDebouncedValue.js';

const MIN_LENGTH = 3;

export const usePlaceSearch = (term) => {
  const trimmed = term.trim();
  const query = useDebouncedValue(trimmed, 500);
  const result = useQuery({
    queryKey: ['places', query.toLowerCase()],
    queryFn: () => searchPlacesRequest(query),
    enabled: query.length >= MIN_LENGTH,
    staleTime: 10 * 60 * 1000,
    retry: false,
  });
  return {
    ...result,
    tooShort: trimmed.length < MIN_LENGTH,
    isWaiting: trimmed !== query && trimmed.length >= MIN_LENGTH,
  };
};
