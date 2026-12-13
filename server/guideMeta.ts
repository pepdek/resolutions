/** Search engines and chat apps read the title before any script runs. */
const GUIDES: Record<string, [title: string, description: string]> = {
  "/how-it-works": ["New Year’s resolutions with friends: how it works", "One resolution, a trade, two friends and a weekly check-in. Free, no app."],
  "/ideas": ["New Year’s resolution ideas, each with a trade", "Resolution ideas with the thing you give up to make room for each one."],
  "/quitters-day": ["Quitter’s Day 2027 is January 8", "Recommit, shrink it, or bury it. Decide with two friends."],
  "/changelog": ["Changelog: Resolutions With Friends", "What changed and when."],
};
export const isGuide = (path: string) => Object.hasOwn(GUIDES, path);
export async function renderGuide(path: string, template: Response): Promise<Response> {
  const [title, description] = GUIDES[path];
  const html = (await template.text())
    .replace(/<title>[^<]*<\/title>/, `<title>${title}</title>`)
    .replace(/(<meta (?:name|property)="(?:og:)?title" content=")[^"]*/g, `$1${title}`)
    .replace(/(<meta (?:name|property)="(?:og:)?description" content=")[^"]*/g, `$1${description}`)
    .replace(/(<link rel="canonical" href="|<meta property="og:url" content=")[^"]*/g, `$1https://resolutionswithfriends.com${path}`);
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}
