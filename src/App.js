import React, { useState } from "react";
import "./App.css";
import { AuthProvider, useAuth } from "./firebase/AuthContext";
import Login from "./components/Login";
import ProfileSelector from "./components/ProfileSelector";
import ErrorBoundary from "./components/ErrorBoundary";
import { getDeviceInfo } from "./firebase/firestore";
import { ScreenshotProcessor } from "./utils/screenshotProcessor";
import { getLocalApiUrl } from "./constants/apiEndpoints";
import { useLoadingStates } from "./utils/performance";

const { ipcRenderer } = window.require("electron");

function ScreenshotApp() {
  const { isCapturing, isUploading, setLoadingState, resetAllStates } =
    useLoadingStates();
  const [status, setStatus] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [processResult, setProcessResult] = useState(null);
  const [uploadInfo, setUploadInfo] = useState(null);
  const [isMonitoring, setIsMonitoring] = useState(false);
  const [intervalSeconds, setIntervalSeconds] = useState(5);
  const [monitoringInterval, setMonitoringInterval] = useState(null);
  const { currentUser, currentProfile, logout, clearProfile } = useAuth();

  const captureScreenshot = async () => {
    try {
      setLoadingState("isCapturing", true);
      setStatus("Capturing screenshot...");

      const screenshotBuffer = await ipcRenderer.invoke("capture-screenshot");

      setStatus("Screenshot captured! Uploading to Cloudinary...");
      setLoadingState("isCapturing", false);
      setLoadingState("isUploading", true);

      // Convert buffer to FormData for upload
      const blob = new Blob([screenshotBuffer], { type: "image/png" });
      const formData = new FormData();
      formData.append("screenshot", blob, "screenshot.png");

      // Upload to Cloudinary via our API
      const uploadResponse = await fetch(getLocalApiUrl("upload-screenshot"), {
        method: "POST",
        body: formData,
      });

      const uploadResult = await uploadResponse.json();

      if (uploadResult.success) {
        setImageUrl(uploadResult.imageUrl);
        setUploadInfo({
          sizeInfo: uploadResult.sizeInfo,
          compression: uploadResult.compression,
        });

        if (uploadResult.compression?.wasCompressed) {
          setStatus(
            `Screenshot compressed and uploaded! Saved ${uploadResult.compression.savings}`
          );
        } else {
          setStatus("Screenshot uploaded successfully!");
        }

        setLoadingState("isUploading", false);
        setLoadingState("isProcessing", true);

        // Initialize screenshot processor
        const processor = new ScreenshotProcessor(
          currentUser,
          currentProfile,
          setStatus,
          setProcessResult
        );

        // Run text extraction first
        const extractResult = await processor.extractText(
          uploadResult.imageUrl
        );

        // Run moderation immediately after text extraction
        const moderationResult = await processor.moderateContent(
          extractResult.text,
          uploadResult.imageUrl
        );

        // 🚨 IMMEDIATELY show blocking window if content is flagged
        if (moderationResult.flagged) {
          const blockingInfo = {
            profileName: currentProfile?.name || "Unknown",
            flaggedAt: new Date().toISOString(),
            moderationResult: moderationResult,
            imageUrl: uploadResult.imageUrl,
            extractedText: extractResult.text,
          };

          setStatus("⚠️ FLAGGED CONTENT DETECTED - Activating protection...");

          // Create blocking window immediately (don't await - run in parallel)
          ipcRenderer
            .invoke("create-blocking-window", blockingInfo)
            .then((result) => {
              if (!result.success) {
                console.error(
                  "❌ Failed to activate blocking window:",
                  result.error
                );
              }
            })
            .catch((error) => {
              console.error("❌ Error creating blocking window:", error);
            });
        }

        // Continue with the rest of the processing pipeline in the background
        // This allows the blocking window to appear immediately while other processing continues
        processor
          .processScreenshot(
            uploadResult.imageUrl,
            extractResult.text,
            moderationResult
          )
          .then(() => {
            // Update final status after all processing is complete
            if (moderationResult.flagged) {
              setStatus("⚠️ Content blocked - All processing complete");
            } else {
              setStatus("✅ Processing complete - Content approved");
            }
          })
          .catch((error) => {
            console.error("Error in background processing:", error);
            setStatus("⚠️ Processing completed with errors");
          });
      } else {
        setStatus("Failed to upload screenshot: " + uploadResult.error);
      }
    } catch (error) {
      console.error("Error:", error);
      setStatus("Error: " + error.message);
    } finally {
      resetAllStates();
    }
  };

  const resetApp = () => {
    setStatus("");
    setImageUrl("");
    setProcessResult(null);
    setUploadInfo(null);
  };

  const startMonitoring = () => {
    if (monitoringInterval) {
      clearInterval(monitoringInterval);
    }

    setIsMonitoring(true);
    setStatus(
      `🔍 Monitoring started - Screenshots every ${intervalSeconds} seconds`
    );

    // Take first screenshot immediately
    captureScreenshot();

    // Set up interval for subsequent screenshots
    const interval = setInterval(() => {
      captureScreenshot();
    }, intervalSeconds * 1000);

    setMonitoringInterval(interval);
  };

  const stopMonitoring = () => {
    if (monitoringInterval) {
      clearInterval(monitoringInterval);
      setMonitoringInterval(null);
    }
    setIsMonitoring(false);
    setStatus("📴 Monitoring stopped");
  };

  const handleMonitoringToggle = () => {
    if (isMonitoring) {
      stopMonitoring();
    } else {
      startMonitoring();
    }
  };

  const handleIntervalChange = (e) => {
    const newInterval = parseInt(e.target.value);
    setIntervalSeconds(newInterval);

    // If monitoring is active, restart with new interval
    if (isMonitoring) {
      stopMonitoring();
      // Brief delay to show the change, then restart
      setTimeout(() => {
        startMonitoring();
      }, 500);
    }
  };

  // Cleanup monitoring on unmount
  React.useEffect(() => {
    return () => {
      if (monitoringInterval) {
        clearInterval(monitoringInterval);
      }
    };
  }, [monitoringInterval]);

  // Listen for parent contact requests from blocking window
  React.useEffect(() => {
    const handleParentContact = () => {
      setStatus("🚨 Parent contact requested from blocking window");
      // You could show a notification or send an actual alert here
    };

    if (window.require) {
      const { ipcRenderer } = window.require("electron");
      ipcRenderer.on("parent-contact-requested", handleParentContact);

      return () => {
        ipcRenderer.removeListener(
          "parent-contact-requested",
          handleParentContact
        );
      };
    }
  }, []);

  return (
    <div className="app">
      <header className="header">
        <div className="header-left">
          <img src="/logo.png" alt="bant.AI Logo" className="logo" />
          <h1>bant.AI</h1>
        </div>

        {/* Profile Info */}
        <div className="user-info">
          <div className="profile-section">
            <div className="profile-details">
              <div className="profile-avatar">
                <img src={currentProfile?.avatar} alt={currentProfile?.name} />
              </div>
              <p className="profile-name">{currentProfile?.name}</p>
            </div>
            <div className="profile-actions">
              <button onClick={clearProfile} className="change-profile-btn">
                Switch Profile
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="main-content">
        <div className="controls">
          <div className="monitoring-controls">
            <div className="monitoring-toggle">
              <label className="toggle-switch">
                <input
                  type="checkbox"
                  checked={isMonitoring}
                  onChange={handleMonitoringToggle}
                />
                <span className="toggle-slider"></span>
              </label>
              <span className="toggle-label">
                {isMonitoring ? "Monitoring ON" : "Monitoring OFF"}
              </span>
            </div>

            <div className="interval-control">
              <label htmlFor="interval-input">Check every:</label>
              <input
                id="interval-input"
                type="number"
                min="1"
                max="60"
                value={intervalSeconds}
                onChange={handleIntervalChange}
                disabled={isMonitoring}
              />
              <span>seconds</span>
            </div>
          </div>

          {(imageUrl || processResult) && (
            <button onClick={resetApp} className="reset-btn">
              Reset
            </button>
          )}
        </div>

        {status && (
          <div className="status">
            <p>{status}</p>
          </div>
        )}

        {imageUrl && (
          <div className="result">
            <h3>Uploaded Image:</h3>
            <a
              href={imageUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="image-link"
            >
              View Screenshot
            </a>

            {uploadInfo && (
              <div className="upload-info">
                <h4>Upload Information:</h4>
                <p>
                  <strong>Original Size:</strong>{" "}
                  {uploadInfo.sizeInfo.originalSizeMB} MB
                </p>
                <p>
                  <strong>Final Size:</strong> {uploadInfo.sizeInfo.finalSizeMB}{" "}
                  MB
                </p>

                {uploadInfo.compression && (
                  <div className="compression-details">
                    {uploadInfo.compression.wasCompressed ? (
                      <div>
                        <p>
                          <strong>✓ Compressed before upload</strong>
                        </p>
                        <p>
                          <strong>Quality:</strong>{" "}
                          {uploadInfo.compression.quality}%
                        </p>
                        <p>
                          <strong>Space Saved:</strong>{" "}
                          {uploadInfo.compression.savings}
                        </p>
                      </div>
                    ) : (
                      <p>
                        <strong>✗ No compression needed</strong> (
                        {uploadInfo.compression.reason})
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {processResult && (
          <div className="result">
            <h3>Processing Results:</h3>

            {/* Extracted Text Section */}
            {processResult.extractedText && (
              <div className="extracted-text">
                <h4>📄 Extracted Text:</h4>
                <div className="text-content">
                  {processResult.extractedText.length > 0 ? (
                    <p>{processResult.extractedText}</p>
                  ) : (
                    <p>
                      <em>No text detected in image</em>
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Moderation Results Section */}
            {processResult.moderationResult && (
              <div className="moderation-result">
                <h4>🛡️ Content Moderation:</h4>
                <div
                  className={`moderation-status ${
                    processResult.moderationResult.flagged
                      ? "flagged"
                      : "approved"
                  }`}
                >
                  <p>
                    <strong>Status:</strong>
                    {processResult.moderationResult.flagged ? (
                      <span className="status-flagged"> ⚠️ FLAGGED</span>
                    ) : (
                      <span className="status-approved"> ✅ APPROVED</span>
                    )}
                  </p>

                  {/* Show detailed moderation categories if available */}
                  {processResult.moderationResult.categories && (
                    <div className="moderation-categories">
                      <h5>Categories Checked:</h5>
                      <div className="categories-grid">
                        {Object.entries(
                          processResult.moderationResult.categories
                        ).map(([category, flagged]) => (
                          <div
                            key={category}
                            className={`category-item ${
                              flagged ? "category-flagged" : "category-clear"
                            }`}
                          >
                            <span className="category-name">{category}</span>
                            <span className="category-status">
                              {flagged ? "❌" : "✅"}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Show confidence scores if available */}
                  {processResult.moderationResult.category_scores && (
                    <details className="moderation-scores">
                      <summary>View Confidence Scores</summary>
                      <pre className="scores-data">
                        {JSON.stringify(
                          processResult.moderationResult.category_scores,
                          null,
                          2
                        )}
                      </pre>
                    </details>
                  )}
                </div>
              </div>
            )}

            {/* Image Information */}
            {processResult.imageInfo && (
              <div className="image-info">
                <h4>🖼️ Image Information:</h4>
                <p>
                  <strong>URL:</strong>
                  <a
                    href={processResult.imageInfo.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    View Image
                  </a>
                </p>
                <p>
                  <strong>Content Status:</strong>
                  <span
                    className={
                      processResult.imageInfo.flagged
                        ? "status-flagged"
                        : "status-approved"
                    }
                  >
                    {processResult.imageInfo.flagged
                      ? " Flagged Content"
                      : " Safe Content"}
                  </span>
                </p>
              </div>
            )}

            {/* Flagged Content Record */}
            {processResult.flaggedContentRecord && (
              <div className="flagged-record">
                <h4>🚨 Flagged Content Record:</h4>
                <div className="record-details">
                  <p>
                    <strong>Record ID:</strong>{" "}
                    {processResult.flaggedContentRecord.recordId}
                  </p>
                  <div className="child-profile-info">
                    <p>
                      <strong>Child Profile:</strong>{" "}
                      {currentProfile?.name || "Unknown"}
                    </p>
                    {currentProfile?.age && (
                      <p>
                        <strong>Age:</strong> {currentProfile.age} years old
                      </p>
                    )}
                    {currentProfile?.gender && (
                      <p>
                        <strong>Gender:</strong>{" "}
                        {currentProfile.gender === "male"
                          ? "Male"
                          : currentProfile.gender === "female"
                          ? "Female"
                          : currentProfile.gender === "other"
                          ? "Other"
                          : "Prefer not to say"}
                      </p>
                    )}
                  </div>
                  <p>
                    <strong>Device:</strong>{" "}
                    {processResult.flaggedContentRecord.device?.os} (
                    {processResult.flaggedContentRecord.device?.platform})
                  </p>

                  {processResult.flaggedContentRecord.analysis && (
                    <div className="content-details">
                      <h5>📋 Analysis Results:</h5>
                      <p>
                        <strong>Content:</strong>{" "}
                        {processResult.flaggedContentRecord.analysis.content ||
                          "No content provided"}
                      </p>
                      <p>
                        <strong>Label:</strong>{" "}
                        <span className="content-label">
                          {processResult.flaggedContentRecord.analysis.label ||
                            "No label provided"}
                        </span>
                      </p>
                    </div>
                  )}

                  {processResult.flaggedContentRecord.guidance && (
                    <div className="action-details">
                      <h5>⚡ Parental Guidance:</h5>
                      <p>
                        <strong>Action:</strong>{" "}
                        {processResult.flaggedContentRecord.guidance.action ||
                          "No action provided"}
                      </p>
                      <p>
                        <strong>Guidance:</strong>{" "}
                        {processResult.flaggedContentRecord.guidance.guidance ||
                          "No guidance provided"}
                      </p>
                    </div>
                  )}

                  <details className="device-details">
                    <summary>View Device Information</summary>
                    <pre className="device-data">
                      {JSON.stringify(
                        processResult.flaggedContentRecord.device,
                        null,
                        2
                      )}
                    </pre>
                  </details>

                  {/* Complete API Responses */}
                  {processResult.flaggedContentRecord.analysis && (
                    <details className="api-response-details">
                      <summary>View Complete Analysis Response</summary>
                      <pre className="api-response-data">
                        {JSON.stringify(
                          processResult.flaggedContentRecord.analysis,
                          null,
                          2
                        )}
                      </pre>
                    </details>
                  )}

                  {processResult.flaggedContentRecord.guidance && (
                    <details className="api-response-details">
                      <summary>View Complete Guidance Response</summary>
                      <pre className="api-response-data">
                        {JSON.stringify(
                          processResult.flaggedContentRecord.guidance,
                          null,
                          2
                        )}
                      </pre>
                    </details>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <AuthenticatedApp />
      </AuthProvider>
    </ErrorBoundary>
  );
}

function AuthenticatedApp() {
  const { currentUser, currentProfile, loading, selectProfile } = useAuth();

  if (loading) {
    return (
      <div className="App">
        <div className="loading-container">
          <h2>Loading...</h2>
        </div>
      </div>
    );
  }

  // Show login if no user
  if (!currentUser) {
    return <Login />;
  }

  // Show profile selector if user is logged in but no profile selected
  if (!currentProfile) {
    return <ProfileSelector onProfileSelect={selectProfile} />;
  }

  // Show main app if user is logged in and profile is selected
  return <ScreenshotApp />;
}

export default App;
