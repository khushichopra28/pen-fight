# Pen Fight

Static site, no build step. Three.js and PeerJS are vendored in `vendor/`.

Run locally:  `python3 -m http.server 8000`  then open http://localhost:8000
Deploy: drag the folder to Vercel or Netlify (it is plain static files).

- Play vs Computer works offline.
- Play with a Friend uses PeerJS (WebRTC) room codes, so it needs to be served over https or localhost.
- Test two tabs on one browser: add `?net=local` to the URL.
