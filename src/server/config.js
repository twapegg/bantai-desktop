// Server configuration constants
export const SERVER_CONFIG = {
  PORT: process.env.PORT || 3001,
  JSON_LIMIT: "50mb",
  URLENCODED_LIMIT: "50mb",
  TARGET_SIZE_KB: 1000,
  DEFAULT_QUALITY: 80,
  MIN_QUALITY: 10,
  QUALITY_STEP: 10,
};

export const CLOUDINARY_FOLDERS = {
  ORIGINAL: "screenshots/original",
  COMPRESSED: "screenshots/compressed",
};

export const HTTP_STATUS = {
  OK: 200,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  INTERNAL_SERVER_ERROR: 500,
};
