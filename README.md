# JamesDoc.com

Simple static site via [Eleventy](https://www.11ty.dev), deploying to [Netlify](https://jamesdoc.com).

[![Netlify Status](https://api.netlify.com/api/v1/badges/44c5f763-2223-448e-bcd8-f137d8c778b8/deploy-status)](https://app.netlify.com/sites/jamesdoc/deploys)

## What's in the box?

- [Eleventy](https://www.11ty.dev)

## Getting going (dev)

- `pnpm install` - Install dependencies
- `pnpm run dev` - Build the site for dev

## Data

If you want things importing nicely you'll need to get the `.env` file looking right (see `.env_example`)…

### Spotify (albums on /now)

1. Create an app at [developer.spotify.com](https://developer.spotify.com/dashboard) (Development Mode needs a Premium account) and add `http://127.0.0.1:8888/callback` as a redirect URI.
2. Add `SPOTIFY_CLIENT_ID` and `SPOTIFY_CLIENT_SECRET` to `.env`.
3. Run `node utils/spotifyAuth.js`, open the URL it prints and approve access.
4. Copy the printed `SPOTIFY_REFRESH_TOKEN` into `.env` and the Netlify environment variables.

Results are cached in `.cache` for a week; delete `.cache` to force a refetch.

## Deploying

- `pnpm run build` - Build the production assets
- `scp -r dist jimmy@jimmyserve.com:/www/` - Move it to your server\*

* Other methods are possible, eg automated deploys via Github + Netlify

## What's I've learnt about Eleventy:

- [Initial site move](https://jamesdoc.com/blog/2018/11ty/)
- [Importing old blog posts (MySQL to Markdown)](https://jamesdoc.com/blog/2018/importing-old-posts/)
- [Responsive images in 11ty](https://jamesdoc.com/blog/2018/rwd-img-11ty/)
- [RSS in 11ty](https://jamesdoc.com/blog/2019/adding-rss/)
- [Degulpification of Eleventy](https://jamesdoc.com/blog/2020/degulpification/)
- [Putting Netlify CMS behind 11ty](https://jamesdoc.com/blog/2021/netlify-cms/)
- [Grouping collections by year](https://jamesdoc.com/blog/2021/11ty-posts-by-year/)
