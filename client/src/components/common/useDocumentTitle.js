import { useEffect } from 'react';

// Sets document.title for the current page ("Messages · CampusCircle").
export default function useDocumentTitle(title) {
  useEffect(() => {
    if (!title) return undefined;
    const previous = document.title;
    document.title = `${title} · CampusCircle`;
    return () => { document.title = previous; };
  }, [title]);
}
