/**
 * Shared orchestration for the MYO favourites sections (icons and podcasts).
 *
 * The two sections were near-copies: read the toolkit, fall back to the legacy
 * catalogue favourites, render tiles, then resolve thumbnails against the
 * catalogue independently of each other. This module owns that shared flow so
 * a fix lands in both sections at once. Each caller still builds its own tiles
 * and applies its own meta, because the icon and podcast catalogues expose
 * different shapes and the thumbnail markup differs (16×16 vs 56×56 with a
 * letter fallback).
 *
 * `TMeta` is the per-caller catalogue meta shape, so neither section is forced
 * into the other's fields.
 */
import {
  LEGACY_TOOLKIT_KEYS,
  TOOLKIT_EVENT,
  TOOLKIT_KEY,
  legacyToolkit,
  readToolkit,
  type ToolkitItem,
} from './toolkit';

export interface FavouriteTile {
  item: ToolkitItem;
  li: HTMLLIElement;
  link: HTMLAnchorElement;
  thumb: HTMLSpanElement;
  img: HTMLImageElement;
  name: HTMLSpanElement;
  /** Only set by the podcast section (letter fallback when no cover image). */
  initial?: HTMLSpanElement;
}

export interface FavouriteSectionConfig<TMeta> {
  root: HTMLElement;
  grid: HTMLUListElement | null;
  allLink: HTMLAnchorElement | null;
  status: HTMLElement | null;
  /** `type` decides whether the toolkit or the legacy catalogue is the source. */
  type: 'icon' | 'podcast';
  catalogueLink: () => string;
  seeAllLabel: string;
  openLabel: string;
  downloadLabel: string;
  unavailableLabel: string;
  /** Most recent favourites of this type, capped for the guide. */
  recent: (items: ToolkitItem[]) => ToolkitItem[];
  /** Resolve thumbnails for `items`, one payload per catalogue lookup. */
  resolve: (
    items: ToolkitItem[],
    signal: AbortSignal,
  ) => Promise<Array<{ item: ToolkitItem; meta: TMeta | null }>>;
  /** Build the DOM tile for an item (each caller wires its own image errors). */
  createTile: (item: ToolkitItem, openLabel: string) => FavouriteTile;
  /** Apply resolved meta to a tile; `null` meta falls back to the catalogue link. */
  applyMeta: (tile: FavouriteTile, meta: TMeta | null, downloadLabel: string) => void;
}

export function mountFavouriteSection<TMeta>(config: FavouriteSectionConfig<TMeta>): void {
  const {
    root,
    grid,
    allLink,
    status,
    type,
    catalogueLink,
    seeAllLabel,
    openLabel,
    downloadLabel,
    unavailableLabel,
    recent,
    resolve,
    createTile,
    applyMeta,
  } = config;

  let request: AbortController | null = null;
  let generation = 0;

  function hideSection(): void {
    request?.abort();
    request = null;
    generation += 1;
    grid?.replaceChildren();
    if (status) {
      status.textContent = '';
      status.hidden = true;
    }
    root.hidden = true;
  }

  async function refresh(): Promise<void> {
    const toolkit = readToolkit();
    const source = toolkit.items.some((item) => item.type === type)
      ? toolkit.items
      : legacyToolkit().items;
    const count = source.filter((item) => item.type === type).length;
    const items = recent(source);

    if (items.length === 0) {
      hideSection();
      return;
    }

    root.hidden = false;
    if (allLink) {
      allLink.href = catalogueLink();
      allLink.textContent = `${seeAllLabel} (${count})`;
    }
    if (status) {
      status.textContent = '';
      status.hidden = true;
    }

    const tiles = items.map((item) => createTile(item, openLabel));
    grid?.replaceChildren(...tiles.map((tile) => tile.li));

    const token = ++generation;
    const nextRequest = new AbortController();
    request?.abort();
    request = nextRequest;
    const timeout = window.setTimeout(() => nextRequest.abort(), 5000);

    const results = await resolve(items, nextRequest.signal);
    window.clearTimeout(timeout);
    if (token !== generation) return;
    request = null;

    results.forEach((result, index) => {
      const tile = tiles[index];
      if (tile) applyMeta(tile, result.meta, downloadLabel);
    });

    if (status && results.every((result) => result.meta === null)) {
      status.textContent = unavailableLabel;
      status.hidden = false;
    }
  }

  window.addEventListener('storage', (event) => {
    if (
      event.key === TOOLKIT_KEY ||
      (event.key !== null && LEGACY_TOOLKIT_KEYS.some((legacy) => legacy.key === event.key))
    ) {
      void refresh();
    }
  });

  window.addEventListener(TOOLKIT_EVENT, () => void refresh());

  void refresh();
}
