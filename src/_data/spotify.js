import dotenv from "dotenv";
dotenv.config({ quiet: true });
import EleventyFetch from "@11ty/eleventy-fetch";

const cacheLength = "1w";
const albumCount = 5;
const maxPages = 4;

export default async function () {
  const { SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET, SPOTIFY_REFRESH_TOKEN } = process.env;

  if (!SPOTIFY_CLIENT_ID || !SPOTIFY_CLIENT_SECRET || !SPOTIFY_REFRESH_TOKEN) {
    console.error("[ 🚨 ] Oh no! No Spotify credentials in the env…");
    return [];
  }

  const albumCache = new EleventyFetch.AssetCache("spotify-albums");

  if (albumCache.isCacheValid(cacheLength)) {
    console.log("[ 🎧 ] Serving albums from the cache…");
    return albumCache.getCachedValue();
  }

  console.log("[ 🎧 ] Fetching top tracks from Spotify");

  try {
    const token = await getAccessToken(SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET, SPOTIFY_REFRESH_TOKEN);
    const tracks = await fetchTopTracks(token);
    const albums = topAlbums(tracks);

    albumCache.save(albums, "json");
    console.log(`[ 💾 ] Imported ${albums.length} albums`);
    return albums;
  } catch (error) {
    console.error("[ 🚨 ] Spotify fetch error:", error.message);
    return [];
  }
}

async function getAccessToken(clientId, clientSecret, refreshToken) {
  const res = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString("base64")}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: refreshToken,
    }),
  });

  if (!res.ok) {
    throw new Error(`token refresh failed (${res.status}): ${await res.text()}`);
  }

  const { access_token } = await res.json();
  return access_token;
}

async function fetchTopTracks(token) {
  // Spotify caps top items at ~50, so this is usually a single request.
  // Follow `next` anyway in case it ever returns more.
  let url = "https://api.spotify.com/v1/me/top/tracks?time_range=short_term&limit=50";
  const tracks = [];

  for (let page = 0; url && page < maxPages; page++) {
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!res.ok) {
      throw new Error(`top tracks request failed (${res.status}): ${await res.text()}`);
    }

    const data = await res.json();
    tracks.push(...data.items);
    url = data.next;
  }

  return tracks;
}

// Rank albums by summing a score per track: higher-ranked tracks score more,
// and albums with several tracks in the list accumulate.
function topAlbums(tracks) {
  const albums = new Map();

  tracks.forEach((track, index) => {
    const { album } = track;
    if (!album?.id) return;

    const entry = albums.get(album.id) ?? { album, score: 0, trackCount: 0 };
    entry.score += tracks.length + 1 - index;
    entry.trackCount += 1;
    albums.set(album.id, entry);
  });

  const ranked = [...albums.values()].sort((a, b) => b.score - a.score);

  // Prefer albums/EPs/compilations; only fall back to singles to fill the list
  const fullReleases = ranked.filter(({ album }) => album.album_type !== "single");
  const singles = ranked.filter(({ album }) => album.album_type === "single");

  return [...fullReleases, ...singles].slice(0, albumCount).map(({ album, trackCount }) => ({
    name: album.name,
    artist: album.artists.map((artist) => artist.name).join(", "),
    url: album.external_urls?.spotify,
    image: album.images?.at(-1)?.url,
    trackCount,
  }));
}
