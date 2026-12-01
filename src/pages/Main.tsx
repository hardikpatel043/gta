import { useEffect, useState } from 'react';
import type { Anchor } from '../lib/router';
import { scrollToAnchor } from '../lib/router';
import MapPage from './MapPage';
import Checklist from './Checklist';
import Highlights from '../components/Highlights';

/** Home: map on top, then what needs attention, then the full checklist. One search drives both. */
export default function Main({ spot, anchor }: { spot?: string; anchor?: Anchor }) {
  const [query, setQuery] = useState('');

  // Opening #checklist or #progress directly: scroll there once the page is drawn.
  useEffect(() => {
    if (anchor) requestAnimationFrame(() => scrollToAnchor(anchor));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="flex flex-col gap-10">
      <MapPage spot={spot} query={query} onQuery={setQuery} />
      <Highlights />
      <Checklist query={query} onClearQuery={() => setQuery('')} />
    </div>
  );
}
