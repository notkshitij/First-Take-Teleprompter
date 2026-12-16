import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CoffeeDialog } from './components/CoffeeDialog.jsx';
import { DownloadDialog } from './components/DownloadDialog.jsx';
import { EditorDialog } from './components/EditorDialog.jsx';
import { Footer } from './components/Footer.jsx';
import { Header } from './components/Header.jsx';
import { HelpDialog } from './components/HelpDialog.jsx';
import { LandingPage } from './components/LandingPage.jsx';
import { ReviewDialog } from './components/ReviewDialog.jsx';
import { Stage } from './components/Stage.jsx';
import { buildCues } from './utils/buildCues.js';
import { createRecorder, requestCapture } from './utils/mediaCapture.js';
import { parseScript } from './utils/scriptParser.js';

const exampleCues = ['The problem we noticed', 'What we built', 'What happens next'];

const DOWNLOAD_PROMPT_KEY = 'first-take.download-prompt-seen';
const STORAGE_KEY = 'fuudr.teleprompter.script';
const HISTORY_KEY = 'first-take.script-history';

function loadInitialHistory() {
  try {
    const saved = JSON.parse(localStorage.getItem(HISTORY_KEY) ?? '[]');
    const history = Array.isArray(saved)
      ? saved.filter((text) => typeof text === 'string' && text.trim())
      : [];
    const previous = localStorage.getItem(STORAGE_KEY);
    if (previous?.trim() && !history.includes(previous)) {
      history.unshift(previous);
    }
    return history;
  } catch {
    return [];
  }
}

export default function App() {
  const [studioOpen, setStudioOpen] = useState(
    () => window.location.pathname.replace(/\/$/, '') === `${import.meta.env.BASE_URL}studio`
      || new URLSearchParams(window.location.search).get('page') === 'studio'
  );
  const [source, setSource] = useState('');
  const [shortCues, setShortCues] = useState(false);
  const [exampleOpen, setExampleOpen] = useState(false);
  const [cueIndex, setCueIndex] = useState(0);
  const [history, setHistory] = useState(loadInitialHistory);
  const [running, setRunning] = useState(false);
  const [fontSize, setFontSize] = useState(
    () => window.matchMedia('(max-width: 680px), (orientation: landscape) and (max-height: 500px)').matches ? 36 : 54
  );
  const [speed, setSpeed] = useState(48);
  const [statusText, setStatusText] = useState('Ready');
  const [captureStatus, setCaptureStatus] = useState('');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [tailPx, setTailPx] = useState(0);

  const [background, setBackground] = useState('original');
  const [backgroundReady, setBackgroundReady] = useState(false);
  const [backgroundError, setBackgroundError] = useState(false);
  const [freeRecording, setFreeRecording] = useState(false);
  const backgroundRef = useRef(null);

  const [cameraOn, setCameraOn] = useState(false);
  const [cameraBusy, setCameraBusy] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordBusy, setRecordBusy] = useState(false);

  const [takeUrl, setTakeUrl] = useState('');
  const [takeFilename, setTakeFilename] = useState('');

  const [editorOpen, setEditorOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [reviewOpen, setReviewOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [coffeeOpen, setCoffeeOpen] = useState(false);
  const [downloadTake, setDownloadTake] = useState(null);
  const downloadPromptSeen = useRef(false);

  const appRef = useRef(null);
  const readerRef = useRef(null);
  const scriptRef = useRef(null);
  const cameraRef = useRef(null);
  const cameraButtonRef = useRef(null);
  const recordButtonRef = useRef(null);

  const runningRef = useRef(false);
  const speedRef = useRef(speed);
  const frameRef = useRef(null);
  const previousTimeRef = useRef(undefined);
  const offsetRef = useRef(0);
  const streamRef = useRef(null);
  const recorderRef = useRef(null);
  const turnOffAfterTakeRef = useRef(false);
  const takeUrlRef = useRef('');

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  const blocks = useMemo(() => parseScript(source), [source]);

  const cues = useMemo(
    () => (source ? buildCues(source) : exampleOpen ? exampleCues : []),
    [source, exampleOpen]
  );

  const moveCue = useCallback(
    (direction) => {
      setCueIndex((index) => Math.max(0, Math.min(index + direction, cues.length - 1)));
    },
    [cues.length]
  );

  const pause = useCallback((message = 'Paused') => {
    runningRef.current = false;
    setRunning(false);
    if (frameRef.current != null) {
      cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    }
    setStatusText(message);
  }, []);

  const scrollFrame = useCallback(
    (time) => {
      if (!runningRef.current || !readerRef.current) return;
      const dt = Math.min(time - (previousTimeRef.current ?? time), 64) / 1000;
      offsetRef.current += speedRef.current * dt;
      previousTimeRef.current = time;
      const reader = readerRef.current;
      reader.scrollTop = offsetRef.current;
      if (offsetRef.current >= reader.scrollHeight - reader.clientHeight) {
        pause('End of script');
      } else {
        frameRef.current = requestAnimationFrame(scrollFrame);
      }
    },
    [pause]
  );

  const startScroll = useCallback(
    (hasScriptOverride) => {
      const hasScript = hasScriptOverride ?? Boolean(source);
      const reader = readerRef.current;
      if (freeRecording || shortCues || runningRef.current || !hasScript || !reader) return;
      if (reader.scrollTop >= reader.scrollHeight - reader.clientHeight - 1) {
        reader.scrollTop = 0;
      }
      runningRef.current = true;
      setRunning(true);
      setStatusText('Auto-scrolling');
      offsetRef.current = reader.scrollTop;
      previousTimeRef.current = undefined;
      frameRef.current = requestAnimationFrame(scrollFrame);
    },
    [source, scrollFrame, freeRecording, shortCues]
  );

  const toggleScroll = useCallback(() => {
    if (runningRef.current) pause();
    else startScroll();
  }, [pause, startScroll]);

  const reset = useCallback(() => {
    pause('Ready at start');
    if (readerRef.current) readerRef.current.scrollTop = 0;
  }, [pause]);

  const toggleFullscreen = useCallback(async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await appRef.current?.requestFullscreen();
    } catch {
      setStatusText('Use your browser’s fullscreen command.');
    }
  }, []);

  const closeCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (cameraRef.current) cameraRef.current.srcObject = null;
    setCameraOn(false);
    if (runningRef.current) pause();
  }, [pause]);

  const stopRecording = useCallback(() => {
    pause();
    recorderRef.current?.stop();
    setRecordBusy(true);
    setCaptureStatus('Preparing take…');
  }, [pause]);

  const handleToggleCamera = useCallback(async () => {
    if (streamRef.current) {
      if (recorderRef.current) {
        turnOffAfterTakeRef.current = true;
        setCameraBusy(true);
        if (recorderRef.current.state === 'recording') stopRecording();
      } else {
        closeCamera();
        setCaptureStatus('Camera off');
      }
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setCaptureStatus('Camera unavailable here. Try desktop Chrome or localhost.');
      return;
    }

    setCameraBusy(true);
    setCaptureStatus('Waiting for camera and microphone permission…');
    try {
      const stream = await requestCapture();
      streamRef.current = stream;
      for (const track of stream.getTracks()) {
        track.addEventListener(
          'ended',
          () => {
            if (recorderRef.current?.state === 'recording') stopRecording();
            closeCamera();
            setCaptureStatus('Camera or microphone disconnected.');
          },
          { once: true }
        );
      }
      if (cameraRef.current) cameraRef.current.srcObject = stream;
      setCameraOn(true);
      setCaptureStatus(
        window.MediaRecorder ? '' : 'Recording unavailable in this browser'
      );
      reset();
      if (!source) setStatusText('Add a script to start scrolling.');
      startScroll();
    } catch (error) {
      closeCamera();
      setCaptureStatus(
        error?.name === 'NotAllowedError'
          ? 'Allow camera and microphone access in your browser and system settings.'
          : 'Camera or microphone unavailable. Check your devices and close other camera apps.'
      );
    } finally {
      setCameraBusy(false);
    }
  }, [closeCamera, reset, source, startScroll, stopRecording]);

  useEffect(() => {
    setBackgroundReady(false);
    setBackgroundError(false);
    if (!cameraOn || background === 'original') return;
    const controller = new AbortController();
    const fail = () => {
      if (!controller.signal.aborted) {
        setBackgroundError(true);
        setBackgroundReady(false);
      }
    };
    import('./utils/virtualBackground.js')
      .then(({ startVirtualBackground }) => {
        if (!controller.signal.aborted) return startVirtualBackground(
          cameraRef.current, backgroundRef.current, background, controller.signal,
          () => setBackgroundReady(true), fail
        );
      })
      .catch(fail);
    return () => controller.abort();
  }, [background, cameraOn]);

  const handleToggleRecord = useCallback(() => {
    if (recorderRef.current?.state === 'recording') {
      stopRecording();
      return;
    }
    const stream = streamRef.current;
    if (!stream || recorderRef.current) return;

    if (background !== 'original' && !backgroundReady) return;
    let backgroundTrack;
    try {
      if (background !== 'original') {
        [backgroundTrack] = backgroundRef.current.captureStream(30).getVideoTracks();
        if (!backgroundTrack) throw new Error('Background recording unavailable');
      }
      const take = createRecorder(backgroundTrack
        ? new MediaStream([backgroundTrack, ...stream.getAudioTracks()])
        : stream);
      const chunks = [];
      let failed = false;

      take.ondataavailable = (event) => {
        if (event.data.size) chunks.push(event.data);
      };
      take.onerror = () => {
        failed = true;
      };
      take.onstop = () => {
        backgroundTrack?.stop();
        recorderRef.current = null;
        setIsRecording(false);
        setRecordBusy(false);
        if (turnOffAfterTakeRef.current) {
          turnOffAfterTakeRef.current = false;
          closeCamera();
        }
        setCameraBusy(false);

        if (failed || !chunks.length) {
          setCaptureStatus('Video could not be saved. Try recording again.');
          return;
        }

        const mimeType = take.mimeType || chunks[0].type;
        const extension = mimeType.startsWith('video/mp4') ? 'mp4' : 'webm';
        if (takeUrlRef.current) URL.revokeObjectURL(takeUrlRef.current);
        const url = URL.createObjectURL(new Blob(chunks, { type: mimeType }));
        takeUrlRef.current = url;
        setTakeUrl(url);
        setTakeFilename(`first-take-${new Date().toISOString().replace(/[:.]/g, '-')}.${extension}`);
        setCaptureStatus('Video ready to save');
        setEditorOpen(false);
        setHelpOpen(false);
        setReviewOpen(true);
      };

      take.start(1000);
      recorderRef.current = take;
      setIsRecording(true);
      setCaptureStatus('● Recording video and audio');
    } catch {
      backgroundTrack?.stop();
      setCaptureStatus('Recording could not start. Try desktop Chrome.');
    }
  }, [background, backgroundReady, closeCamera, stopRecording]);

  const openEditor = useCallback(() => {
    if (runningRef.current) pause();
    setDraft(source);
    setEditorOpen(true);
  }, [pause, source]);

  const saveScript = useCallback(
    (text) => {
      const trimmed = text.trim();
      setSource(trimmed);
      setExampleOpen(false);
      setCueIndex(0);
      let saved = false;
      const nextHistory = trimmed
        ? [trimmed, ...history.filter((item) => item !== trimmed)]
        : history;
      if (trimmed) {
        setHistory(nextHistory);
        setStudioOpen(true);
      }
      try {
        localStorage.setItem(HISTORY_KEY, JSON.stringify(nextHistory));
        localStorage.removeItem(STORAGE_KEY);
        saved = true;
      } catch {
        // Ignore storage quota / privacy mode errors
      }
      reset();
      setEditorOpen(false);
      if (!trimmed) setStatusText('Add a script to get started.');
      else if (streamRef.current) startScroll(true);
      else setStatusText(saved ? 'Script saved to history' : 'Script ready for this session');
    },
    [history, reset, startScroll]
  );

  const handleSaveVideo = (event) => {
    if (!takeUrl || downloadPromptSeen.current) return;
    try {
      if (sessionStorage.getItem(DOWNLOAD_PROMPT_KEY)) {
        downloadPromptSeen.current = true;
        return;
      }
      sessionStorage.setItem(DOWNLOAD_PROMPT_KEY, '1');
    } catch {
      // The in-memory flag below covers sessions with storage blocked.
    }
    downloadPromptSeen.current = true;
    event.preventDefault();
    if (runningRef.current) pause();
    setDownloadTake({ url: takeUrl, filename: takeFilename });
  };

  const openHelp = () => {
    if (runningRef.current) pause();
    setHelpOpen(true);
  };

  const handleBlockClick = useCallback(
    (block) => {
      pause();
      if (readerRef.current) {
        readerRef.current.scrollTop = block.offsetTop - 16;
      }
    },
    [pause]
  );

  useEffect(() => {
    const onFullscreenChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  useEffect(() => {
    const reader = readerRef.current;
    if (!reader) return;
    const observer = new ResizeObserver(() => {
      setTailPx(Math.max(0, Math.min(reader.clientHeight * 0.65, reader.clientHeight - 150)));
    });
    observer.observe(reader);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (!studioOpen || editorOpen || helpOpen || reviewOpen || coffeeOpen || downloadTake || event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }
      if (event.target.closest('input, textarea, [contenteditable]')) return;
      const key = event.key.toLowerCase();
      if (shortCues && cues.length && ['arrowleft', 'arrowright', 'arrowup', 'arrowdown'].includes(key)) {
        event.preventDefault();
        if (!event.repeat) moveCue(key === 'arrowleft' || key === 'arrowup' ? -1 : 1);
        return;
      }
      if (event.target.closest('button, a')) return;
      if (key === ' ') {
        if (!event.repeat) toggleScroll();
      } else if (key === 'r' || key === 'home') {
        reset();
      } else if (key === 'f') {
        if (!event.repeat) toggleFullscreen();
      } else if (key === 'arrowup' || key === 'arrowdown') {
        pause();
        const reader = readerRef.current;
        const scriptEl = scriptRef.current;
        if (!reader || !scriptEl) return;
        const offsets = [...scriptEl.children].map((block) => Math.max(0, block.offsetTop - 16));
        reader.scrollTop =
          key === 'arrowdown'
            ? offsets.find((top) => top > reader.scrollTop + 2) ?? reader.scrollHeight
            : offsets.findLast((top) => top < reader.scrollTop - 2) ?? 0;
      } else {
        return;
      }
      event.preventDefault();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [studioOpen, editorOpen, helpOpen, reviewOpen, coffeeOpen, downloadTake, shortCues, cues.length, moveCue, pause, reset, toggleFullscreen, toggleScroll]);

  useEffect(() => {
    return () => {
      if (frameRef.current != null) cancelAnimationFrame(frameRef.current);
      streamRef.current?.getTracks().forEach((track) => track.stop());
      if (takeUrlRef.current) URL.revokeObjectURL(takeUrlRef.current);
    };
  }, []);

  useEffect(() => {
    if (studioOpen) readerRef.current?.focus();
  }, [studioOpen]);

  return (
    <div id="app" ref={appRef} style={{ '--size': `${fontSize}px` }}>
      {!studioOpen && (
        <LandingPage
          hasHistory={history.length > 0}
          onOpenEditor={openEditor}
          onOpenCoffee={() => setCoffeeOpen(true)}
        />
      )}
      <div className="studio" hidden={!studioOpen}>
        <Header
          hasScript={Boolean(source)}
          isFullscreen={isFullscreen}
          cameraOn={cameraOn}
          cameraBusy={cameraBusy}
          cameraButtonRef={cameraButtonRef}
          isRecording={isRecording}
          recordDisabled={!cameraOn || !window.MediaRecorder || recordBusy || (!isRecording && background !== 'original' && !backgroundReady)}
          recordBusy={recordBusy}
          background={background}
          onBackgroundChange={(value) => {
            setBackgroundReady(false);
            setBackground(value);
          }}
          freeRecording={freeRecording}
          onToggleFreeRecording={() => {
            if (runningRef.current) pause();
            setFreeRecording(!freeRecording);
          }}
          recordButtonRef={recordButtonRef}
          captureStatus={backgroundError
            ? 'Background unavailable. Choose Original to record.'
            : cameraOn && background !== 'original' && !backgroundReady ? 'Loading background…' : captureStatus}
          running={running}
          shortCues={shortCues}
          onToggleShortCues={(showCues) => {
            if (showCues === shortCues) return;
            if (runningRef.current) pause();
            setShortCues(showCues);
            setCueIndex(0);
            setExampleOpen(false);
          }}
          fontSize={fontSize}
          speed={speed}
          onEditScript={openEditor}
          onToggleFullscreen={toggleFullscreen}
          onOpenHelp={openHelp}
          onToggleCamera={handleToggleCamera}
          onToggleRecord={handleToggleRecord}
          onTogglePlay={toggleScroll}
          onReset={reset}
          onFontSizeChange={setFontSize}
          onSpeedChange={setSpeed}
        />

        <Stage
          cameraOn={cameraOn}
          cameraRef={cameraRef}
          backgroundRef={backgroundRef}
          backgroundReady={backgroundReady}
          freeRecording={freeRecording}
          readerRef={readerRef}
          scriptRef={scriptRef}
          blocks={blocks}
          shortCues={shortCues}
          cues={cues}
          cueIndex={cueIndex}
          onMoveCue={moveCue}
          hasScript={Boolean(source)}
          hasHistory={history.length > 0}
          tailPx={tailPx}
          onOpenEditor={openEditor}
          onTryExample={() => {
            setShortCues(true);
            setCueIndex(0);
            setExampleOpen(true);
          }}
          onManualScroll={() => {
            if (runningRef.current) pause();
          }}
          onBlockClick={handleBlockClick}
        />

        <Footer
          statusText={statusText}
          takeUrl={takeUrl}
          takeFilename={takeFilename}
          onSaveVideo={handleSaveVideo}
          isRecording={isRecording}
          onOpenCoffee={() => {
            if (runningRef.current) pause();
            setCoffeeOpen(true);
          }}
        />
      </div>

      <EditorDialog
        open={editorOpen}
        draft={draft}
        hasSource={Boolean(source)}
        history={history}
        onDraftChange={setDraft}
        onSave={() => saveScript(draft)}
        onRemove={() => saveScript('')}
        onClose={() => setEditorOpen(false)}
      />

      <ReviewDialog
        open={reviewOpen}
        takeUrl={takeUrl}
        takeFilename={takeFilename}
        onSaveVideo={handleSaveVideo}
        onBack={() => setReviewOpen(false)}
        onNextTake={() => {
          setReviewOpen(false);
          reset();
          (cameraOn ? recordButtonRef.current : cameraButtonRef.current)?.focus();
        }}
      />

      <HelpDialog open={helpOpen} onClose={() => setHelpOpen(false)} />

      <DownloadDialog take={downloadTake} onClose={() => setDownloadTake(null)} />
      <CoffeeDialog open={coffeeOpen} onClose={() => setCoffeeOpen(false)} />
    </div>
  );
}
