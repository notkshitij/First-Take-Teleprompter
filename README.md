<img src="./public/favicon.svg" width="56" height="56" alt="First Take logo">

# First Take

First Take is a browser-based teleprompter for founder introductions, accelerator applications, and other scripted videos. Read a scrolling script alongside your camera preview, record a take, and download it from the same page.

## Run locally

First Take uses React and Vite. Use these commands from the project folder.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite, usually [http://localhost:5173](http://localhost:5173). The landing page includes a short product demo. Choose **Open studio** to go to `/studio`, or **Paste your script** to start from the landing page.

## Record a take

1. Choose **Paste your script** or **Add script**, enter your text, and select **Save script**. To color-code speakers, put each speaker’s name on its own line followed by a colon.
2. Adjust **Text size** and **Speed**. On phones, both controls are under **Settings**. Select **Start scroll** to rehearse with the camera off.
3. Select **Turn on camera** and allow camera and microphone access. A saved script starts scrolling when the camera preview appears. Use **Back to start** to line up your opening.
4. Select **Record video** and resume scrolling if paused. When you’re done, select **Stop recording**, review the take, and choose **Save video** to download it.

Recording captures camera video and microphone audio. The script overlay is visible in the studio and can be seen if you share your browser tab. Camera and microphone access requires browser permission and an HTTPS or localhost URL.

## Script history and privacy

Saved scripts stay in **Script history** in the same browser for the same site address. To reopen one, select it in the history list and choose **Save script**. **Back to sample** switches the active script and keeps your history. Clear the site’s browser data to remove saved scripts.

First Take processes recordings in the browser. Save a take before reloading or closing the page if you want to keep it. The landing page footer links to **How to use**, **Contact us**, and the **Privacy policy**.

## Build and preview

```sh
npm run build
npm run preview
```

The production build is written to `dist/`. Serve that directory as a static site and route `/studio` to `index.html` so direct links and reloads work. The repository includes the rewrite for Vercel.

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| Space | Start or pause scrolling |
| Up or Down arrow | Jump between script blocks |
| Home or R | Return to the start |
| F | Toggle fullscreen |
