import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

import type { Plugin } from "vite";

const ID = "virtual:metadata";
const RESOLVED = "\0" + ID;

const MIME: Record<string, string> = {
  ".ico": "image/x-icon",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
};
const MANIFESTS = ["manifest.webmanifest", "manifest.json", "site.webmanifest"];

type Attrs = Record<string, string>;
type Img = { url: string; type?: string; width?: number; height?: number };

function imageSize(file: string, ext: string) {
  try {
    const b = fs.readFileSync(file);
    if (ext === ".png")
      return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
    if (ext === ".gif")
      return { width: b.readUInt16LE(6), height: b.readUInt16LE(8) };
    if (ext === ".jpg" || ext === ".jpeg") {
      for (let i = 2; i < b.length;) {
        if (b[i] !== 0xff) {
          i++;
          continue;
        }
        const m = b[i + 1];
        if (m && m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m))
          return {
            height: b.readUInt16BE(i + 5),
            width: b.readUInt16BE(i + 7),
          };
        i += 2 + b.readUInt16BE(i + 2);
      }
    }
  } catch {
    return null;
  }
}

export function publicMetadata(opts: { cacheBust?: boolean } = {}): Plugin {
  let publicDir = "";
  let base = "/";

  function scan() {
    const icons: Array<Attrs> = [];
    let manifest: string | null = null;
    let openGraphImage: Img | null = null;
    let twitterImage: Img | null = null;

    if (publicDir && fs.existsSync(publicDir)) {
      const files = fs
        .readdirSync(publicDir)
        .filter((f) => fs.statSync(path.join(publicDir, f)).isFile())
        .sort();

      const href = (f: string) =>
        base +
        f +
        (opts.cacheBust === false
          ? ""
          : "?v=" +
            createHash("md5")
              .update(fs.readFileSync(path.join(publicDir, f)))
              .digest("hex")
              .slice(0, 8));
      const img = (f: string): Img => {
        const ext = path.extname(f).toLowerCase();
        return {
          url: href(f),
          type: MIME[ext],
          ...imageSize(path.join(publicDir, f), ext),
        };
      };

      for (const f of files) {
        const ext = path.extname(f).toLowerCase();
        const stem = path.basename(f, ext).toLowerCase();

        if (!manifest && MANIFESTS.includes(f.toLowerCase())) {
          manifest = href(f);
          continue;
        }
        if (!MIME[ext]) continue;

        if (f.toLowerCase() === "favicon.ico") {
          icons.push({ rel: "icon", href: href(f), sizes: "any" });
          continue;
        }

        let m = stem.match(/^(?:favicon|icon)(?:[-_]?(\d+)x(\d+))?$/);
        if (m) {
          const tag: Attrs = { rel: "icon", href: href(f), type: MIME[ext] };
          if (ext === ".svg") tag.sizes = "any";
          else if (m[1]) tag.sizes = `${m[1]}x${m[2]}`;
          else {
            const s = imageSize(path.join(publicDir, f), ext);
            if (s) tag.sizes = `${s.width}x${s.height}`;
          }
          icons.push(tag);
          continue;
        }
        m = stem.match(/^(?:apple-touch-icon|apple-icon)(?:[-_]?(\d+)x(\d+))?/);
        if (m) {
          icons.push({
            rel: "apple-touch-icon",
            href: href(f),
            ...(m[1] && { sizes: `${m[1]}x${m[2]}` }),
          });
          continue;
        }
        if (
          (stem === "opengraph-image" || stem === "og-image") &&
          !openGraphImage
        )
          openGraphImage = img(f);
        if (stem === "twitter-image" && !twitterImage) twitterImage = img(f);
      }
    }
    return { icons, manifest, openGraphImage, twitterImage };
  }

  return {
    name: "public-metadata",

    configResolved(config) {
      publicDir = config.publicDir || "";
      base = config.base.startsWith("/") ? config.base : "/";
      if (!base.endsWith("/")) base += "/";
    },

    resolveId: (id) => (id === ID ? RESOLVED : null),

    load(id) {
      if (id !== RESOLVED) return null;
      return Object.entries(scan())
        .map(([k, v]) => `export const ${k} = ${JSON.stringify(v)};`)
        .join("\n");
    },

    configureServer(server) {
      if (!publicDir) return;
      server.watcher.add(publicDir);
      const onFs = (file: string) => {
        if (!path.resolve(file).startsWith(path.resolve(publicDir))) return;
        for (const env of Object.values(server.environments)) {
          const mod = env.moduleGraph.getModuleById(RESOLVED);
          if (mod) env.moduleGraph.invalidateModule(mod);
        }
        server.ws.send({ type: "full-reload" });
      };
      server.watcher.on("add", onFs).on("unlink", onFs).on("change", onFs);
    },
  };
}
