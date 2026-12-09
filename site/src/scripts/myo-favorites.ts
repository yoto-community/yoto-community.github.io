import {
  recentFavoriteIcons,
  resolveFavoriteIcons,
  type FavoriteIconMeta,
} from '../lib/favorite-icons';
import { mountFavouriteSection, type FavouriteSectionConfig } from '../lib/favourite-section';

const section = document.querySelector<HTMLElement>('[data-myo-favorites]');

if (section) {
  const grid = section.querySelector<HTMLUListElement>('[data-myo-favorites-grid]');
  const allLink = section.querySelector<HTMLAnchorElement>('[data-myo-favorites-all]');
  const status = section.querySelector<HTMLElement>('[data-myo-favorites-status]');

  const favouritesUrl =
    section.dataset.favouritesUrl ?? 'https://yoto-community.github.io/icons-catalogue/favorites';
  const seeAllLabel = section.dataset.labelSeeAll ?? 'See all my favourites';
  const downloadLabel = section.dataset.labelDownload ?? 'Download';
  const openLabel = section.dataset.labelOpen ?? 'View in the catalogue';
  const unavailableLabel =
    section.dataset.labelUnavailable ??
    'Thumbnails could not be loaded right now. Open the catalogue to see your favourites.';

  /** Transparent 1×1 GIF: an `` that is hidden until the lookup succeeds. */
  const BLANK_PIXEL =
    'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

  function safeFilename(title: string): string {
    const cleaned = title.replace(/[\\/:*?"<>|]+/g, '-').trim();
    return cleaned || 'icon';
  }

  const config: FavouriteSectionConfig<FavoriteIconMeta> = {
    root: section,
    grid,
    allLink,
    status,
    type: 'icon',
    catalogueLink: () => favouritesUrl,
    seeAllLabel,
    openLabel,
    downloadLabel,
    unavailableLabel,
    recent: recentFavoriteIcons,
    resolve: (items, signal) =>
      resolveFavoriteIcons(items, (url, init) => fetch(url, init), signal),
    createTile: (item, openLabel) => {
      const li = document.createElement('li');
      const link = document.createElement('a');
      link.className = 'myo-favorite';
      link.href = favouritesUrl;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.setAttribute('aria-label', `${openLabel} — ${item.title}`);

      const thumb = document.createElement('span');
      thumb.className = 'myo-favorite-thumb is-empty';

      const img = document.createElement('img');
      img.src = BLANK_PIXEL;
      img.alt = '';
      img.width = 16;
      img.height = 16;
      img.hidden = true;
      thumb.append(img);

      const name = document.createElement('span');
      name.className = 'myo-favorite-name';
      name.textContent = item.title;

      link.append(thumb, name);
      li.append(link);

      img.addEventListener(
        'error',
        () => {
          img.hidden = true;
          thumb.classList.add('is-empty');
          link.href = favouritesUrl;
          link.removeAttribute('download');
          link.setAttribute(
            'aria-label',
            `${openLabel} — ${name.textContent ?? item.title}`,
          );
        },
        { once: true },
      );

      return { item, li, link, thumb, img, name };
    },
    applyMeta: (tile, meta, downloadLabel) => {
      if (!meta) {
        tile.link.href = favouritesUrl;
        tile.link.removeAttribute('download');
        tile.link.setAttribute('aria-label', `${openLabel} — ${tile.item.title}`);
        return;
      }

      tile.name.textContent = meta.title;
      tile.img.src = meta.preview;
      tile.img.hidden = false;
      tile.thumb.classList.remove('is-empty');
      tile.link.href = meta.download;
      tile.link.setAttribute('download', `${safeFilename(meta.title)}.png`);
      tile.link.setAttribute('aria-label', `${downloadLabel} — ${meta.title}`);
    },
  };

  mountFavouriteSection(config);
}
