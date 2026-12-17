// GitHub ile giriş, 2. adım: GitHub'ın döndürdüğü kodu erişim anahtarına çevirir ve
// yalnızca aynı alan adındaki panele (window.opener) iletir.

function page(status, payload) {
  // Mesaj içeriği JSON olarak gömülür; "<" kaçışlanır ki betik bloğu kırılamasın.
  const msg = JSON.stringify(`authorization:github:${status}:${JSON.stringify(payload)}`).replace(/</g, "\\u003c");
  const html = `<!doctype html><html lang="tr"><meta charset="utf-8"><title>Giriş</title>
<body style="font:15px sans-serif;padding:32px">${status === "success" ? "Giriş yapılıyor…" : "Giriş başarısız. Pencereyi kapatıp tekrar deneyin."}
<script>
(function () {
  var msg = ${msg};
  if (!window.opener) { return; }
  function receive(e) {
    if (e.origin !== window.location.origin) return;
    window.opener.postMessage(msg, e.origin);
    window.removeEventListener("message", receive, false);
    setTimeout(function () { window.close(); }, 300);
  }
  window.addEventListener("message", receive, false);
  window.opener.postMessage("authorizing:github", window.location.origin);
})();
</script></body></html>`;
  return new Response(html, {
    status: status === "success" ? 200 : 400,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "Set-Cookie": "hhk_oauth_state=; Path=/api; Max-Age=0; HttpOnly; Secure; SameSite=Lax",
      "Content-Security-Policy": "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; frame-ancestors 'none'",
      "Referrer-Policy": "no-referrer",
    },
  });
}

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const cookie = (request.headers.get("Cookie") || "").match(/(?:^|;\s*)hhk_oauth_state=([a-f0-9]+)/);

  if (!code || !state || !cookie || cookie[1] !== state) {
    return page("error", { message: "Geçersiz ya da süresi dolmuş giriş isteği." });
  }

  const res = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json", "User-Agent": "hhkproduction-cms" },
    body: JSON.stringify({
      client_id: env.GITHUB_CLIENT_ID,
      client_secret: env.GITHUB_CLIENT_SECRET,
      code,
      redirect_uri: `${url.origin}/api/callback`,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.access_token) {
    return page("error", { message: data.error_description || "GitHub erişim anahtarı vermedi." });
  }
  return page("success", { token: data.access_token, provider: "github" });
}
