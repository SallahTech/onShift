"use client";

import { Camera, FileImage } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

/** Shrinks big phone photos before upload: faster on mobile data, and plenty sharp to read. */
async function prepare(file: File): Promise<Blob> {
  if (file.type === "application/pdf") return file;
  try {
    const bitmap = await createImageBitmap(file);
    const max = 2400;
    const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.size < 3_000_000 && file.type !== "image/heic") return file;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return await new Promise((resolve) => canvas.toBlob((b) => resolve(b ?? file), "image/jpeg", 0.88));
  } catch {
    return file;
  }
}

type State = { kind: "idle" } | { kind: "reading"; preview: string | null; isPdf: boolean } | { kind: "error"; message: string };

export function Uploader({ teamId, compact = false }: { teamId?: string; compact?: boolean }) {
  const router = useRouter();
  const camera = useRef<HTMLInputElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const [state, setState] = useState<State>({ kind: "idle" });
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    return () => {
      if (state.kind === "reading" && state.preview) URL.revokeObjectURL(state.preview);
    };
  }, [state]);

  async function handle(file: File | undefined) {
    if (!file) return;
    const isPdf = file.type === "application/pdf";
    setState({ kind: "reading", preview: isPdf ? null : URL.createObjectURL(file), isPdf });

    try {
      const body = new FormData();
      const blob = await prepare(file);
      body.append("file", blob, isPdf ? "rota.pdf" : "rota.jpg");
      body.append("tz", Intl.DateTimeFormat().resolvedOptions().timeZone);
      if (teamId) body.append("teamId", teamId);

      const res = await fetch("/api/rotas", { method: "POST", body });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Reading the rota failed. Try again.");

      if (teamId) {
        router.refresh();
        setState({ kind: "idle" });
      } else {
        router.push(`/t/${data.teamId}`);
      }
    } catch (err) {
      setState({ kind: "error", message: err instanceof Error ? err.message : "Something went wrong. Try again." });
    } finally {
      if (camera.current) camera.current.value = "";
      if (picker.current) picker.current.value = "";
    }
  }

  // Kept in a ref so the paste listener is attached once but always calls the
  // current handler, which closes over the latest teamId and state setters.
  const latestHandle = useRef(handle);
  latestHandle.current = handle;

  /*
    On a computer the rota usually arrives as a screenshot in a chat window, so
    pasting it is often quicker than saving the file first. The listener is on
    the window because there is no obvious thing to focus before pasting.
  */
  useEffect(() => {
    function onPaste(event: ClipboardEvent) {
      const pasted = Array.from(event.clipboardData?.items ?? [])
        .filter((item) => item.kind === "file")
        .map((item) => item.getAsFile())
        .find((file): file is File => !!file && (file.type.startsWith("image/") || file.type === "application/pdf"));
      if (!pasted) return;
      event.preventDefault();
      void latestHandle.current(pasted);
    }

    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, []);

  // Decided after mount: reading the platform while rendering would not match
  // what the server rendered.
  const [modKey, setModKey] = useState("Ctrl");
  useEffect(() => {
    if (/Mac|iPhone|iPad|iPod/.test(navigator.userAgent)) setModKey("⌘");
  }, []);

  const inputs = (
    <>
      <input
        ref={camera}
        type="file"
        accept="image/*"
        capture="environment"
        className="visually-hidden"
        tabIndex={-1}
        onChange={(e) => handle(e.target.files?.[0])}
      />
      <input
        ref={picker}
        type="file"
        accept="image/*,application/pdf"
        className="visually-hidden"
        tabIndex={-1}
        onChange={(e) => handle(e.target.files?.[0])}
      />
    </>
  );

  if (state.kind === "reading") {
    return (
      <div className="reading-overlay" role="status" aria-live="polite">
        <div className="page reading">
          <h1 className="h1">Reading the rota</h1>
          <p className="lead" style={{ marginTop: "0.6rem" }}>
            Finding every name and shift. This usually takes 20 to 40 seconds, so keep this page open.
          </p>
          <div className="preview">
            {state.preview ? <img src={state.preview} alt="The rota you uploaded" /> : <div className="pdf">PDF rota</div>}
          </div>
        </div>
      </div>
    );
  }

  // Both layouts are rendered; CSS shows the camera-first one on touch screens
  // and the drag-and-drop one on computers, so there's no hydration flicker.
  return (
    <div style={{ display: "grid", gap: "0.65rem" }}>
      {inputs}
      {compact ? (
        <button className="btn btn-secondary" onClick={() => picker.current?.click()}>
          <FileImage aria-hidden /> Upload a newer rota
        </button>
      ) : (
        <>
          <div className="only-touch" style={{ display: "grid", gap: "0.65rem" }}>
            <button className="btn btn-primary btn-upload" onClick={() => camera.current?.click()}>
              <Camera aria-hidden /> Take a photo of the rota
            </button>
            <button className="btn btn-secondary" onClick={() => picker.current?.click()}>
              <FileImage aria-hidden /> Choose a screenshot or PDF
            </button>
          </div>
          <div
            className={`dropzone only-pointer${dragging ? " dragging" : ""}`}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              handle(e.dataTransfer.files?.[0]);
            }}
          >
            <span className="dropzone-title">{dragging ? "Drop it to start reading" : "Drop the rota here"}</span>
            <button className="btn btn-primary btn-upload" onClick={() => picker.current?.click()}>
              <FileImage aria-hidden /> Choose a file
            </button>
            <span className="muted">or paste a screenshot with {modKey} + V</span>
          </div>
        </>
      )}
      {state.kind === "error" && (
        <p className="error" role="alert">
          {state.message}
        </p>
      )}
    </div>
  );
}
