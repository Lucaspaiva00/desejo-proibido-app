export type AudioPhase = "idle" | "preparing" | "recording" | "sending" | "canceling";
type Dependencies = {
  permission: () => Promise<boolean>;
  mode: (recording: boolean) => Promise<void>;
  prepare: () => Promise<void>;
  record: () => void;
  stop: () => Promise<void>;
  duration: () => number;
  now?: () => number;
  uri: () => string | null;
  active: (conversationId: string) => boolean;
  discard: (uri: string) => void;
  send: (conversationId: string, uri: string, durationSeconds: number) => Promise<void>;
  state: (phase: AudioPhase) => void;
  error: (error: unknown) => void;
};

// One gesture owns one recording, including asynchronous permission/prepare.
export function createHoldAudio(deps: Dependencies) {
  let phase: AudioPhase = "idle";
  let held = false;
  let canceled = false;
  let prepared = false;
  let startedAt = 0;
  let capturedUri: string | null = null;
  const now = deps.now || Date.now;
  let conversationId = "";
  const state = (next: AudioPhase) => { phase = next; deps.state(next); };
  const discard = () => { const uri = deps.uri() || capturedUri; if (uri) { try { deps.discard(uri); } catch {} } };
  async function reset() {
    await deps.mode(false).catch(() => {});
    prepared = false;
    held = false;
    state("idle");
  }
  async function press(id: string) {
    if (phase !== "idle" || !deps.active(id)) return;
    conversationId = id;
    capturedUri = null;
    held = true;
    canceled = false;
    state("preparing");
    let recordingStarted = false;
    try {
      if (!await deps.permission()) throw new Error("Permita o acesso ao microfone para gravar.");
      if (!held || !deps.active(id)) return;
      await deps.mode(true);
      if (!held || !deps.active(id)) return;
      await deps.prepare();
      prepared = true;
      if (!held || !deps.active(id)) return;
      deps.record();
      startedAt = now();
      recordingStarted = true;
      state("recording");
    } catch (error) {
      if (!canceled) deps.error(error);
    } finally {
      if (!recordingStarted) {
        if (prepared) { await deps.stop().catch(() => {}); discard(); }
        await reset();
      }
    }
  }
  async function finish(cancel: boolean) {
    if (phase !== "preparing" && phase !== "recording") return;
    held = false;
    canceled ||= cancel;
    if (phase === "preparing") { canceled = true; return; }
    if (phase !== "recording") return;
    state(canceled ? "canceling" : "sending");
    try {
      // Native recorder status can lag behind the finger release. The elapsed
      // capture time also works before the first native status update arrives.
      const reported = Number(deps.duration());
      const duration = Math.max(Number.isFinite(reported) ? reported : 0, now() - startedAt);
      // Some native recorders clear the file reference on stop. Web creates it on stop.
      capturedUri = deps.uri();
      await deps.stop();
      prepared = false;
      if (canceled || !deps.active(conversationId)) { discard(); return; }
      const uri = deps.uri() || capturedUri;
      if (!uri) throw new Error("O microfone não gerou um arquivo. Tente gravar novamente.");
      if (duration < 500) { discard(); throw new Error("Áudio muito curto. Segure o microfone por pelo menos meio segundo."); }
      await deps.send(conversationId, uri, Math.max(1, Math.round(duration / 1000)));
      discard();
    } catch (error) {
      if (!canceled) deps.error(error);
    } finally {
      if (prepared) await deps.stop().catch(() => {});
      await reset();
    }
  }
  return { press, release: () => finish(false), cancel: () => finish(true), get phase() { return phase; } };
}

export function formatRecordingTime(milliseconds: number) {
  const seconds = Math.max(0, Math.floor(milliseconds / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
