import { create } from 'zustand';
import type { PortfolioItemRecord } from '../../../data/portfolio';
import { SPIRAL_BATCH_LIMIT, type ItemFilter } from '../../../lib/lab/constants';

export interface SpiralDataState {
  items: PortfolioItemRecord[];
  total: number;
  totalPages: number;
  loading: boolean;
  error: string | null;
  activeKey: string | null;
  seeded: boolean;
  requestSeq: number;
  focusedIndex: number;
  focusTheta: number;
}

export interface SpiralDataActions {
  seedInitial: (items: PortfolioItemRecord[], total: number, totalPages: number) => void;
  fetchBatch: (filter: ItemFilter, page: number) => Promise<void>;
  setFocusedIndex: (index: number) => void;
  setFocusTheta: (theta: number) => void;
  reset: () => void;
}

export type SpiralDataStore = SpiralDataState & SpiralDataActions;

function batchKey(filter: ItemFilter, page: number): string {
  return `${filter}:${Math.max(1, Math.floor(page))}`;
}

const INITIAL_DATA_STATE: SpiralDataState = {
  items: [],
  total: 0,
  totalPages: 1,
  loading: false,
  error: null,
  activeKey: null,
  seeded: false,
  requestSeq: 0,
  focusedIndex: 0,
  focusTheta: 0,
};

export const useSpiralDataStore = create<SpiralDataStore>((set, get) => ({
  ...INITIAL_DATA_STATE,

  seedInitial: (items, total, totalPages) => {
    const state = get();
    if (state.seeded) return;
    const capped = items.slice(0, SPIRAL_BATCH_LIMIT);
    set({
      items: capped,
      total: Math.max(0, total),
      totalPages: Math.max(1, totalPages),
      loading: false,
      error: null,
      activeKey: batchKey('ALL', 1),
      seeded: true,
      focusedIndex: 0,
    });
  },

  fetchBatch: async (filter, page) => {
    const safePage = Math.max(1, Math.floor(Number.isFinite(page) ? page : 1));
    const key = batchKey(filter, safePage);
    const current = get();

    // Avoid redundant fetch when the requested batch is already loaded cleanly.
    if (current.activeKey === key && current.error === null && !current.loading) {
      return;
    }

    const seq = current.requestSeq + 1;
    set({ loading: true, error: null, requestSeq: seq });

    try {
      const params = new URLSearchParams({
        type: filter,
        page: String(safePage),
        limit: String(SPIRAL_BATCH_LIMIT),
      });
      const response = await fetch(`/api/items?${params.toString()}`, {
        headers: { Accept: 'application/json' },
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const payload = (await response.json()) as {
        ok?: boolean;
        items?: PortfolioItemRecord[];
        total?: number;
        totalPages?: number;
      };

      // Ignore stale responses from earlier filter/page changes.
      if (get().requestSeq !== seq) return;

      const items = Array.isArray(payload.items)
        ? payload.items.slice(0, SPIRAL_BATCH_LIMIT)
        : [];
      const total = typeof payload.total === 'number' ? Math.max(0, payload.total) : items.length;
      const totalPages =
        typeof payload.totalPages === 'number'
          ? Math.max(1, payload.totalPages)
          : Math.max(1, Math.ceil(total / SPIRAL_BATCH_LIMIT));

      set({
        items,
        total,
        totalPages,
        loading: false,
        error: null,
        activeKey: key,
        seeded: true,
        focusedIndex: 0,
      });
    } catch (err) {
      if (get().requestSeq !== seq) return;
      set({
        loading: false,
        error: err instanceof Error ? err.message : 'Failed to load items',
      });
    }
  },

  setFocusedIndex: (index) =>
    set((state) => {
      const next = Math.max(0, Math.floor(Number.isFinite(index) ? index : 0));
      return state.focusedIndex === next ? state : { focusedIndex: next };
    }),

  setFocusTheta: (theta) =>
    set((state) => {
      const next = Number.isFinite(theta) ? theta : 0;
      return state.focusTheta === next ? state : { focusTheta: next };
    }),

  reset: () => set({ ...INITIAL_DATA_STATE }),
}));

export function getFeaturedProjects(
  items: PortfolioItemRecord[],
  maxCount = 4,
): PortfolioItemRecord[] {
  const projects = items.filter((item) => item.type === 'PROJECT');
  const featured = projects.filter((item) => item.isFeatured);
  const source = featured.length > 0 ? featured : projects;
  return source.slice(0, maxCount);
}
