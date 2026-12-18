import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import Image from "@11ty/eleventy-img";

const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

/** Panelden gelen "/uploads/x.jpg" yolunu kaynak dosyaya çevirir. */
const srcPath = (p) => (p ? path.join("src", decodeURIComponent(String(p).replace(/^\/+/, ""))) : "");

/** Görseli 700/1400/2400 px WebP olarak üretir; meta bilgisini döner. Dosya yoksa null. */
async function imageMeta(p) {
  const file = srcPath(p);
  if (!file || !fs.existsSync(file)) return null;
  const meta = await Image(file, {
    widths: [700, 1400, 2400],
    formats: ["webp"],
    outputDir: "_site/img/",
    urlPath: "/img/",
    sharpWebpOptions: { quality: 84 },
    filenameFormat: (id, src, width, format) => `${path.parse(src).name.replace(/[^a-z0-9-]/gi, "-").toLowerCase()}-${id}-${width}.${format}`,
  });
  const list = meta.webp;
  return { list, full: list[list.length - 1], md: list[Math.min(1, list.length - 1)], sm: list[0] };
}

function imgTag(m, { alt = "", sizes = "100vw", cls = "", lazy = true, pick = "md" } = {}) {
  const srcset = m.list.map((v) => `${v.url} ${v.width}w`).join(", ");
  const main = m[pick] || m.md;
  return `<img src="${main.url}" srcset="${srcset}" sizes="${esc(sizes)}" width="${m.full.width}" height="${m.full.height}" alt="${esc(alt)}"${cls ? ` class="${cls}"` : ""}${lazy ? ' loading="lazy" decoding="async"' : ""}>`;
}

const voidTag = (title) =>
  `<span class="void" role="img" aria-label="${esc(title)} için henüz görsel eklenmedi"><svg viewBox="0 0 400 300" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0L400 300M400 0L0 300"/></svg><span class="void__label">Görsel bekleniyor</span></span>`;

export default function (eleventyConfig) {
  // Önbellek kırıcı: dosya içeriğinin kısa özeti (değişince URL değişir)
  eleventyConfig.addFilter("v", (path) => {
    try {
      const buf = fs.readFileSync("src" + path);
      return path + "?v=" + crypto.createHash("sha1").update(buf).digest("hex").slice(0, 10);
    } catch (e) { return path; }
  });
  eleventyConfig.addPassthroughCopy({ "src/assets": "assets" });
  eleventyConfig.addPassthroughCopy({ "src/admin": "admin" });
  eleventyConfig.addPassthroughCopy({ "src/_headers": "_headers" });
  eleventyConfig.addPassthroughCopy({ "src/_redirects": "_redirects" });
  eleventyConfig.addPassthroughCopy({ "src/uploads/*.pdf": "uploads" });
  eleventyConfig.ignores.add("src/admin/**");

  // Proje metinlerinde HTML kapalı: yalnızca Markdown.
  eleventyConfig.amendLibrary("md", (md) => md.set({ html: false, linkify: true, typographer: false }));

  eleventyConfig.addCollection("projects", (api) =>
    api
      .getFilteredByGlob("src/projeler/*.md")
      .filter((p) => p.data.published !== false)
      .sort((a, b) => (a.data.order ?? 999) - (b.data.order ?? 999) || String(b.data.year).localeCompare(String(a.data.year)))
  );

  eleventyConfig.addFilter("esc", esc);
  eleventyConfig.addFilter("paragraphs", (t) =>
    String(t ?? "").trim() === ""
      ? ""
      : String(t).trim().split(/\n{2,}/).map((b) => `<p>${esc(b.trim()).replace(/\n/g, "<br>")}</p>`).join("")
  );
  eleventyConfig.addFilter("safeUrl", (u) => (/^https?:\/\//i.test(String(u ?? "").trim()) ? String(u).trim() : ""));
  eleventyConfig.addFilter("videoEmbed", (u) => {
    u = String(u ?? "");
    let m = u.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
    if (m) return `https://www.youtube-nocookie.com/embed/${m[1]}?rel=0`;
    m = u.match(/vimeo\.com\/(?:video\/)?(\d+)/);
    return m ? `https://player.vimeo.com/video/${m[1]}?dnt=1` : "";
  });
  eleventyConfig.addFilter("pad2", (n) => String(n).padStart(2, "0"));
  eleventyConfig.addFilter("trDate", () => new Date().toLocaleDateString("tr-TR", { timeZone: "Europe/Istanbul", day: "2-digit", month: "2-digit", year: "numeric" }));
  eleventyConfig.addFilter("year", () => new Date().getFullYear());
  eleventyConfig.addFilter("stripCoords", (s) => String(s ?? "").replace(/\s+[\d.,]+°.*$/u, ""));
  eleventyConfig.addFilter("lower", (s) => String(s ?? "").toLocaleLowerCase("tr-TR"));
  eleventyConfig.addFilter("uniqueCats", (list) => [...new Set(list.map((p) => p.data.category).filter(Boolean))]);
  eleventyConfig.addFilter("featured", (list) => {
    const f = list.filter((p) => p.data.featured);
    return f.length ? f : list.slice(0, 3);
  });
  eleventyConfig.addFilter("nextProject", (list, url) => {
    const i = list.findIndex((p) => p.url === url);
    return list.length > 1 && i >= 0 ? list[(i + 1) % list.length] : null;
  });
  eleventyConfig.addFilter("indexOf", (list, url) => list.findIndex((p) => p.url === url) + 1);
  eleventyConfig.addFilter("cvGroups", (entries, labels) =>
    Object.keys(labels)
      .map((k) => ({ key: k, label: labels[k], items: (entries || []).filter((e) => e.section === k) }))
      .filter((g) => g.items.length)
  );
  eleventyConfig.addFilter("galleryKinds", (images) => [...new Set((images || []).map((i) => i.kind || "render"))]);

  // <img> ya da yer tutucu
  eleventyConfig.addAsyncShortcode("cover", async (src, title, sizes, pick = "md", lazy = true) => {
    const m = await imageMeta(src);
    return m ? imgTag(m, { alt: title, sizes, pick, lazy }) : voidTag(title);
  });
  eleventyConfig.addAsyncShortcode("photo", async (src, alt, sizes) => {
    const m = await imageMeta(src);
    return m ? imgTag(m, { alt, sizes, lazy: false }) : "";
  });
  eleventyConfig.addAsyncShortcode("ogImage", async (src) => {
    const m = await imageMeta(src);
    return m ? m.md.url : "";
  });
  // Proje galerisindeki tek bir levha
  eleventyConfig.addAsyncShortcode("plate", async (img, n, title, kinds) => {
    const m = await imageMeta(img.image);
    if (!m) return "";
    const kind = img.kind || "render";
    const label = kinds[kind] || "";
    const wide = m.full.width > m.full.height * 1.45;
    const cap = img.caption || "";
    const alt = cap || `${title}, ${label.toLocaleLowerCase("tr-TR")}`;
    return `<li class="plate${wide ? " plate--wide" : ""}" data-kind="${esc(kind)}">
<button type="button" class="plate__btn" data-full="${m.full.url}" data-caption="${esc(label + (cap ? ", " + cap : ""))}" aria-label="Büyüt: ${esc(cap || label)}">${imgTag(m, { alt, sizes: wide ? "(min-width: 900px) 90vw, 100vw" : "(min-width: 900px) 45vw, 100vw" })}</button>
<p class="plate__cap"><span>Şekil ${String(n).padStart(2, "0")}</span> ${esc(label)}${cap ? ": " + esc(cap) : ""}</p></li>`;
  });

  return {
    dir: { input: "src", output: "_site", includes: "_includes", data: "_data" },
    templateFormats: ["njk", "md"],
    markdownTemplateEngine: false,
    htmlTemplateEngine: "njk",
  };
}
