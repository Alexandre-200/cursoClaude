export type Provider = { id: number; name: string; logoPath: string };

export type Movie = {
  id: number;
  title: string;
  releaseYear: string | null;
  posterPath: string | null;
  providers: Provider[];
};

export type Batch = { movies: Movie[]; nextPage: number | null };

export type TmdbSearchMovie = {
  id: number;
  title: string;
  release_date?: string;
  poster_path: string | null;
};

export type TmdbSearchResponse = {
  page: number;
  results: TmdbSearchMovie[];
  total_pages: number;
};

export type TmdbProviderEntry = {
  provider_id: number;
  provider_name: string;
  logo_path: string;
  display_priority: number;
};
