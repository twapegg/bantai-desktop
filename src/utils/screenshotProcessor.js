// Processing utilities for screenshot analysis pipeline
import {
  createFlaggedContentRecord,
  updateFlaggedContentRecord,
  getDeviceInfo,
} from "../firebase/firestore";
import {
  sendFlaggedContentEmail,
  calculateSeverityLevel,
  formatFlaggedCategories,
  truncateAnalysis,
} from "../services/emailService";
import { getBackendUrl } from "../constants/apiEndpoints";

export class ScreenshotProcessor {
  constructor(currentUser, currentProfile, setStatus, setProcessResult) {
    this.currentUser = currentUser;
    this.currentProfile = currentProfile;
    this.setStatus = setStatus;
    this.setProcessResult = setProcessResult;
  }

  async extractText(imageUrl) {
    this.setStatus("Extracting text from image...");

    const response = await fetch(getBackendUrl("extract-text"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ image_url: imageUrl }),
    });

    const result = await response.json();
    if (!result.text) {
      throw new Error("Failed to extract text from image");
    }

    return result;
  }

  async moderateContent(text, imageUrl) {
    this.setStatus("🛡️ Checking content safety...");

    const response = await fetch(getBackendUrl("moderate"), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Priority: "high",
      },
      body: JSON.stringify({
        text,
        image_url: imageUrl,
        priority: "high",
      }),
    });

    if (!response.ok) {
      throw new Error(`Moderation failed: ${response.status}`);
    }

    const moderationResult = await response.json();

    // Log immediately for debugging
    console.log("⚡ Fast moderation result:", moderationResult);

    return moderationResult;
  }

  transformModerationResult(moderationResult) {
    return {
      ...moderationResult,
      reasons: moderationResult.categories
        ? Object.keys(moderationResult.categories).filter(
            (key) => moderationResult.categories[key]
          )
        : [],
    };
  }

  async getContentAnalysis(transformedModerationResult, deviceInfo) {
    console.log("📞 Calling API Route 1 for content details...");

    const response = await fetch(getBackendUrl("analyze"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        moderationResult: transformedModerationResult,
        child: {
          name: this.currentProfile?.name || "Unknown",
          age: this.currentProfile?.age || null,
          gender: this.currentProfile?.gender || null,
          isParent: this.currentProfile?.isParent || false,
        },
        device: deviceInfo,
        timestamp: new Date().toISOString(),
      }),
    });

    if (response.ok) {
      return await response.json();
    } else {
      const errorText = await response.text();
      console.error("❌ Analyze API call failed:", response.status, errorText);
      return null;
    }
  }

  async getParentalGuidance(transformedModerationResult, deviceInfo, label) {
    console.log("📞 Calling API Route 2 for action guidance...");

    const response = await fetch(getBackendUrl("parental-guidance"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        moderationResult: transformedModerationResult,
        label: label || "Unknown",
        child: {
          name: this.currentProfile?.name || "Unknown",
          age: this.currentProfile?.age || null,
          gender: this.currentProfile?.gender || null,
          isParent: this.currentProfile?.isParent || false,
        },
        device: deviceInfo,
        timestamp: new Date().toISOString(),
      }),
    });

    if (response.ok) {
      return await response.json();
    } else {
      const errorText = await response.text();
      console.error("❌ Guidance API call failed:", response.status, errorText);
      return null;
    }
  }

  async processFlaggedContent(moderationResult, imageUrl, extractedText) {
    this.setStatus("Content flagged - creating record...");

    const deviceInfo = getDeviceInfo();
    const transformedModerationResult =
      this.transformModerationResult(moderationResult);

    try {
      // Create initial flagged content record
      const flaggedRecord = await createFlaggedContentRecord(
        this.currentUser.uid,
        {
          child: this.currentProfile?.name || "Unknown",
          childAge: this.currentProfile?.age || null,
          childGender: this.currentProfile?.gender || null,
          device: deviceInfo,
          extractedText,
          moderationResult,
          imageUrl,
          analysis: null,
          guidance: null,
        }
      );

      console.log(
        "🚨 Content flagged! Record created:",
        flaggedRecord.recordId
      );
      this.setStatus("Flagged content record created - getting analysis...");

      // Get content analysis and parental guidance
      const [analysisData, guidanceData] = await Promise.all([
        this.getContentAnalysis(transformedModerationResult, deviceInfo),
        this.getParentalGuidance(transformedModerationResult, deviceInfo, null),
      ]);

      // Update the record with analysis and guidance
      await updateFlaggedContentRecord(flaggedRecord.recordId, {
        analysis: analysisData,
        guidance: guidanceData,
        processed: true,
      });

      // Send email notification
      await this.sendEmailNotification(
        analysisData,
        guidanceData,
        flaggedRecord.recordId,
        deviceInfo
      );

      // Update process result
      this.setProcessResult((prevResult) => ({
        ...prevResult,
        flaggedContentRecord: {
          recordId: flaggedRecord.recordId,
          analysis: analysisData,
          guidance: guidanceData,
          device: deviceInfo,
        },
      }));

      this.setStatus(
        "⚠️ Content flagged, recorded, and parent notified via email"
      );
    } catch (error) {
      console.error("Error processing flagged content:", error);
      this.setStatus("⚠️ Content flagged but processing failed");
    }
  }

  async sendEmailNotification(
    analysisData,
    guidanceData,
    recordId,
    deviceInfo
  ) {
    try {
      await sendFlaggedContentEmail({
        parentEmail: this.currentUser?.email || "parent@example.com",
        parentName: this.currentUser?.displayName || "Parent",
        childName: this.currentProfile?.name || "Unknown Child",
        childAge: this.currentProfile?.age || "Unknown",
        timestamp: new Date().toISOString(),
        analysis: truncateAnalysis(analysisData?.analysis),
        flaggedCategories: formatFlaggedCategories(
          analysisData?.flagged_categories
        ),
        severityLevel: calculateSeverityLevel(analysisData?.severity_scores),
        guidance: guidanceData?.guidance || "No guidance available",
        deviceInfo: `${deviceInfo.os} (${deviceInfo.platform})`,
        recordId,
      });
      console.log("✅ Email notification sent successfully");
    } catch (emailError) {
      console.error("❌ Failed to send email notification:", emailError);
    }
  }

  async processScreenshot(imageUrl, extractedText, moderationResult) {
    // Store the complete processing result
    this.setProcessResult({
      extractedText,
      moderationResult,
      imageInfo: {
        url: imageUrl,
        flagged: moderationResult.flagged,
      },
    });

    // Check if content is flagged and process accordingly
    if (moderationResult.flagged === true) {
      await this.processFlaggedContent(
        moderationResult,
        imageUrl,
        extractedText
      );
    } else {
      this.setStatus("✅ Content approved - no action needed");
    }
  }
}
