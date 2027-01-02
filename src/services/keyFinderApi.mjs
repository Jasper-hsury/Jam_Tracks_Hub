import { isPreviewHost } from "./siteHost.mjs";

export const KEY_FINDER_PRODUCTION_API_ORIGIN = "https://api.jamtrackshub.com";
export const DEFAULT_LOCAL_API_ORIGIN = "http://127.0.0.1:8000";

export function resolveKeyFinderConfiguration(windowObject) {
  const localHosts = new Set(["localhost", "127.0.0.1", ""]);
  const hostname = windowObject.location.hostname;
  const isLocalSite = localHosts.has(hostname);
  const apiAvailable = !isPreviewHost(hostname);
  let savedApiBaseUrl = null;
  try {
    savedApiBaseUrl = windowObject.localStorage.getItem("jasperMusicApiBaseUrl");
    if (savedApiBaseUrl && !isLocalSite) {
      windowObject.localStorage.removeItem("jasperMusicApiBaseUrl");
    }
  } catch (error) {
    savedApiBaseUrl = null;
  }

  const configured = windowObject.JASPER_MUSIC_CONFIG || {};
  const apiBaseUrl = isLocalSite
    ? (savedApiBaseUrl || configured.apiBaseUrl || DEFAULT_LOCAL_API_ORIGIN)
    : KEY_FINDER_PRODUCTION_API_ORIGIN;
  const productionApiBaseUrl = KEY_FINDER_PRODUCTION_API_ORIGIN;

  return {
    apiBaseUrl: apiBaseUrl.replace(/\/$/, ""),
    productionApiBaseUrl,
    // Preview builds skip every analyzer request; see siteHost.mjs.
    apiAvailable
  };
}

export function apiUrl(baseUrl, path) {
  return `${String(baseUrl || "").replace(/\/$/, "")}${path}`;
}

export async function readKeyFinderApiResponse(response) {
  const text = await response.text();
  let data = null;

  if (text.trim()) {
    try {
      data = JSON.parse(text);
    } catch (error) {
      throw new Error(
        `API returned ${response.status} ${response.statusText || "response"} instead of JSON. `
        + "The service may have restarted while processing the request."
      );
    }
  }

  if (!response.ok) {
    if (!data && [502, 503, 504].includes(response.status)) {
      throw new Error(`Render returned ${response.status}. The analyzer likely timed out or restarted.`);
    }
    throw new Error(data?.detail || `Analysis failed with status ${response.status}.`);
  }

  if (!data) throw new Error("The API returned an empty response.");
  return data;
}

export function createKeyFinderApi({ fetchImpl = globalThis.fetch } = {}) {
  async function request(url, options = {}) {
    const response = await fetchImpl(url, options);
    return readKeyFinderApiResponse(response);
  }

  return {
    async health(baseUrl, signal) {
      const response = await fetchImpl(apiUrl(baseUrl, "/api/health"), {
        method: "GET",
        cache: "no-store",
        signal
      });
      if (!response.ok) throw new Error(`API health check returned ${response.status}.`);
      return response;
    },
    async createFileJob(baseUrl, file, signal) {
      const body = new FormData();
      body.append("file", file);
      return request(apiUrl(baseUrl, "/api/analyze-file/jobs"), {
        method: "POST",
        body,
        signal
      });
    },
    async getJob(baseUrl, jobId, signal) {
      return request(apiUrl(baseUrl, `/api/analyze-file/jobs/${encodeURIComponent(jobId)}`), {
        method: "GET",
        cache: "no-store",
        signal
      });
    }
  };
}
