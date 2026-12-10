import { SITE } from '../config';

export interface Video {
  id: string;
  titulo: string;
  fecha: Date;
  miniatura: string;
  url: string;
}

const decode = (s: string) =>
  s
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");

let cache: Promise<Video[]> | null = null;

/**
 * Lee el feed RSS público del canal al construir la web. La web se
 * reconstruye a diario (ver .github/workflows/deploy.yml), así que los
 * vídeos nuevos aparecen solos. Si el feed no responde, devuelve [] y las
 * páginas muestran un enlace al canal.
 */
export function ultimosVideos(max = 6): Promise<Video[]> {
  cache ??= (async () => {
    try {
      const feed =
        process.env.YT_FEED_URL ??
        `https://www.youtube.com/feeds/videos.xml?channel_id=${SITE.youtube.channelId}`;
      const res = await fetch(feed,
        { signal: AbortSignal.timeout(10000) },
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const xml = await res.text();
      return [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map(([, e]) => {
        const id = e.match(/<yt:videoId>([^<]+)<\/yt:videoId>/)?.[1] ?? '';
        return {
          id,
          titulo: decode(e.match(/<title>([^<]*)<\/title>/)?.[1] ?? ''),
          fecha: new Date(e.match(/<published>([^<]+)<\/published>/)?.[1] ?? Date.now()),
          miniatura: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
          url: `https://www.youtube.com/watch?v=${id}`,
        };
      }).filter((v) => v.id);
    } catch (err) {
      console.warn(`[youtube] No se pudo leer el feed del canal: ${err}`);
      return [];
    }
  })();
  return cache.then((v) => v.slice(0, max));
}
