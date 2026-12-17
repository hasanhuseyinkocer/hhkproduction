// GitHub ile giriş, 1. adım: kullanıcıyı GitHub onay sayfasına gönderir.
// Gerekli ortam değişkenleri (Cloudflare Pages > Settings > Variables): GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET

const ALLOWED_SCOPES = new Set(["repo", "public_repo", "read:user", "user:email"]);

export async function onRequestGet({ request, env }) {
  if (!env.GITHUB_CLIENT_ID) {
    return new Response("GITHUB_CLIENT_ID tanımlı değil.", { status: 500 });
  }
  const url = new URL(request.url);
  const requested = (url.searchParams.get("scope") || "public_repo,read:user").split(/[ ,]+/);
  const scope = requested.filter((s) => ALLOWED_SCOPES.has(s)).join(",") || "public_repo,read:user";
  const state = [...crypto.getRandomValues(new Uint8Array(24))].map((b) => b.toString(16).padStart(2, "0")).join("");

  const target = new URL("https://github.com/login/oauth/authorize");
  target.searchParams.set("client_id", env.GITHUB_CLIENT_ID);
  target.searchParams.set("redirect_uri", `${url.origin}/api/callback`);
  target.searchParams.set("scope", scope);
  target.searchParams.set("state", state);
  target.searchParams.set("allow_signup", "false");

  return new Response(null, {
    status: 302,
    headers: {
      Location: target.toString(),
      "Set-Cookie": `hhk_oauth_state=${state}; Path=/api; Max-Age=600; HttpOnly; Secure; SameSite=Lax`,
      "Cache-Control": "no-store",
    },
  });
}
