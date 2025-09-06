// API endpoint constants
export const API_ENDPOINTS = {
  BACKEND_BASE:
    process.env.REACT_APP_BACKEND_URL || "http://localhost:5000/",
  LOCAL_API_BASE: "http://localhost:3001/api",

  // Backend API endpoints
  EXTRACT_TEXT: "extract-text",
  MODERATE: "moderate",
  ANALYZE: "analyze",
  PARENTAL_GUIDANCE: "parental-guidance",

  // Local API endpoints
  UPLOAD_SCREENSHOT: "upload-screenshot",
  SEND_EMAIL: "send-email",
};

export const getBackendUrl = (endpoint) =>
  `${API_ENDPOINTS.BACKEND_BASE}/${endpoint}`;
export const getLocalApiUrl = (endpoint) =>
  `${API_ENDPOINTS.LOCAL_API_BASE}/${endpoint}`;
