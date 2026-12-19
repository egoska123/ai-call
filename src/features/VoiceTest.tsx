import { useEffect, useRef, useState } from "react";
import type { VoiceConversation } from "@elevenlabs/client";
import { useNavigate } from "react-router-dom";
import { DisclosureSummary } from "@/components/ui/disclosure";
import { B, Link, Select } from "@/components/shared/common";
import { Check, Field } from "./fields";
import { PhoneCall, PhoneOff } from "@/components/ui/icons";
import { VoiceApiError, explain, webrtcSession, hasSecureApi } from "@/services/voiceApi";

type Line = { key: string; who: string; text: string };
type Run = { controller: AbortController; session?: VoiceConversation };

export function VoiceTest({
  campaign,
  selected,
  campaigns,
  onText,
}: {
  selected: string;
  campaigns: { id: string; name?: string }[];
  campaign: string;
  onText: () => void;
}) {
  const navigate = useNavigate();
  const [id, identify] = useState(campaign);
  const [approved, allow] = useState(false);
  const [phase, setPhase] = useState<"idle" | "connecting" | "live" | "ending" | "ended">("idle");
  const [muted, mute] = useState(false);
  const [speaking, speak] = useState(false);
  const [error, fail] = useState("");
  const [lines, transcript] = useState<Line[]>([]);
  const [conversation, record] = useState("");
  const current = useRef<Run | null>(null);
  const supported =
    hasSecureApi &&
    window.isSecureContext &&
    typeof navigator.mediaDevices?.getUserMedia === "function" &&
    typeof window.RTCPeerConnection === "function";
  const active = phase === "connecting" || phase === "live" || phase === "ending";
  const log = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = log.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lines]);
  useEffect(() => {
    function leave() {
      const run = current.current;
      current.current = null;
      run?.controller.abort();
      void run?.session?.endSession().catch(() => {});
    }
    window.addEventListener("pagehide", leave);
    return () => {
      window.removeEventListener("pagehide", leave);
      leave();
    };
  }, []);
  async function start() {
    if (current.current || !approved || !id.trim()) return;
    const run: Run = { controller: new AbortController() };
    current.current = run;
    const valid = () => current.current === run;
    setPhase("connecting");
    fail("");
    transcript([]);
    mute(false);
    speak(false);
    record("");
    try {
      const sdk = await import("@elevenlabs/client");
      if (!valid()) return;
      const token = await webrtcSession(id.trim(), run.controller.signal);
      if (!valid()) return;
      const session = await sdk.VoiceConversation.startSession({
        conversationToken: token,
        connectionType: "webrtc",
        onMessage: ({ role, message, event_id, response_id }) => {
          if (!valid() || !message) return;
          const key = role + "-" + (response_id || event_id);
          const entry = { key, who: role === "agent" ? "Агент" : "Вы", text: message };
          transcript((previous) =>
            previous.some((line) => line.key === key)
              ? previous.map((line) => (line.key === key ? entry : line))
              : [...previous, entry],
          );
        },
        onModeChange: ({ mode }) => {
          if (valid()) speak(mode === "speaking");
        },
        onError: () => {
          if (valid()) fail("Ошибка голосового канала. Проверьте сеть и доступ к микрофону.");
        },
        onDisconnect: ({ reason }) => {
          if (!valid()) return;
          current.current = null;
          setPhase("ended");
          allow(false);
          if (reason === "error") fail("Связь с агентом прервана. Можно начать новый разговор.");
        },
      });
      if (!valid()) {
        await session.endSession();
        return;
      }
      run.session = session;
      record(session.getId());
      setPhase("live");
    } catch (e) {
      if (!valid()) return;
      current.current = null;
      setPhase("idle");
      allow(false);
      fail(
        e instanceof VoiceApiError
          ? explain(e)
          : e instanceof Error && e.name === "NotAllowedError"
            ? "Разрешите доступ к микрофону в браузере и повторите тест."
            : "Не удалось открыть WebRTC. Проверьте API, микрофон и подключение к сети.",
      );
    }
  }
  async function stop() {
    const run = current.current;
    if (!run) return;
    run.controller.abort();
    current.current = null;
    allow(false);
    if (!run.session) {
      setPhase("idle");
      return;
    }
    setPhase("ending");
    try {
      await run.session.endSession();
    } catch {
      fail("Ошибка завершения. Проверьте состояние сеанса на сервере.");
    } finally {
      setPhase("ended");
    }
  }
  function toggleMic() {
    const session = current.current?.session;
    if (!session) return;
    try {
      session.setMicMuted(!muted);
      mute(!muted);
    } catch {
      fail("Не удалось переключить микрофон.");
    }
  }
  return (
    <article className="voice-test">
      <div className="line">
        <h2>Разговор через микрофон</h2>
        <span>ElevenLabs · WebRTC</span>
      </div>
      {!active && (
        <>
          <label className="v-field">
            <span>Кампания</span>
            <Select
              required
              label="Кампания"
              opts={campaigns}
              v={selected}
              on={(v) => {
                allow(false);
                navigate("/campaigns/" + v + "?test=voice");
              }}
            />
          </label>
          <p>Для разговора используется версия на сервере. Изменения локального черновика не передаются.</p>
          <details>
            <DisclosureSummary>Дополнительные настройки</DisclosureSummary>
            <Field
              label="ID кампании на сервере"
              value={id}
              on={(value) => {
                identify(value);
                allow(false);
              }}
            />
          </details>
          <div className="consent">
            <Check
              checked={approved}
              on={allow}
              label="Понимаю, что разговор может записываться, а инструменты агента могут изменять реальные данные."
            />
          </div>
          {!supported && (
            <p role="alert" className="err">
              Для микрофона нужны HTTPS или localhost и поддержка WebRTC.
            </p>
          )}
        </>
      )}
      {error && (
        <p role="alert" className="err">
          {error}
        </p>
      )}
      <div className="row">
        <b className="live-pill">Реальный голосовой тест</b>
        {!active ? (
          <>
            <B disabled={!supported || !approved || !id.trim()} onClick={start}>
              <PhoneCall />
              Начать разговор
            </B>
            <B variant="outline" onClick={onText}>
              Проверить текстом
            </B>
            <Link to="/telephony?tab=3" className="ref">
              Подключения
            </Link>
          </>
        ) : (
          <>
            <span role="status">
              {phase === "connecting"
                ? "Подключаемся…"
                : phase === "ending"
                  ? "Завершаем…"
                  : speaking
                    ? "Агент говорит"
                    : muted
                      ? "Микрофон выключен"
                      : "Агент слушает"}
            </span>
            {phase === "live" && (
              <B variant="outline" onClick={toggleMic}>
                {muted ? "Включить микрофон" : "Выключить микрофон"}
              </B>
            )}
            <B variant="destructive" disabled={phase === "ending"} onClick={stop}>
              <PhoneOff />
              {phase === "connecting" ? "Отменить" : "Завершить разговор"}
            </B>
          </>
        )}
      </div>
      {phase === "ended" && (
        <p role="status">Разговор завершён. Запись и результаты обработки зависят от настроек сервера.</p>
      )}
      {conversation && <small>ID разговора · {conversation}</small>}
      {(phase === "live" || lines.length > 0) && (
        <div className="voice-log stack" role="log" ref={log} aria-label="Реплики разговора">
          {!lines.length && <p>Здесь появятся реплики разговора.</p>}
          {lines.map((line) => (
            <div key={line.key}>
              <b>{line.who}</b>
              <div>{line.text}</div>
            </div>
          ))}
        </div>
      )}
    </article>
  );
}
