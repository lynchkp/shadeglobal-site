// Old WordPress URLs from the previous shadeglobal.com, mapped to their new homes
// so links in search results, social posts and press articles keep working.

const ATHLETE_SLUGS: Record<string, string> = {
  'colin-duffy-climbing': 'colin-duffy',
  'daryl-homer': 'daryl-homer',
  'david-boudia': 'david-boudia',
  'emma-hunt-climbing': 'emma-hunt',
  'ilia-malinin-figure-skating': 'ilia-malinin',
  'jazmyn-jimenez-gymnast': 'jazmyn-jimenez',
  'katie-hoff': 'katie-hoff',
  'laurie-hernandez-gymnast': 'laurie-hernandez',
  'lavi-crain': 'lavi-crain',
  'maggie-nichols': 'maggie-nichols',
  'manteo-mitchell-bobsled': 'manteo-mitchell',
  'marlen-esparza-flyweight-boxer-2': 'marlen-esparza',
  'nick-goepper': 'nick-goepper',
  'nick-itkin-fencing': 'nick-itkin',
  'olivia-reeves': 'olivia-reeves',
  'paul-hamm-gymnast': 'paul-hamm',
  'roderick-townsend-track-and-field': 'roderick-townsend',
  'shane-wiskus-usa-olympic-gymnast': 'shane-wiskus',
  'shannon-miller-gymnast': 'shannon-miller',
  'skye-blakely-gymnast': 'skye-blakely',
  'tara-lipinski-figure-skating': 'tara-lipinski',
  'tatyana-mcfadden': 'tatyana-mcfadden',
  'vivi-crain-gymnast': 'vivi-crain',
};

const PAGES: Record<string, string> = {
  about: '/team',
  'recent-news-2': '/news',
  'recent-news': '/news',
  blog: '/news',
  feed: '/news',
};

const NEWS_SLUGS: Record<string, string> = {
  'tom-scott-qualified-✅': 'tom-scott-qualified',
};

// Old profile posts for past clients, kept as drafts in the CMS. Send them to the roster.
const UNPUBLISHED_PROFILES = new Set([
  'aj-edelman',
  'alec-yoder',
  'alex-puccio-rock-climbing',
  'angela-ruggiero-hockey',
  'ayden-uhlir-equestrian-dressage',
  'brooke-raboutou',
  'chellsie-memmel-gymnast',
  'chiaka-ogbogu',
  'ed-brown-chefinnovator',
  'favia-dubyk-climbing',
  'haleigh-bryant-gymnastics',
  'katherine-nye-weightlifting',
  'katherine-nye-weightlifting-2',
  'kendall-coyne-schofield-hockey',
  'kiya-johnson',
  'laurie-hernandez',
  'luisa-blanco',
  'mac-bohonnon-freestyle-aerialist',
  'michal-smolen',
  'nastia-liukin',
  'riley-mccusker-gymnast',
  'sasha-digiulian-climber',
  'sloane-blakely-gymnast',
  'sophia-herzog',
  'taylor-phinney-cyclist',
  'tom-scott',
  'valentin-chmerkovskiy-pro-dancer',
]);

/** Returns the new path for an old WordPress URL, or null if it isn't one. */
export function legacyRedirect(pathname: string): string | null {
  let path: string;
  try {
    path = decodeURIComponent(pathname);
  } catch {
    path = pathname;
  }
  const parts = path.split('/').filter(Boolean);
  if (parts.length === 0) return null;

  // /2024/07/28/some-post/  (optionally followed by /amp/ or /feed/)
  if (/^\d{4}$/.test(parts[0])) {
    if (parts.length >= 4 && /^\d{2}$/.test(parts[1]) && /^\d{2}$/.test(parts[2])) {
      const slug = parts[3].toLowerCase();
      if (UNPUBLISHED_PROFILES.has(slug)) return '/athletes';
      return `/news/${NEWS_SLUGS[slug] ?? slug}`;
    }
    return '/news'; // date archives like /2024/ or /2024/07/
  }

  if (parts.length === 1) {
    const first = parts[0].toLowerCase();
    if (ATHLETE_SLUGS[first]) return `/athletes/${ATHLETE_SLUGS[first]}`;
    if (PAGES[first]) return PAGES[first];
  }

  if (['category', 'tag', 'author'].includes(parts[0].toLowerCase())) return '/news';
  if (parts[0].toLowerCase() === 'feed' || parts[0] === 'comments') return '/news';
  return null;
}
