// The works' images, from packs (tools/build.mjs packs them as Wunderkammer does: twelve images to
// a file, data/packs/index.json saying where each is). All the packs are fetched at the start
// (about three megabytes), each image becomes a Blob URL, and the game never waits for one later.

const urls = new Map();

/** Loads every pack; `progress(done, total)` as they come. Resolves to the number of images. */
export async function loadImages(progress = () => {}) {
  const res = await fetch('data/packs/index.json');
  if (!res.ok) throw new Error(`data/packs/index.json: ${res.status}`);
  const index = await res.json();
  let done = 0;
  const total = index.imagePacks.length;
  progress(0, total);
  await Promise.all(index.imagePacks.map(async (name, p) => {
    let buf = null;
    for (let tries = 0; tries < 3 && !buf; tries++) {
      try {
        const r = await fetch(`data/packs/${name}`);
        if (r.ok) buf = await r.arrayBuffer();
      } catch { /* try again */ }
    }
    if (buf) {
      for (const [id, [q, off, len]] of Object.entries(index.images)) {
        if (q === p) urls.set(id, URL.createObjectURL(new Blob([buf.slice(off, off + len)], { type: 'image/webp' })));
      }
    }
    progress(++done, total);
  }));
  return urls.size;
}

/** A work's image URL (a soft blank if its pack could not be loaded). */
export const imageUrl = (id) => urls.get(id) || 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 4 3%22%3E%3Crect width=%224%22 height=%223%22 fill=%22%23f3e6d0%22/%3E%3C/svg%3E';
export const hasImage = (id) => urls.has(id);
