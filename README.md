# ClariNote

Markdown notes with version history, in your browser.

This is a rebuild in progress. At this stage the app is an empty shell: the note list, editor and storage arrive in later steps.

## Where data lives

Notes will be stored in your browser (IndexedDB) on your device. There are no accounts and no server.

## What leaves the device

Nothing, today. The planned AI summary feature will send note text to Google Gemini, only when you ask for it and only after showing you what will be sent, using your own API key.

## Development

Requires Node 22.12 or newer.

```
npm install
npm run dev        # start the dev server
npm run build      # typecheck and build to dist/
npm test           # unit tests, single worker
npm run lint       # ESLint
npm run preview    # serve the build
```

## Licence

MIT. See `LICENSE`.
