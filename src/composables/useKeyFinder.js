import { computed, reactive, ref } from "vue";
import {
  clampProgress,
  validateFileSelection
} from "../music/keyFinder.mjs";
import {
  createKeyFinderApi,
  resolveKeyFinderConfiguration
} from "../services/keyFinderApi.mjs";

export const KEY_FINDER_HISTORY_KEY = "jasperMusicKeyFinderHistory";
export const KEY_FINDER_RESULT_MODE_KEY = "jasperMusicKeyFinderResultMode";
export const JOB_POLL_DELAY_MS = 1200;
export const API_RETRY_DELAY_MS = 2000;
export const API_RETRY_LIMIT = 30;
export const API_HEALTH_TIMEOUT_MS = 8000;

function defaultSleep(milliseconds, signal) {
  return new Promise((resolve, reject) => {
    const timer = globalThis.setTimeout(resolve, milliseconds);
    signal?.addEventListener("abort", () => {
      globalThis.clearTimeout(timer);
      reject(new DOMException("Aborted", "AbortError"));
    }, { once: true });
  });
}

function safeRead(storage, key, fallback) {
  try {
    const value = storage?.getItem(key);
    return value === null || value === undefined ? fallback : value;
  } catch (error) {
    return fallback;
  }
}

function safeWrite(storage, key, value) {
  try {
    storage?.setItem(key, value);
  } catch (error) {
    // Preserve in-memory behavior when storage is unavailable.
  }
}

function safeRemove(storage, key) {
  try {
    storage?.removeItem(key);
  } catch (error) {
    // Preserve in-memory behavior when storage is unavailable.
  }
}

function abortError() {
  return new DOMException("The operation was aborted.", "AbortError");
}

export function useKeyFinder(options = {}) {
  const windowObject = options.windowObject || globalThis.window;
  const storage = options.storage || windowObject?.localStorage;
  const config = options.config || resolveKeyFinderConfiguration(windowObject);
  const api = options.api || createKeyFinderApi({ fetchImpl: options.fetchImpl });
  const sleep = options.sleep || defaultSleep;
  const setTimeoutFn = options.setTimeoutFn || globalThis.setTimeout;
  const clearTimeoutFn = options.clearTimeoutFn || globalThis.clearTimeout;
  const now = options.now || (() => new Date());
  const createId = options.createId || (() => `${Date.now()}-${Math.random().toString(16).slice(2)}`);

  const phase = ref("idle");
  const selectedFile = ref(null);
  const result = ref(null);
  const progress = reactive({ stage: "", value: 0 });
  const error = ref(null);
  const currentResultMode = ref(safeRead(storage, KEY_FINDER_RESULT_MODE_KEY, "quick") === "detailed" ? "detailed" : "quick");
  const history = ref(readHistory());
  const apiStatus = reactive({ state: "is-checking", code: "checkingApi" });
  const activeJobId = ref(null);
  const isDisposed = ref(false);
  const isAnalyzing = computed(() => ["submitting", "queued", "processing"].includes(phase.value));

  let requestSequence = 0;
  let activeRequest = null;
  let apiRetryTimer = null;
  let apiRetryCount = 0;
  let healthController = null;

  function readHistory() {
    try {
      const parsed = JSON.parse(safeRead(storage, KEY_FINDER_HISTORY_KEY, "[]"));
      return Array.isArray(parsed) ? parsed : [];
    } catch (parseError) {
      return [];
    }
  }

  function saveHistory(items) {
    const bounded = items.slice(0, 5);
    history.value = bounded;
    safeWrite(storage, KEY_FINDER_HISTORY_KEY, JSON.stringify(bounded));
  }

  function addHistoryItem(reference, data) {
    saveHistory([{
      id: createId(),
      reference,
      inputType: "file",
      finalKey: data.final_key,
      confidence: data.confidence,
      certainty: data.certainty,
      source: data.source,
      modelVersion: data.model_version,
      analysisData: data,
      time: now().toLocaleString()
    }, ...history.value]);
  }

  function applyResultMode(mode) {
    currentResultMode.value = mode === "detailed" ? "detailed" : "quick";
    safeWrite(storage, KEY_FINDER_RESULT_MODE_KEY, currentResultMode.value);
  }

  function setProgress(job, fallbackStage = "Analyzing audio") {
    progress.stage = job?.stage || fallbackStage;
    progress.value = clampProgress(job?.progress);
    phase.value = job?.status === "queued" || job?.status === "uploading" ? "queued" : "processing";
  }

  function completeProgress(job) {
    progress.stage = job?.stage || "Analysis complete";
    progress.value = 100;
  }

  function isCurrentRequest(sequence) {
    return activeRequest?.sequence === sequence && !isDisposed.value;
  }

  function beginRequest() {
    if (isAnalyzing.value) return null;
    const controller = new AbortController();
    const request = { sequence: ++requestSequence, controller, jobId: null, pollCount: 0 };
    activeRequest = request;
    activeJobId.value = null;
    result.value = null;
    error.value = null;
    phase.value = "submitting";
    return request;
  }

  function finishRequest(request) {
    if (activeRequest === request) activeRequest = null;
  }

  function reportError(message) {
    error.value = { message: String(message || ""), baseUrl: config.apiBaseUrl };
    phase.value = "failed";
  }

  function markApiUnavailableOnPreview() {
    apiStatus.state = "is-offline";
    apiStatus.code = "apiPreview";
  }

  async function ensureApiIsReachable(signal) {
    if (config.apiAvailable === false) {
      markApiUnavailableOnPreview();
      throw new Error("The Key Finder API is not available on preview builds.");
    }
    try {
      await api.health(config.apiBaseUrl, signal);
      apiStatus.state = "is-online";
      apiStatus.code = "apiConnected";
    } catch (requestError) {
      if (requestError.name === "AbortError") throw requestError;
      apiStatus.state = "is-offline";
      apiStatus.code = "apiOffline";
      throw new Error(`Cannot connect to the Key Finder API at ${config.apiBaseUrl}.`);
    }
  }

  async function pollJob(jobId, request) {
    while (isCurrentRequest(request.sequence)) {
      await sleep(JOB_POLL_DELAY_MS, request.controller.signal);
      if (!isCurrentRequest(request.sequence)) throw abortError();
      request.pollCount += 1;
      const job = await api.getJob(config.apiBaseUrl, jobId, request.controller.signal);
      if (!isCurrentRequest(request.sequence)) throw abortError();
      if (job.status === "completed") return job;
      if (job.status === "failed") throw new Error(job.error || "Audio analysis failed.");
      setProgress(job);
    }
    throw abortError();
  }

  async function resolveJob(job, request) {
    if (job.status === "completed") return job;
    if (!job.job_id) throw new Error("The API returned a job without an ID.");
    request.jobId = job.job_id;
    activeJobId.value = job.job_id;
    setProgress(job);
    return pollJob(job.job_id, request);
  }

  async function submitFile(file = selectedFile.value) {
    const validation = validateFileSelection(file);
    if (!validation.valid) {
      phase.value = "validation-error";
      error.value = { code: validation.code, baseUrl: config.apiBaseUrl };
      return false;
    }
    const request = beginRequest();
    if (!request) return false;
    setProgress({ status: "uploading", stage: "Uploading audio", progress: 4 });
    try {
      await ensureApiIsReachable(request.controller.signal);
      const created = await api.createFileJob(config.apiBaseUrl, file, request.controller.signal);
      if (!isCurrentRequest(request.sequence)) return false;
      const job = await resolveJob(created, request);
      if (!isCurrentRequest(request.sequence)) return false;
      const data = { ...job.result, cached: Boolean(job.cached) };
      completeProgress(job);
      result.value = data;
      phase.value = "succeeded";
      activeJobId.value = null;
      addHistoryItem(file.name, data);
      return true;
    } catch (requestError) {
      if (!isCurrentRequest(request.sequence)) return false;
      if (requestError.name === "AbortError") {
        phase.value = "cancelled";
        error.value = { code: "stopped", baseUrl: config.apiBaseUrl };
      } else {
        reportError(requestError.message);
      }
      return false;
    } finally {
      activeJobId.value = null;
      finishRequest(request);
    }
  }

  function cancel() {
    if (!activeRequest) return;
    const request = activeRequest;
    request.controller.abort();
    requestSequence += 1;
    activeRequest = null;
    activeJobId.value = null;
    phase.value = "cancelled";
    error.value = { code: "stopped", baseUrl: config.apiBaseUrl };
  }

  function resetAnalysis({ clearInputs = false } = {}) {
    requestSequence += 1;
    activeRequest?.controller.abort();
    activeRequest = null;
    activeJobId.value = null;
    result.value = null;
    error.value = null;
    progress.stage = "";
    progress.value = 0;
    phase.value = "idle";
    if (clearInputs) selectedFile.value = null;
  }

  function clearHistory() {
    safeRemove(storage, KEY_FINDER_HISTORY_KEY);
    history.value = [];
    result.value = null;
    if (!isAnalyzing.value) {
      error.value = null;
      phase.value = "idle";
    }
  }

  function showHistoryItem(item) {
    if (!item?.analysisData || isAnalyzing.value) return false;
    result.value = item.analysisData;
    error.value = null;
    phase.value = "succeeded";
    return true;
  }

  async function checkApiStatus() {
    if (isDisposed.value) return;
    if (config.apiAvailable === false) {
      markApiUnavailableOnPreview();
      return;
    }
    healthController?.abort();
    const controller = new AbortController();
    healthController = controller;
    const timeout = setTimeoutFn(() => controller.abort(), API_HEALTH_TIMEOUT_MS);
    apiStatus.state = "is-checking";
    apiStatus.code = apiRetryCount ? "apiStarting" : "checkingApi";
    try {
      await ensureApiIsReachable(controller.signal);
      apiRetryCount = 0;
      if (apiRetryTimer) clearTimeoutFn(apiRetryTimer);
      apiRetryTimer = null;
    } catch (requestError) {
      if (isDisposed.value) return;
      if (apiRetryCount < API_RETRY_LIMIT) {
        apiRetryCount += 1;
        apiStatus.state = "is-checking";
        apiStatus.code = "apiStarting";
        apiRetryTimer = setTimeoutFn(checkApiStatus, API_RETRY_DELAY_MS);
      } else {
        apiStatus.state = "is-offline";
        apiStatus.code = "apiOffline";
      }
    } finally {
      clearTimeoutFn(timeout);
      if (healthController === controller) healthController = null;
    }
  }

  function initialize() {
    checkApiStatus();
    const latest = history.value.find(item => item.analysisData);
    if (latest) {
      result.value = latest.analysisData;
      phase.value = "succeeded";
    }
  }

  function dispose() {
    isDisposed.value = true;
    requestSequence += 1;
    activeRequest?.controller.abort();
    activeRequest = null;
    healthController?.abort();
    healthController = null;
    if (apiRetryTimer) clearTimeoutFn(apiRetryTimer);
    apiRetryTimer = null;
    activeJobId.value = null;
  }

  return {
    activeJobId,
    apiStatus,
    applyResultMode,
    cancel,
    checkApiStatus,
    clearHistory,
    config,
    currentResultMode,
    dispose,
    error,
    history,
    initialize,
    isAnalyzing,
    phase,
    progress,
    result,
    resetAnalysis,
    selectedFile,
    showHistoryItem,
    submitFile
  };
}
