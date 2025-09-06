import React, { useState } from "react";
import { addChildProfile } from "../firebase/firestore";
import { useAuth } from "../firebase/AuthContext";
import { validateChildProfile, sanitizeInput } from "../utils/validation";
import "./AddChildProfile.css";

const AddChildProfile = ({ onProfileAdded, onCancel }) => {
  const [childName, setChildName] = useState("");
  const [childAge, setChildAge] = useState("");
  const [childGender, setChildGender] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const { currentUser } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();

    const profileData = {
      name: sanitizeInput(childName),
      age: parseInt(childAge),
      gender: childGender,
    };

    const validation = validateChildProfile(profileData);

    if (!validation.isValid) {
      setError(validation.errors.join(". "));
      return;
    }

    try {
      setLoading(true);
      setError("");

      await addChildProfile(currentUser.uid, profileData);

      setChildName("");
      setChildAge("");
      setChildGender("");
      onProfileAdded();
    } catch (err) {
      setError("Failed to add child profile. Please try again.");
      console.error("Error adding child profile:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="add-child-modal">
      <div className="add-child-content">
        <div className="add-child-header">
          <h3>Add Child Profile</h3>
          <p>Create a profile for your child to monitor their activity</p>
        </div>

        <form onSubmit={handleSubmit} className="child-form">
          <div className="form-group">
            <label htmlFor="child-name">Child's Name</label>
            <input
              id="child-name"
              type="text"
              placeholder="Enter child's name"
              value={childName}
              onChange={(e) => setChildName(e.target.value)}
              maxLength={20}
              autoFocus
            />
            <div className="form-help">Maximum 20 characters</div>
          </div>

          <div className="form-group">
            <label htmlFor="child-age">Age</label>
            <div className="age-input-group">
              <input
                id="child-age"
                type="number"
                placeholder="Age"
                value={childAge}
                onChange={(e) => setChildAge(e.target.value)}
                min="1"
                max="18"
              />
              <span>years old</span>
            </div>
            <div className="form-help">Ages 1-18 years</div>
          </div>

          <div className="form-group">
            <label htmlFor="child-gender">Gender</label>
            <select
              id="child-gender"
              value={childGender}
              onChange={(e) => setChildGender(e.target.value)}
            >
              <option value="">Select Gender</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
              <option value="prefer-not-to-say">Prefer not to say</option>
            </select>
          </div>

          {error && <div className="error-message">{error}</div>}

          <div className="form-actions">
            <button
              type="submit"
              className="submit-btn"
              disabled={
                loading || !childName.trim() || !childAge || !childGender
              }
            >
              {loading && <span className="loading-spinner"></span>}
              {loading ? "Adding..." : "Add Profile"}
            </button>
            <button type="button" className="cancel-btn" onClick={onCancel}>
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddChildProfile;
