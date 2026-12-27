import { useState } from "react";

export function useFeedPage<T>(items: T[], size: number) {
  const [selectedPage, setPage] = useState(1);
  const page = Math.min(selectedPage, Math.max(1, Math.ceil(items.length / size)));

  return {
    rows: items.slice((page - 1) * size, page * size),
    pagination: { page, size, total: items.length, onChange: setPage },
  };
}
