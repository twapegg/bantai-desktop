// Input validation utilities
export const validateEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

export const validateChildProfile = (profile) => {
  const errors = [];

  if (!profile.name || profile.name.trim().length === 0) {
    errors.push("Child name is required");
  }

  if (!profile.age || profile.age < 1 || profile.age > 18) {
    errors.push("Child age must be between 1 and 18");
  }

  if (
    !profile.gender ||
    !["male", "female", "other", "prefer-not-to-say"].includes(profile.gender)
  ) {
    errors.push("Valid gender selection is required");
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};

export const sanitizeInput = (input) => {
  if (typeof input !== "string") return input;

  return input
    .replace(/[<>]/g, "") // Remove potential HTML tags
    .trim(); // Remove whitespace
};

export const validateFileUpload = (file) => {
  const errors = [];
  const MAX_SIZE = 10 * 1024 * 1024; // 10MB
  const ALLOWED_TYPES = ["image/png", "image/jpeg", "image/jpg"];

  if (!file) {
    errors.push("No file provided");
    return { isValid: false, errors };
  }

  if (file.size > MAX_SIZE) {
    errors.push("File size must be less than 10MB");
  }

  if (!ALLOWED_TYPES.includes(file.type)) {
    errors.push("File must be a PNG or JPEG image");
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};
