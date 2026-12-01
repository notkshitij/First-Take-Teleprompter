# First Take

First Take is a browser-based teleprompter for founder introductions, accelerator applications, and other scripted videos. Read a scrolling script alongside your camera preview, record a take, and download it from the same page.

## Run locally

Open `index.html` in your browser to use the teleprompter. The app is a single HTML file and requires no build step or dependencies.

If your browser blocks camera or microphone access when opening the file directly, run this command from the project folder and open [http://localhost:8000](http://localhost:8000).

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

## Record a take

1. Click **Paste your script**, enter your text, and click **Save script**. For speaker color coding, put each speaker’s name on its own line followed by a colon.
2. Adjust **Text size** and **Speed**. Use **Start scroll** to rehearse with the camera off.
3. Click **Turn on camera** and allow camera and microphone access. The script starts scrolling when the camera turns on. Use **Back to start** to line up your opening before recording, then resume scrolling when you’re ready.
4. Click **Record video**, then **Stop recording** when you’re done. Review the take and click **Save video** to download it.

Only camera video and microphone audio are recorded. The teleprompter text is visible if you share the browser tab.

## Script history

The sample script appears when you open or reload First Take. Your saved scripts stay in **Script history** in the same browser. To reopen one, select it in the history list and click **Save script**. In the editor, **Back to sample** returns you to the sample and keeps your saved scripts in history.

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| Space | Start or pause scrolling |
| Up or Down arrow | Jump between script blocks |
| Home or R | Return to the start |
| F | Toggle fullscreen |
