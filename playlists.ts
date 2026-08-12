export type Track = {
  id: string;
  title: string;
  artist: string;
  film: string;
  year: number;
  duration: number;
  videoId: string;
};

/**
 * Add a song by adding exactly one object to one of these arrays.
 * Only use tracks you have the right to use or a rights-holder upload
 * that explicitly permits embedding.
 */
export const PLAYLISTS: Record<string, Track[]> = {
  "Cassette Evenings": [],
  "Gully Cricket Radio": [],
  "Terrace Afterglow": [],
};
