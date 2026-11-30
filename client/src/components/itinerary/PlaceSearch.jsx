import { useState } from 'react';
import { Input } from '../ui/Input.jsx';
import { usePlaceSearch } from '../../hooks/usePlaceSearch.js';
import { getErrorMessage } from '../../utils/errors.js';

export function PlaceSearch({ onPick, adding, addError }) {
  const [term, setTerm] = useState('');
  const { data: places, isFetching, error, tooShort, isWaiting } = usePlaceSearch(term);
  const busy = isFetching || isWaiting;

  let hint = null;
  if (tooShort) hint = 'Type at least 3 letters to search.';
  else if (busy) hint = 'Searching…';
  else if (error) hint = getErrorMessage(error);
  else if (places?.length === 0) hint = 'No places found. Try a different spelling.';

  return (
    <div>
      <Input
        label="Search a place"
        value={term}
        onChange={(e) => setTerm(e.target.value)}
        placeholder="Jaipur, Lisbon, Bali…"
        autoComplete="off"
        autoFocus
      />
      {hint && <p className="mt-3 text-sm text-muted">{hint}</p>}
      {addError && <p className="mt-3 text-sm text-danger">{getErrorMessage(addError)}</p>}

      {!busy && !tooShort && places?.length > 0 && (
        <ul className="mt-3 max-h-72 divide-y divide-line overflow-y-auto rounded-control border border-line">
          {places.map((place) => (
            <li key={place.id}>
              <button
                type="button"
                disabled={adding}
                onClick={() => onPick(place)}
                className="block w-full px-3 py-2.5 text-left transition-colors hover:bg-sunken disabled:opacity-50"
              >
                <span className="block text-sm font-medium">{place.name}</span>
                <span className="block truncate text-xs text-muted">{place.label}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
