import { SITE } from '../config';

export interface Video {
  id: string;
  titulo: string;
  fecha: Date;
  miniatura: string;
  url: string;
  descripcion: string;
}

const decode = (s: string) =>
  s
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");

const cache = new Map<string, Promise<Video[]>>();

function leerFeed(feed: string): Promise<Video[]> {
  if (!cache.has(feed)) {
    cache.set(feed, (async () => {
      try {
        const res = await fetch(feed, { signal: AbortSignal.timeout(10000) });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const xml = await res.text();
        return [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map(([, e]) => {
          const id = e.match(/<yt:videoId>([^<]+)<\/yt:videoId>/)?.[1] ?? '';
          const desc = decode(e.match(/<media:description>([\s\S]*?)<\/media:description>/)?.[1] ?? '').trim();
          return {
            id,
            titulo: decode(e.match(/<title>([^<]*)<\/title>/)?.[1] ?? ''),
            fecha: new Date(e.match(/<published>([^<]+)<\/published>/)?.[1] ?? Date.now()),
            miniatura: `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`,
            url: `https://www.youtube.com/watch?v=${id}`,
            descripcion: desc.split(/\n\s*\n/)[0].replace(/\s+/g, ' ').slice(0, 220),
          };
        }).filter((v) => v.id);
      } catch (err) {
        console.warn(`[youtube] No se pudo leer el feed ${feed}: ${err}`);
        return [];
      }
    })());
  }
  return cache.get(feed)!;
}

/**
 * Lee el feed RSS público del canal al construir la web. La web se
 * reconstruye a diario (ver .github/workflows/deploy.yml), así que los
 * vídeos nuevos aparecen solos. Si el feed no responde, devuelve [] y las
 * páginas muestran un enlace al canal.
 */
export function ultimosVideos(max = 6): Promise<Video[]> {
  const feed =
    process.env.YT_FEED_URL ??
    `https://www.youtube.com/feeds/videos.xml?channel_id=${SITE.youtube.channelId}`;
  return leerFeed(feed).then((v) => v.slice(0, max));
}

/** Vídeos de una lista de reproducción (series del canal). */
export function videosDeLista(playlistId: string, max = 4): Promise<Video[]> {
  const plantilla = process.env.YT_LISTA_URL ?? 'https://www.youtube.com/feeds/videos.xml?playlist_id={id}';
  return leerFeed(plantilla.replace('{id}', playlistId)).then((v) => v.slice(0, max));
}
