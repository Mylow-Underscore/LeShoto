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
  source: "openlibrary" | "google-books";
};

function titlesMatch(expected: string, candidate: string): boolean {
  const expectedNormalized = normalizeTitle(expected);
  const candidateNormalized = normalizeTitle(candidate);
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

// Hachette, Interforum et Media Diffusion ne fournissent pas d'API publique; la recherche Myria est interdite par robots.txt.
export async function findMangaCover(rawTitle: string): Promise<CoverResult | null> {
  // Les titres importés peuvent contenir des tiretés à la place des espaces.
  const title = normalizeTitle(rawTitle);
  if (!title) return null;

  try {
    return await searchOpenLibrary(title) ?? await searchGoogleBooks(title);
  } catch {
    return null;
  }
}
