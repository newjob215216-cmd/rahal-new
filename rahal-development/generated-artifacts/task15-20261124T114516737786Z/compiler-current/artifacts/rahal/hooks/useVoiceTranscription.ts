import {
  AudioModule,
  IOSOutputFormat,
  RecordingPresets,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from "expo-audio";
import { File as ExpoFile } from "expo-file-system";
import { Platform } from "react-native";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { customFetch, type AiCreditState } from "@workspace/api-client-react";

export type VoiceTranscriptionState = "idle" | "recording" | "transcribing";

type VoiceTranscriptionResult = {
  transcript: string;
  credits: AiCreditState;
};

type UseVoiceTranscriptionOptions = {
  motorcycleId: string | null;
  contextKey: string;
  enabled: boolean;
  blocked: boolean;
  permissionMessage: string;
  unavailableMessage: string;
  onAttempt: () => void;
  onSuccess: (result: VoiceTranscriptionResult) => void;
  onError: (message: string) => void;
};

const RECORDING_OPTIONS = {
  ...RecordingPresets.HIGH_QUALITY,
  isMeteringEnabled: true,
  extension: ".m4a",
  android: {
    ...RecordingPresets.HIGH_QUALITY.android,
    extension: ".m4a",
    outputFormat: "mpeg4" as const,
    audioEncoder: "aac" as const,
  },
  ios: {
    ...RecordingPresets.HIGH_QUALITY.ios,
    extension: ".m4a",
    outputFormat: IOSOutputFormat.MPEG4AAC,
  },
  web: { mimeType: "audio/webm", bitsPerSecond: 128000 },
};

const sleep = (milliseconds: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, milliseconds));

function requestId() {
  return `voice-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

function logPhysicalError(stage: string, error: unknown) {
  if (!__DEV__) return;
  const diagnostic = error instanceof Error ? error : new Error(String(error));
  console.log("[VOICE_PHYSICAL_STAGE]:", stage);
  console.log("[VOICE_PHYSICAL_ERR]:", JSON.stringify(diagnostic, Object.getOwnPropertyNames(diagnostic)));
}

async function webUriToBase64(uri: string) {
  const response = await fetch(uri);
  if (!response.ok) throw new Error("Voice recording is unavailable");
  const blob = await response.blob();
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error ?? new Error("Voice recording is unavailable"));
    reader.onload = () => {
      const value = typeof reader.result === "string" ? reader.result : "";
      const separator = value.indexOf(",");
      if (separator < 0) reject(new Error("Voice recording is unavailable"));
      else resolve(value.slice(separator + 1));
    };
    reader.readAsDataURL(blob);
  });
}

export function useVoiceTranscription(options: UseVoiceTranscriptionOptions) {
  const optionsRef = useRef(options);
  optionsRef.current = options;
  const [state, setState] = useState<VoiceTranscriptionState>("idle");
  const stateRef = useRef<VoiceTranscriptionState>("idle");
  const operationRef = useRef(false);
  const mountedRef = useRef(true);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const completionUriRef = useRef<string | null>(null);
  const recordingContextRef = useRef(options.contextKey);
  const stopRef = useRef<() => Promise<void>>(async () => undefined);

  const recorder = useAudioRecorder(RECORDING_OPTIONS, (status) => {
    if (status.url) completionUriRef.current = status.url;
  });
  const recorderState = useAudioRecorderState(recorder, 80);

  const transition = useCallback((next: VoiceTranscriptionState) => {
    stateRef.current = next;
    if (mountedRef.current) setState(next);
  }, []);

  const clearTimer = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = null;
  }, []);

  const deactivateAudio = useCallback(async () => {
    await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true }).catch(() => undefined);
  }, []);

  const finalizedUri = useCallback(async () => {
    for (let attempt = 0; attempt < 20; attempt += 1) {
      const uri = completionUriRef.current ?? recorder.getStatus().url ?? recorder.uri;
      if (uri) return uri;
      if (attempt < 19) await sleep(50);
    }
    return null;
  }, [recorder]);

  const cancel = useCallback(async () => {
    clearTimer();
    operationRef.current = false;
    if (stateRef.current === "recording") {
      await recorder.stop().catch(() => undefined);
    }
    transition("idle");
    await deactivateAudio();
  }, [clearTimer, deactivateAudio, recorder, transition]);

  const stop = useCallback(async () => {
    if (stateRef.current !== "recording" || operationRef.current) return;
    operationRef.current = true;
    clearTimer();
    transition("transcribing");
    const current = optionsRef.current;
    const recordingContext = recordingContextRef.current;
    let stage = "stop";
    try {
      await recorder.stop();
      stage = "finalize";
      const uri = await finalizedUri();
      if (!uri || !current.motorcycleId || optionsRef.current.contextKey !== recordingContext) {
        throw new Error("Voice recording is unavailable");
      }

      stage = "base64";
      const audioBase64 = Platform.OS === "web"
        ? await webUriToBase64(uri)
        : await new ExpoFile(uri).base64();
      if (!audioBase64) throw new Error("Voice recording is unavailable");

      stage = "upload";
      const result = await customFetch<VoiceTranscriptionResult>("/api/ai/media/transcribe", {
        method: "POST",
        responseType: "json",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          audioBase64,
          mimeType: Platform.OS === "web" ? "audio/webm" : "audio/m4a",
          motorcycleId: current.motorcycleId,
          requestId: requestId(),
        }),
      });
      if (__DEV__) console.log("[VOICE_UPLOAD_OK]:", "/api/ai/media/transcribe");
      if (optionsRef.current.contextKey === recordingContext) {
        optionsRef.current.onSuccess(result);
      }
    } catch (error) {
      logPhysicalError(stage, error);
      optionsRef.current.onError(optionsRef.current.unavailableMessage);
    } finally {
      operationRef.current = false;
      transition("idle");
      await deactivateAudio();
    }
  }, [clearTimer, deactivateAudio, finalizedUri, recorder, transition]);

  stopRef.current = stop;

  const start = useCallback(async () => {
    const current = optionsRef.current;
    if (stateRef.current !== "idle" || operationRef.current || !current.enabled || current.blocked) return;
    operationRef.current = true;
    completionUriRef.current = null;
    current.onAttempt();
    let stage = "permission";
    try {
      const permission = await AudioModule.requestRecordingPermissionsAsync();
      if (__DEV__) {
        console.log("[VOICE_PERMISSION]:", JSON.stringify({
          granted: permission.granted,
          status: permission.status,
          canAskAgain: permission.canAskAgain,
        }));
      }
      if (!permission.granted) {
        current.onError(current.permissionMessage);
        return;
      }
      stage = "audio-mode";
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      stage = "prepare";
      await recorder.prepareToRecordAsync();
      stage = "record";
      recorder.record();
      recordingContextRef.current = current.contextKey;
      transition("recording");
      timerRef.current = setTimeout(() => void stopRef.current(), 60_000);
    } catch (error) {
      logPhysicalError(stage, error);
      current.onError(current.unavailableMessage);
      transition("idle");
      await deactivateAudio();
    } finally {
      operationRef.current = false;
    }
  }, [deactivateAudio, recorder, transition]);

  const toggle = useCallback(async () => {
    if (stateRef.current === "recording") await stop();
    else await start();
  }, [start, stop]);

  useEffect(() => {
    if (recordingContextRef.current !== options.contextKey && stateRef.current !== "idle") {
      void cancel();
    }
  }, [cancel, options.contextKey]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      clearTimer();
      if (stateRef.current === "recording") void recorder.stop().catch(() => undefined);
      void deactivateAudio();
    };
  }, [clearTimer, deactivateAudio, recorder]);

  const waveformLevel = Math.max(0, Math.min(1, ((recorderState.metering ?? -60) + 60) / 60));
  const waveformBars = useMemo(() => (
    Array.from({ length: 18 }, (_, index) => {
      const contour = 0.35 + Math.sin(index * 1.17) * 0.2;
      return Math.max(4, Math.round(8 + waveformLevel * 19 * (contour + 0.65)));
    })
  ), [waveformLevel]);

  return {
    state,
    toggle,
    cancel,
    waveformLevel,
    waveformBars,
    durationSeconds: Math.floor(recorderState.durationMillis / 1000),
    disabled: state === "transcribing" || (state === "idle" && (!options.enabled || options.blocked)),
  };
}