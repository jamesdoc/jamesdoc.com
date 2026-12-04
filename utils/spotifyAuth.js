// One-off helper to get a Spotify refresh token for src/_data/spotify.js
//
// 1. Create an app at https://developer.spotify.com/dashboard
//    and add the redirect URI http://127.0.0.1:8888/callback
// 2. Put SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET in .env
// 3. Run `node utils/spotifyAuth.js` and open the printed URL
// 4. Copy the refresh token into .env (and Netlify) as SPOTIFY_REFRESH_TOKEN

import dotenv from "dotenv";
dotenv.config({ quiet: true });
import http from "node:http";
import crypto from "node:crypto";

const { SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET } = process.env;
const port = 8888;
const redirectUri = `http://127.0.0.1:${port}/callback`;
const scope = "user-top-read";

if (!SPOTIFY_CLIENT_ID || !SPOTIFY_CLIENT_SECRET) {
  console.error("Set SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET in .env first");
  process.exit(1);
}

const state = crypto.randomBytes(16).toString("hex");

const authUrl = new URL("https://accounts.spotify.com/authorize");
authUrl.search = new URLSearchParams({
  response_type: "code",
  client_id: SPOTIFY_CLIENT_ID,
  scope,
  redirect_uri: redirectUri,
  state,
});

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, redirectUri);
  if (url.pathname !== "/callback") {
    res.writeHead(404).end();
    return;
  }

  const finish = (message) => {
    res.writeHead(200, { "Content-Type": "text/plain" }).end(message);
    server.close();
  };

  if (url.searchParams.get("state") !== state) {
    console.error("State mismatch, aborting");
    return finish("State mismatch, check the terminal.");
  }

  const code = url.searchParams.get("code");
  if (!code) {
    console.error("Authorisation failed:", url.searchParams.get("error"));
    return finish("Authorisation failed, check the terminal.");
  }

  const tokenRes = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${SPOTIFY_CLIENT_ID}:${SPOTIFY_CLIENT_SECRET}`).toString("base64")}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: redirectUri,
    }),
  });

  if (!tokenRes.ok) {
    console.error(`Token exchange failed (${tokenRes.status}):`, await tokenRes.text());
    return finish("Token exchange failed, check the terminal.");
  }

  const { refresh_token } = await tokenRes.json();
  console.log(`\nSPOTIFY_REFRESH_TOKEN=${refresh_token}\n`);
  finish("Done! Grab the refresh token from the terminal.");
});

server.listen(port, "127.0.0.1", () => {
  console.log(`Open this URL to authorise:\n\n${authUrl}\n`);
});
