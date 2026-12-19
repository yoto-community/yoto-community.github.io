import {
  recentFavoritePodcasts,
  resolveFavoritePodcasts,
  type FavoritePodcastMeta,
} from '../lib/favorite-podcasts';
import { mountFavouriteSection, type FavouriteSectionConfig } from '../lib/favourite-section';
import type { Lang } from '../lib/routes';

const section = document.querySelector<HTMLElement>('[data-myo-favorite-podcasts]');

if (section) {
  const grid = section.querySelector<HTMLUListElement>('[data-myo-podcast-grid]');
  const allLink = section.querySelector<HTMLAnchorElement>('[data-myo-podcast-all]');
  const status = section.querySelector<HTMLElement>('[data-myo-podcast-status]');
  const lang: Lang = document.documentElement.lang === 'fr' ? 'fr' : 'en';

  const catalogueUrl =
    section.dataset.catalogueUrl ??
    'https://www.yoto-community.fr.eu.org/podcast-catalogue/en/favorites/';
  const seeAllLabel = section.dataset.labelSeeAll ?? 'See all my favourite podcasts';
  const openLabel = section.dataset.labelOpen ?? 'View the podcast';
  const unavailableLabel =
    section.dataset.labelUnavailable ??
    'Podcast details could not be loaded right now. Open the catalogue to see your favourites.';

  /** Transparent 1×1 GIF: an `` that is hidden until the lookup succeeds. */
  const BLANK_PIXEL =
    'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

  function initial(title: string): string {
    const first = Array.from(title.trim())[0];
    return first ? first.toUpperCase() : '?';
  }

  const config: FavouriteSectionConfig<FavoritePodcastMeta> = {
    root: section,
    grid,
    allLink,
    status,
    type: 'podcast',
    catalogueLink: () => catalogueUrl,
    seeAllLabel,
    openLabel,
    downloadLabel: openLabel,
    unavailableLabel,
    recent: recentFavoritePodcasts,
    resolve: (items, signal) =>
      resolveFavoritePodcasts(items, (url, init) => fetch(url, init), lang, signal),
    createTile: (item, openLabel) => {
      const li = document.createElement('li');
      const link = document.createElement('a');
      link.className = 'myo-podcast';
      link.href = catalogueUrl;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.setAttribute('aria-label', `${openLabel} — ${item.title}`);

      const thumb = document.createElement('span');
      thumb.className = 'myo-podcast-thumb is-empty';

      const fallback = document.createElement('span');
      fallback.className = 'myo-podcast-thumb-initial';
      fallback.setAttribute('aria-hidden', 'true');
      fallback.textContent = initial(item.title);

      const img = document.createElement('img');
      img.src = BLANK_PIXEL;
      img.alt = '';
      img.width = 56;
      img.height = 56;
      img.hidden = true;
      thumb.append(fallback, img);

      const name = document.createElement('span');
      name.className = 'myo-podcast-name';
      name.textContent = item.title;

      link.append(thumb, name);
      li.append(link);

      img.addEventListener(
        'error',
        () => {
          img.hidden = true;
          fallback.hidden = false;
          thumb.classList.add('is-empty');
        },
        { once: true },
      );

      return { item, li, link, thumb, img, initial: fallback, name };
    },
    applyMeta: (tile, meta) => {
      if (!meta) {
        tile.link.href = catalogueUrl;
        tile.link.setAttribute('aria-label', `${openLabel} — ${tile.item.title}`);
        return;
      }

      tile.name.textContent = meta.title;
      tile.initial!.textContent = initial(meta.title);
      tile.link.href = meta.url;
      tile.link.setAttribute('aria-label', `${openLabel} — ${meta.title}`);

      if (meta.image) {
        tile.img.src = meta.image;
        tile.img.hidden = false;
        tile.initial!.hidden = true;
        tile.thumb.classList.remove('is-empty');
      } else {
        tile.img.hidden = true;
        tile.initial!.hidden = false;
        tile.thumb.classList.add('is-empty');
      }
    },
  };

  mountFavouriteSection(config);
}
