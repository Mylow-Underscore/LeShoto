export function normalizeTitle(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

type CoverResult = {
  imageUrl: string;
  source: "anilist" | "openlibrary" | "google-books";
};

function titlesMatch(expected: string, candidate: string): boolean {
  const expectedNormalized = normalizeTitle(expected);
  const candidateNormalized = normalizeTitle(candidate);
  // Un titre vide ne doit jamais correspondre (sinon tout matche via includes("")).
  if (!expectedNormalized || !candidateNormalized) return false;
  return candidateNormalized.includes(expectedNormalized) || expectedNormalized.includes(candidateNormalized);
}

type OpenLibraryDocument = {
  title?: string;
  cover_i?: number;
};

type OpenLibraryResponse = {
  docs?: OpenLibraryDocument[];
};

type GoogleBookItem = {
  volumeInfo?: {
    title?: string;
    imageLinks?: {
      thumbnail?: string;
      small?: string;
      medium?: string;
      large?: string;
    };
  };
};

type GoogleBooksResponse = {
  items?: GoogleBookItem[];
};

async function fetchJson<T>(url: URL): Promise<T> {
  const response = await fetch(url, {
    headers: { "User-Agent": "LeShotoCoverSync/1.0" },
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error(`Cover API HTTP ${response.status}`);
  return response.json() as Promise<T>;
}

async function searchOpenLibrary(title: string): Promise<CoverResult | null> {
  const url = new URL("https://openlibrary.org/search.json");
  url.searchParams.set("title", title);
  url.searchParams.set("limit", "5");
  url.searchParams.set("fields", "title,cover_i,isbn");
  const data = await fetchJson<OpenLibraryResponse>(url);

  for (const document of data.docs ?? []) {
    if (document.cover_i && titlesMatch(title, document.title ?? "")) {
      return {
        imageUrl: `https://covers.openlibrary.org/b/id/${document.cover_i}-L.jpg`,
        source: "openlibrary",
      };
    }
  }
  return null;
}

async function searchGoogleBooks(title: string): Promise<CoverResult | null> {
  const url = new URL("https://www.googleapis.com/books/v1/volumes");
  url.searchParams.set("q", `intitle:${title}`);
  url.searchParams.set("maxResults", "5");
  url.searchParams.set("printType", "books");
  url.searchParams.set("country", "FR");
  const apiKey = process.env.GOOGLE_BOOKS_API_KEY;
  if (apiKey) url.searchParams.set("key", apiKey);
  const data = await fetchJson<GoogleBooksResponse>(url);

  for (const item of data.items ?? []) {
    const info = item.volumeInfo;
    const imageUrl = info?.imageLinks?.large
      ?? info?.imageLinks?.medium
      ?? info?.imageLinks?.small
      ?? info?.imageLinks?.thumbnail;
    if (imageUrl && titlesMatch(title, info?.title ?? "")) {
      return {
        imageUrl: imageUrl.replace(/^http:/, "https:"),
        source: "google-books",
      };
    }
  }
  return null;
}

type AnilistMedia = {
  title?: { romaji?: string; english?: string };
  coverImage?: { extraLarge?: string; large?: string };
};

// Anilist est la base la plus couverte pour les mangas; elle n'exige pas de clé API.
// Sa limite de débit est stricte : sur 429/5xx on attend puis on représente avant d'abandonner.
async function searchAnilist(title: string): Promise<CoverResult | null> {
  const query = "query($search: String) { Page(perPage: 5) { media(search: $search, type: MANGA) { title { romaji english } coverImage { extraLarge large } } } }";
  const payload = JSON.stringify({ query, variables: { search: title } });

  for (let attempt = 0; attempt < 3; attempt++) {
    const response = await fetch("https://graphql.anilist.co", {
      method: "POST",
      headers: { "Content-Type": "application/json", "User-Agent": "LeShotoCoverSync/1.0" },
      body: payload,
      signal: AbortSignal.timeout(15000),
    });
    if (response.status === 429 || response.status >= 500) {
      if (attempt < 2) {
        await new Promise((resolve) => setTimeout(resolve, (attempt + 1) * 2000));
        continue;
      }
      return null;
    }
    if (!response.ok) throw new Error(`Anilist HTTP ${response.status}`);
    const data = await response.json() as { data?: { Page?: { media?: AnilistMedia[] } } };

    for (const media of data.data?.Page?.media ?? []) {
      const imageUrl = media.coverImage?.extraLarge ?? media.coverImage?.large;
      if (!imageUrl) continue;
      if (titlesMatch(title, media.title?.romaji ?? "") || titlesMatch(title, media.title?.english ?? "")) {
        return { imageUrl, source: "anilist" };
      }
    }
    return null;
  }
  return null;
}

// Hachette, Interforum et Media Diffusion ne fournissent pas d'API publique; la recherche Myria est interdite par robots.txt.
// Chaque source est isolée : un échec (rate limit, réseau) bascule sur la source suivante au lieu d'annuler tout.
async function attempt(source: () => Promise<CoverResult | null>): Promise<CoverResult | null> {
  try {
    return await source();
  } catch {
    return null;
  }
}

export async function findMangaCover(rawTitle: string): Promise<CoverResult | null> {
  // Les titres importés peuvent contenir des tiretés à la place des espaces.
  const title = normalizeTitle(rawTitle);
  if (!title) return null;

  return await attempt(() => searchAnilist(title))
    ?? await attempt(() => searchOpenLibrary(title))
    ?? await attempt(() => searchGoogleBooks(title));
}
