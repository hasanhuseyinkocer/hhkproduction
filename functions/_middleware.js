// www.hhkproduction.com ve *.pages.dev olmayan diğer adlar → hhkproduction.com (301)
const PRIMARY = 'hhkproduction.com';

export async function onRequest(context) {
  const url = new URL(context.request.url);
  if (url.hostname === 'www.' + PRIMARY) {
    url.hostname = PRIMARY;
    return Response.redirect(url.toString(), 301);
  }
  return context.next();
}
