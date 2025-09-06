import React, { useState, useEffect } from "react";
import { getUserProfiles } from "../firebase/firestore";
import { useAuth } from "../firebase/AuthContext";
import AddChildProfile from "./AddChildProfile";
import "./ProfileSelector.css";

const ProfileSelector = ({ onProfileSelect }) => {
  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showPasswordPrompt, setShowPasswordPrompt] = useState(false);
  const [showAddChild, setShowAddChild] = useState(false);
  const [selectedProfile, setSelectedProfile] = useState(null);
  const [parentPassword, setParentPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const { currentUser, logout } = useAuth();

  useEffect(() => {
    fetchProfiles();
  }, [currentUser]);

  const fetchProfiles = async () => {
    if (!currentUser) return;

    try {
      setLoading(true);
      const userProfiles = await getUserProfiles(currentUser.uid);
      setProfiles(userProfiles);
    } catch (err) {
      setError("Failed to load profiles. Please try again.");
      console.error("Error fetching profiles:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleProfileClick = (profile) => {
    if (profile.passwordProtected) {
      setSelectedProfile(profile);
      setShowPasswordPrompt(true);
      setPasswordError("");
    } else {
      onProfileSelect(profile);
    }
  };

  const handlePasswordSubmit = (e) => {
    e.preventDefault();

    // In a real app, you'd verify the password against the user's actual password
    // For now, we'll use the Firebase user's email for verification
    if (parentPassword === currentUser.email) {
      setShowPasswordPrompt(false);
      setParentPassword("");
      setPasswordError("");
      onProfileSelect(selectedProfile);
    } else {
      setPasswordError("Incorrect password. Please try again.");
    }
  };

  const handleCancelPassword = () => {
    setShowPasswordPrompt(false);
    setSelectedProfile(null);
    setParentPassword("");
    setPasswordError("");
  };

  const handleAddChild = () => {
    setShowAddChild(true);
  };

  const handleChildAdded = () => {
    setShowAddChild(false);
    fetchProfiles(); // Refresh the profiles list
  };

  const handleCancelAddChild = () => {
    setShowAddChild(false);
  };

  if (loading) {
    return (
      <div className="profile-selector">
        <div className="profile-container">
          <h2>Loading profiles...</h2>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="profile-selector">
        <div className="profile-container">
          <h2>Error</h2>
          <p>{error}</p>
          <button onClick={fetchProfiles} className="retry-btn">
            Retry
          </button>
          <button onClick={logout} className="logout-btn">
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  if (showPasswordPrompt) {
    return (
      <div className="profile-selector">
        <div className="password-prompt">
          <h3>Enter Parent Password</h3>
          <p>This profile is password protected</p>
          <form onSubmit={handlePasswordSubmit}>
            <input
              type="password"
              placeholder="Enter your email address"
              value={parentPassword}
              onChange={(e) => setParentPassword(e.target.value)}
              autoFocus
            />
            {passwordError && <p className="error-message">{passwordError}</p>}
            <div className="password-buttons">
              <button type="submit" disabled={!parentPassword.trim()}>
                Continue
              </button>
              <button type="button" onClick={handleCancelPassword}>
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="profile-selector">
      <div className="profile-container">
        <h2>Who's using this account?</h2>
        <div className="profiles-grid">
          {profiles.map((profile) => (
            <div
              key={profile.id}
              className="profile-card"
              onClick={() => handleProfileClick(profile)}
            >
              <div className="profile-avatar">
                {profile.avatar ? (
                  <img src={profile.avatar} alt={profile.name} />
                ) : (
                  <div className="default-avatar">
                    {profile.name.charAt(0).toUpperCase()}
                  </div>
                )}
                {profile.passwordProtected && (
                  <div className="lock-icon">🔒</div>
                )}
              </div>
              <h3>{profile.name}</h3>
              {profile.isParent ? (
                <span className="parent-badge">Parent</span>
              ) : (
                <div className="child-demographics">
                  {profile.age && (
                    <span className="age-badge">Age {profile.age}</span>
                  )}
                  {profile.gender && (
                    <span className="gender-badge">
                      {profile.gender === "male"
                        ? "👦"
                        : profile.gender === "female"
                        ? "👧"
                        : profile.gender === "other"
                        ? "🧒"
                        : "👤"}
                    </span>
                  )}
                </div>
              )}
            </div>
          ))}

          {/* Add Child Profile Button */}
          <div
            className="profile-card add-profile-card"
            onClick={handleAddChild}
          >
            <div className="profile-avatar">
              <div className="add-icon">+</div>
            </div>
            <h3>Add Child</h3>
          </div>
        </div>
        <div className="profile-actions">
          <button onClick={logout} className="sign-out-btn">
            Sign Out
          </button>
        </div>
      </div>

      {showAddChild && (
        <AddChildProfile
          onProfileAdded={handleChildAdded}
          onCancel={handleCancelAddChild}
        />
      )}
    </div>
  );
};

export default ProfileSelector;
