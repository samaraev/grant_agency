import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';

function usePublicCatalog(action, { limit, filters = {}, enabled = true }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const filtersJson = JSON.stringify(filters);

  useEffect(() => {
    let alive = true;
    if (!enabled) {
      setLoading(false);
      return () => {
        alive = false;
      };
    }
    setLoading(true);
    setError(null);
    base44.functions
      .invoke('publicCatalog', { action, limit, filters: JSON.parse(filtersJson) })
      .then(({ data }) => {
        if (!Array.isArray(data?.items)) throw new Error('Public catalog returned an invalid response');
        if (alive) setItems(data.items);
      })
      .catch((cause) => {
        if (!alive) return;
        setItems([]);
        setError(cause instanceof Error ? cause : new Error('Catalog request failed'));
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [action, enabled, filtersJson, limit]);

  return { items, loading, error };
}

export function useBuildingList({ limit = 60, filters = {} } = {}) {
  const { items, loading, error } = usePublicCatalog('buildings', { limit, filters });

  return { buildings: items, loading, error };
}

export function usePropertyList({ limit = 200, filters = {}, enabled = true } = {}) {
  const { items, loading, error } = usePublicCatalog('properties', { limit, filters, enabled });

  return { properties: items, loading, error };
}

export function useBuilding(id) {
  const [building, setBuilding] = useState(null);
  const [apartmentNotes, setApartmentNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError(null);
    setBuilding(null);
    setApartmentNotes([]);
    base44.functions
      .invoke('publicCatalog', { action: 'building', id })
      .then(({ data }) => {
        if (alive) {
          setBuilding(data?.building || null);
          setApartmentNotes(Array.isArray(data?.apartmentNotes) ? data.apartmentNotes : []);
        }
      })
      .catch((cause) => {
        if (!alive) return;
        if (cause?.response?.status === 404) {
          setBuilding(null);
          setApartmentNotes([]);
          return;
        }
        setError(cause instanceof Error ? cause : new Error('Building request failed'));
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [id]);

  return { building, apartmentNotes, loading, error };
}

export default useBuildingList;