// www.hhkproduction.com ve *.pages.dev olmayan diğer adlar → hhkproduction.com (301)
const PRIMARY = 'hhkproduction.com';

export async function onRequest(context) {
  const url = new URL(context.request.url);
  // Google Search Console sahiplik doğrulaması (kalıcı olarak kalmalı)
  if (url.pathname === '/google31692049834460f9.html') {
    return new Response('google-site-verification: google31692049834460f9.html', {
      headers: { 'content-type': 'text/html; charset=utf-8' },
    });
  }
  if (url.hostname === 'www.' + PRIMARY) {
    url.hostname = PRIMARY;
    return Response.redirect(url.toString(), 301);
  }
  return context.next();
}
