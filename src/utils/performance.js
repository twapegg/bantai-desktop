// Performance and loading state utilities
import { useState, useCallback } from "react";

export const useLoadingStates = () => {
  const [states, setStates] = useState({
    isCapturing: false,
    isUploading: false,
    isProcessing: false,
  });

  const setLoadingState = useCallback((stateName, value) => {
    setStates((prev) => ({ ...prev, [stateName]: value }));
  }, []);

  const resetAllStates = useCallback(() => {
    setStates({
      isCapturing: false,
      isUploading: false,
      isProcessing: false,
    });
  }, []);

  const isAnyLoading = Object.values(states).some((state) => state);

  return {
    ...states,
    setLoadingState,
    resetAllStates,
    isAnyLoading,
  };
};

// Debounce utility for performance optimization
export const debounce = (func, wait) => {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
};

// Memory cleanup utilities
export const cleanupImageUrls = (urls) => {
  if (Array.isArray(urls)) {
    urls.forEach((url) => {
      if (url && url.startsWith("blob:")) {
        URL.revokeObjectURL(url);
      }
    });
  } else if (urls && urls.startsWith("blob:")) {
    URL.revokeObjectURL(urls);
  }
};
