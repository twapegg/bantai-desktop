import React, { createContext, useContext, useEffect, useState } from "react";
import {
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  setPersistence,
  browserLocalPersistence,
} from "firebase/auth";
import { auth } from "./config";

const AuthContext = createContext();

export function useAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [currentProfile, setCurrentProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Sign in function
  async function login(email, password) {
    try {
      setError(null);
      // Set persistence to LOCAL (survives browser/app restarts)
      await setPersistence(auth, browserLocalPersistence);
      const result = await signInWithEmailAndPassword(auth, email, password);
      return result;
    } catch (error) {
      setError(error.message);
      throw error;
    }
  }

  // Sign out function
  async function logout() {
    try {
      setError(null);
      setCurrentProfile(null); // Clear selected profile
      await signOut(auth);
    } catch (error) {
      setError(error.message);
      throw error;
    }
  }

  // Profile selection function
  function selectProfile(profile) {
    setCurrentProfile(profile);
    localStorage.setItem("selectedProfile", JSON.stringify(profile));
  }

  // Clear profile selection
  function clearProfile() {
    setCurrentProfile(null);
    localStorage.removeItem("selectedProfile");
  }

  // Listen for authentication state changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setLoading(false);

      // If user is logged out, clear profile
      if (!user) {
        setCurrentProfile(null);
        localStorage.removeItem("selectedProfile");
      } else {
        // Try to restore selected profile from localStorage
        const savedProfile = localStorage.getItem("selectedProfile");
        if (savedProfile) {
          try {
            setCurrentProfile(JSON.parse(savedProfile));
          } catch (error) {
            console.error("Error parsing saved profile:", error);
            localStorage.removeItem("selectedProfile");
          }
        }
      }
    });

    return unsubscribe;
  }, []);

  const value = {
    currentUser,
    currentProfile,
    login,
    logout,
    selectProfile,
    clearProfile,
    error,
    loading,
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
}
