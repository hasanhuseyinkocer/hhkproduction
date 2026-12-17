# hhkproduction

Hasan Hüseyin Koçer'in mimarlık portfolyosu. https://hhkproduction.com

- Site: [Eleventy](https://www.11ty.dev/) ile üretilen statik sayfalar, Cloudflare Pages üzerinde.
- Panel: https://hhkproduction.com/admin ([Decap CMS](https://decapcms.org/), GitHub hesabıyla giriş).
- İçerik: `src/projeler/*.md` (projeler), `src/_data/site.json` (site metinleri), `src/_data/cv.json` (özgeçmiş), `src/uploads/` (yüklenen görseller).

## Roller
- **Sahip** (bu deponun sahibi): panelde değişiklik yapar, “Yayınla” ile siteye çıkarır.
- **Yetkili** (depoya yazma yetkisi olmayan bir GitHub hesabı): panele kendi GitHub hesabıyla girer, yaptığı değişiklikler sahibe öneri (pull request) olarak gider. Sahip panelin “İş akışı” bölümünden ya da GitHub'dan onaylamadan siteye çıkmaz.

## Yerelde çalıştırma
```
npm install
npm run dev
```

## Cloudflare Pages ayarları
- Build command: `npm run build`
- Output directory: `_site`
- Ortam değişkenleri: `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` (GitHub OAuth App, callback: `https://hhkproduction.com/api/callback`), `NODE_VERSION=22`
