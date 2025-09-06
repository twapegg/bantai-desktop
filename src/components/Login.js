import React, { useState } from "react";
import { useAuth } from "../firebase/AuthContext";
import "./Auth.css";

const { shell } = window.require("electron");

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const { login, error } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!email || !password) {
      return;
    }

    try {
      setIsLoading(true);
      await login(email, password);
    } catch (error) {
      console.error("Login failed:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignUp = () => {
    // Open your web app's sign up page in the default browser
    const signUpUrl =
      process.env.REACT_APP_SIGNUP_URL ||
      "https://hackaton-bantai.vercel.app/signup";
    shell.openExternal(signUpUrl);
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h2>Sign In</h2>
        <p className="auth-subtitle">
          Welcome back! Sign in to start protecting your child.
        </p>

        {error && <div className="error-message">{error}</div>}

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <input
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={isLoading}
              className="auth-input"
            />
          </div>

          <div className="form-group">
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              disabled={isLoading}
              className="auth-input"
            />
          </div>

          <button
            type="submit"
            disabled={isLoading || !email || !password}
            className="auth-button signin-button"
          >
            {isLoading ? "Signing In..." : "Sign In"}
          </button>
        </form>

        <div className="auth-footer">
          <p>Don't have an account?</p>
          <button
            onClick={handleSignUp}
            className="auth-button signup-button"
            type="button"
          >
            Sign Up
          </button>
        </div>
      </div>
    </div>
  );
}

export default Login;
