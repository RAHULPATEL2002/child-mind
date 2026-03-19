import axiosImport from "axios/dist/browser/axios.cjs";

const resolveAxios = (mod) => {
  const candidates = [mod, mod?.default, mod?.default?.default, mod?.axios];
  for (const candidate of candidates) {
    if (candidate && typeof candidate.create === "function") {
      return candidate;
    }
  }
  return null;
};

const buildUrlWithParams = (baseUrl, params) => {
  if (!params || typeof params !== "object") return baseUrl;
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === "") return;
    if (Array.isArray(value)) {
      value.forEach((item) => searchParams.append(key, String(item)));
      return;
    }
    searchParams.append(key, String(value));
  });
  const queryString = searchParams.toString();
  if (!queryString) return baseUrl;
  return baseUrl.includes("?") ? `${baseUrl}&${queryString}` : `${baseUrl}?${queryString}`;
};

const createFetchClient = () => {
  const client = {
    defaults: {
      baseURL: process.env.REACT_APP_API_URL || "http://localhost:8000",
      headers: {
        common: {},
      },
    },
    interceptors: {
      request: { use: () => {} },
      response: { use: () => {} },
    },
  };

  const parseResponseBody = async (response) => {
    const contentType = response.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      try {
        return await response.json();
      } catch (error) {
        return null;
      }
    }
    try {
      const text = await response.text();
      return text || null;
    } catch (error) {
      return null;
    }
  };

  const request = async (method, url, data = null, config = {}) => {
    const isAbsolute = /^https?:\/\//i.test(String(url || ""));
    const baseUrl = isAbsolute ? String(url) : `${client.defaults.baseURL}${url}`;
    const finalUrl = buildUrlWithParams(baseUrl, config.params);

    const headers = {
      ...client.defaults.headers.common,
      ...(config.headers || {}),
    };

    try {
      const access = localStorage.getItem("access");
      if (access && !headers.Authorization) {
        headers.Authorization = `Bearer ${access}`;
      }
    } catch (error) {
      // Ignore storage failures.
    }

    const init = {
      method,
      headers,
    };

    if (data !== null && data !== undefined && method !== "GET" && method !== "DELETE") {
      if (data instanceof FormData) {
        init.body = data;
      } else {
        if (!init.headers["Content-Type"]) {
          init.headers["Content-Type"] = "application/json";
        }
        init.body = JSON.stringify(data);
      }
    }

    const response = await fetch(finalUrl, init);
    const responseData = await parseResponseBody(response);

    if (
      response.status === 401 &&
      !config._retry &&
      !config._skipRefresh &&
      !String(url || "").includes("/api/token/")
    ) {
      try {
        const refresh = localStorage.getItem("refresh");
        if (refresh) {
          const refreshRes = await request(
            "POST",
            "/api/token/refresh/",
            { refresh },
            { _skipRefresh: true, _retry: true }
          );
          const newAccess = refreshRes?.data?.access;
          if (newAccess) {
            localStorage.setItem("access", newAccess);
            client.defaults.headers.common.Authorization = `Bearer ${newAccess}`;
            return request(method, url, data, { ...config, _retry: true });
          }
        }
      } catch (error) {
        // Refresh failed; fall through to auth reset below.
      }

      try {
        localStorage.removeItem("access");
        localStorage.removeItem("refresh");
      } catch (error) {
        // Ignore storage failures.
      }
      if (typeof window !== "undefined" && window.location) {
        window.location.href = "/";
      }
    }

    if (!response.ok) {
      const message =
        (typeof responseData === "object" && responseData && responseData.detail) ||
        (typeof responseData === "string" && responseData) ||
        `Request failed with status ${response.status}`;
      const error = new Error(message);
      error.response = {
        status: response.status,
        data: responseData,
        headers: Object.fromEntries(response.headers.entries()),
      };
      error.config = { method, url, data, ...config };
      throw error;
    }

    return {
      data: responseData,
      status: response.status,
      headers: Object.fromEntries(response.headers.entries()),
    };
  };

  client.get = (url, config = {}) => request("GET", url, null, config);
  client.post = (url, data = null, config = {}) => request("POST", url, data, config);
  client.put = (url, data = null, config = {}) => request("PUT", url, data, config);
  client.patch = (url, data = null, config = {}) => request("PATCH", url, data, config);
  client.delete = (url, config = {}) => request("DELETE", url, null, config);

  return client;
};

const axios = resolveAxios(axiosImport);

let api = null;

if (axios) {
  api = axios.create({
    baseURL: process.env.REACT_APP_API_URL || "http://localhost:8000",
    headers: {
      "Content-Type": "application/json",
    },
  });

  api.interceptors.request.use(
    (config) => {
      const access = localStorage.getItem("access");
      if (access) {
        config.headers.Authorization = `Bearer ${access}`;
      }
      return config;
    },
    (error) => Promise.reject(error)
  );

  api.interceptors.response.use(
    (response) => response,
    async (error) => {
      const originalRequest = error.config;

      if (error.response?.status === 401 && !originalRequest._retry) {
        if (originalRequest?.url?.includes("/api/token/")) {
          return Promise.reject(error);
        }

        originalRequest._retry = true;

        try {
          const refresh = localStorage.getItem("refresh");
          if (!refresh) throw new Error("No refresh token");

          const res = await axios.post(`${api.defaults.baseURL}/api/token/refresh/`, { refresh });
          const newAccess = res.data.access;
          localStorage.setItem("access", newAccess);

          api.defaults.headers.common.Authorization = `Bearer ${newAccess}`;
          originalRequest.headers.Authorization = `Bearer ${newAccess}`;

          return api(originalRequest);
        } catch (err) {
          localStorage.removeItem("access");
          localStorage.removeItem("refresh");
          window.location.href = "/";
          return Promise.reject(err);
        }
      }

      return Promise.reject(error);
    }
  );
} else {
  api = createFetchClient();
}

export default api;
