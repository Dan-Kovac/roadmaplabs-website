// Site photos: one list, with the credit and licence for each. All are free under the Unsplash License
// (https://unsplash.com/license): commercial use allowed, no permission or credit needed. We credit anyway,
// on /photo-credits (one fact, one home: this file).
//
// They're served from Unsplash's image CDN (images.unsplash.com), which resizes and converts them on the fly.
// To self-host later: download each `src` into public/photos/{id}.jpg and change `url()` below.

export type Photo = {
  id: string;
  src: string; // images.unsplash.com base URL, no query string
  page: string; // the photo's Unsplash page
  by: string; // photographer as credited on Unsplash
  alt: string;
  /** Focal point for object-position when cropped, e.g. '50% 30%'. */
  focus?: string;
};

export const PHOTOS = {
  'paperwork-review': {
    id: 'paperwork-review',
    src: 'https://images.unsplash.com/photo-1562564055-71e051d33c19',
    page: 'https://unsplash.com/photos/HJckKnwCXxQ',
    by: 'Gabrielle Henderson',
    alt: 'Two people at a desk going through printed documents, one making notes with a pen',
    focus: '50% 50%',
  },
  'whiteboard-process': {
    id: 'whiteboard-process',
    src: 'https://images.unsplash.com/photo-1532622785990-d2c36a76f5a6',
    page: 'https://unsplash.com/photos/26MJGnCM0Wc',
    by: 'Kaleidico',
    alt: 'Two people drawing a process flow on a whiteboard with markers',
    focus: '50% 45%',
  },
  'team-one-laptop': {
    id: 'team-one-laptop',
    src: 'https://images.unsplash.com/photo-1572021335469-31706a17aaef',
    page: 'https://unsplash.com/photos/Of_m3hMsoAA',
    by: 'Jud Mackrill',
    alt: 'Four colleagues gathered around one laptop at a table, smiling at the screen',
    focus: '50% 40%',
  },
  'warehouse-clipboard-chat': {
    id: 'warehouse-clipboard-chat',
    src: 'https://images.unsplash.com/photo-1666101043509-e9b60b6698d3',
    page: 'https://unsplash.com/photos/cnPFOFDfmcQ',
    by: 'Centre for Ageing Better',
    alt: 'Two warehouse staff talking through a job, one holding a clipboard',
    focus: '50% 35%',
  },
  'warehouse-aisle-walk': {
    id: 'warehouse-aisle-walk',
    src: 'https://images.unsplash.com/photo-1664382953403-fc1ac77073a0',
    page: 'https://unsplash.com/photos/ZlOlRnWk8zU',
    by: 'Centre for Ageing Better',
    alt: 'Two staff walking down a warehouse aisle with blue shelving, checking a clipboard',
    focus: '50% 55%',
  },
  'owner-laptop-coffee': {
    id: 'owner-laptop-coffee',
    src: 'https://images.unsplash.com/photo-1545184180-25d471fe75eb',
    page: 'https://unsplash.com/photos/PFC2fY9LE_g',
    by: 'Kyle Loftus',
    alt: 'A business owner in a cap working on a laptop with a coffee',
    focus: '55% 40%',
  },
  'three-at-laptop': {
    id: 'three-at-laptop',
    src: 'https://images.unsplash.com/photo-1603195827187-459ab02554a0',
    page: 'https://unsplash.com/photos/Qx7A7SChpnI',
    by: 'Cherrydeck',
    alt: 'Three people working through something together on one laptop in an office',
    focus: '50% 40%',
  },
  'desk-window-light': {
    id: 'desk-window-light',
    src: 'https://images.unsplash.com/photo-1448932223592-d1fc686e76ea',
    page: 'https://unsplash.com/photos/C3V88BOoRoM',
    by: 'Bench Accounting',
    alt: 'Someone working at a laptop on a wooden desk by a window',
    focus: '50% 50%',
  },
  'wall-process-map': {
    id: 'wall-process-map',
    src: 'https://images.unsplash.com/photo-1531403009284-440f080d1e12',
    page: 'https://unsplash.com/photos/qWwpHwip31M',
    by: 'Alvaro Reyes',
    alt: 'A hand pinning printed steps onto a process map on the wall',
    focus: '40% 50%',
  },
} satisfies Record<string, Photo>;

export type PhotoId = keyof typeof PHOTOS;

export const photo = (id: string): Photo | undefined => (PHOTOS as Record<string, Photo>)[id];

/** A sized, compressed URL from Unsplash's CDN. */
export const photoUrl = (p: Photo, w: number, h?: number, fm: 'webp' | 'jpg' = 'webp') =>
  `${p.src}?w=${w}${h ? `&h=${h}&fit=crop` : ''}&fm=${fm}&q=75`;

/** srcset across common widths. Height follows the given aspect ratio (w / h) when set. */
export const photoSrcset = (p: Photo, widths: number[], ratio?: number) =>
  widths.map((w) => `${photoUrl(p, w, ratio ? Math.round(w / ratio) : undefined)} ${w}w`).join(', ');
