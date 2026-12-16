import { useState } from 'react';
import { BrandTitle } from './BrandTitle.jsx';

export function Header({
  hasScript,
  isFullscreen,
  cameraOn,
  cameraBusy,
  cameraButtonRef,
  isRecording,
  background,
  onBackgroundChange,
  freeRecording,
  onToggleFreeRecording,
  recordBusy,
  recordDisabled,
  recordButtonRef,
  captureStatus,
  running,
  shortCues,
  onToggleShortCues,
  fontSize,
  speed,
  onEditScript,
  onToggleFullscreen,
  onOpenHelp,
  onToggleCamera,
  onToggleRecord,
  onTogglePlay,
  onReset,
  onFontSizeChange,
  onSpeedChange,
}) {
  const [settingsOpen, setSettingsOpen] = useState(false);

  return (
    <header>
      <div className="row top">
        <h1><BrandTitle /></h1>
        <div className="row">
          <button id="edit" className="primary" onClick={onEditScript}>
            {hasScript ? 'Edit script' : 'Add script'}
          </button>
          <button id="full" onClick={onToggleFullscreen}>
            {isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
          </button>
          <button id="helpButton" onClick={onOpenHelp}>
            Help
          </button>
        </div>
      </div>

      <div className="row toolbar capture-toolbar">
        <button
          id="cameraButton"
          ref={cameraButtonRef}
          aria-pressed={cameraOn}
          disabled={cameraBusy}
          onClick={onToggleCamera}
        >
          {cameraOn ? 'Turn off camera' : 'Turn on camera'}
        </button>
        <button
          id="record"
          ref={recordButtonRef}
          disabled={recordDisabled}
          onClick={onToggleRecord}
        >
          {isRecording ? 'Stop recording' : 'Record video'}
        </button>
        <button type="button" aria-pressed={freeRecording} onClick={onToggleFreeRecording}>
          No script
        </button>
        <label className="background-option">
          <span>Background</span>
          <select value={background} disabled={isRecording || recordBusy} onChange={(event) => onBackgroundChange(event.target.value)}>
            <option value="original">Original</option>
            <option value="blur">Blur</option>
            <option value="cream">Warm cream</option>
            <option value="dusk">Soft dusk</option>
            <option value="sage">Sage</option>
          </select>
        </label>
        <span id="captureStatus" role="status">
          {captureStatus}
        </span>
      </div>

      <div className="row toolbar prompt" hidden={freeRecording}>
        <button id="play" hidden={shortCues} disabled={!hasScript} onClick={onTogglePlay}>
          {running ? 'Pause' : 'Start scroll'}
        </button>
        <button id="reset" hidden={shortCues} disabled={!hasScript} onClick={onReset}>
          Back to start
        </button>
        <button
          type="button"
          className="short-cues-toggle"
          aria-pressed={shortCues}
          onClick={() => onToggleShortCues(!shortCues)}
        >
          Short cues
        </button>
        <button
          hidden={shortCues}
          className="prompt-settings-toggle"
          aria-expanded={settingsOpen}
          aria-controls="prompt-settings"
          onClick={() => setSettingsOpen(!settingsOpen)}
        >
          Settings
        </button>
        <div hidden={shortCues} className="prompt-settings" id="prompt-settings" data-open={settingsOpen}>
          <label>
            Text size{' '}
            <input
              id="font"
              type="range"
              min="24"
              max="100"
              value={fontSize}
              onChange={(e) => onFontSizeChange(Number(e.target.value))}
            />
            <output id="fontValue">{fontSize} px</output>
          </label>
          <label>
            Speed{' '}
            <input
              id="speed"
              type="range"
              min="15"
              max="160"
              value={speed}
              onChange={(e) => onSpeedChange(Number(e.target.value))}
            />
            <output id="speedValue">{speed} px/s</output>
          </label>
        </div>
      </div>
    </header>
  );
}
