// Email notification service for flagged content alerts
// Using Resend API for reliable email delivery

import { getLocalApiUrl } from "../constants/apiEndpoints";

export async function sendFlaggedContentEmail(emailData) {
  try {
    console.log("📧 Sending flagged content email via Resend...");
    return await sendWithResend(emailData);
  } catch (error) {
    console.error("❌ Error sending flagged content email:", error);
    throw error;
  }
}

// Resend - Modern email API (via backend proxy)
async function sendWithResend(emailData) {
  console.log("📧 Preparing email for backend API...");
  console.log("- To:", emailData.parentEmail);
  console.log("- Child:", emailData.childName);

  const emailPayload = {
    to: emailData.parentEmail,
    subject: `🚨 Content Alert: ${
      emailData.childName
    } - ${emailData.severityLevel.toUpperCase()} Risk Detected`,
    html: generateEmailHTML(emailData),
  };

  console.log("📧 Sending via backend API...");

  const response = await fetch(getLocalApiUrl("send-email"), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(emailPayload),
  });

  if (response.ok) {
    const result = await response.json();
    console.log("✅ Email sent successfully via backend:", result);
    return {
      success: true,
      result,
      emailId: result.messageId,
      service: "resend",
    };
  } else {
    const errorData = await response.json().catch(() => ({}));
    const errorText =
      errorData.error || errorData.message || (await response.text());
    console.error("❌ Backend email API failed:", {
      status: response.status,
      error: errorText,
      payload: emailPayload,
    });
    throw new Error(`Email API failed: ${response.status} - ${errorText}`);
  }
}

// Generate HTML email template
function generateEmailHTML(emailData) {
  const severityColor = {
    critical: "#dc2626", // red-600
    high: "#ea580c", // orange-600
    medium: "#d97706", // amber-600
    low: "#65a30d", // lime-600
  };

  const color = severityColor[emailData.severityLevel] || "#6b7280";

  return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Content Alert - bant.AI</title>
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
        .content { background: #f9fafb; padding: 30px; border: 1px solid #e5e7eb; }
        .alert-box { background: ${color}; color: white; padding: 20px; border-radius: 8px; margin: 20px 0; }
        .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin: 20px 0; }
        .info-item { background: white; padding: 15px; border-radius: 6px; border-left: 4px solid ${color}; }
        .footer { background: #374151; color: #d1d5db; padding: 20px; text-align: center; border-radius: 0 0 8px 8px; font-size: 14px; }
        .button { background: ${color}; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block; margin: 10px 0; }
        @media (max-width: 600px) { .info-grid { grid-template-columns: 1fr; } }
    </style>
</head>
<body>
    <div class="header">
        <h1>🚨 Content Alert</h1>
        <p>bant.AI Family Safety Monitor</p>
    </div>
    
    <div class="content">
        <h2>Hello ${emailData.parentName},</h2>
        
        <div class="alert-box">
            <h3>⚠️ Potentially Harmful Content Detected</h3>
            <p>Our monitoring system has detected content that may require your attention involving <strong>${
              emailData.childName
            }</strong>.</p>
        </div>
        
        <div class="info-grid">
            <div class="info-item">
                <h4>👤 Child Information</h4>
                <p><strong>Name:</strong> ${emailData.childName}<br>
                <strong>Age:</strong> ${emailData.childAge} years old</p>
            </div>
            
            <div class="info-item">
                <h4>⏰ When</h4>
                <p>${new Date(emailData.timestamp).toLocaleString()}</p>
            </div>
            
            <div class="info-item">
                <h4>📱 Device</h4>
                <p>${emailData.device}</p>
            </div>
            
            <div class="info-item">
                <h4>🎯 Severity Level</h4>
                <p style="color: ${color}; font-weight: bold; text-transform: uppercase;">${
    emailData.severityLevel
  }</p>
            </div>
        </div>
        
        <div class="info-item" style="margin: 20px 0;">
            <h4>🏷️ Flagged Categories</h4>
            <p>${formatFlaggedCategories(emailData.categories)}</p>
        </div>
        
        <div class="info-item" style="margin: 20px 0;">
            <h4>📋 Content Analysis</h4>
            <p>${truncateAnalysis(emailData.analysis)}</p>
        </div>
        
        ${
          emailData.guidance?.guidance
            ? `
        <div class="info-item" style="margin: 20px 0; border-left-color: #059669;">
            <h4>💡 Recommended Actions</h4>
            <p>${emailData.guidance.guidance}</p>
        </div>
        `
            : ""
        }
        
        <div style="text-align: center; margin: 30px 0;">
            <a href="#" class="button">View Full Report</a>
        </div>
        
        <div style="background: #fef3c7; border: 1px solid #f59e0b; padding: 15px; border-radius: 6px; margin: 20px 0;">
            <h4 style="color: #92400e; margin: 0 0 10px 0;">⚡ What to do next:</h4>
            <ul style="color: #92400e; margin: 0; padding-left: 20px;">
                <li>Have a conversation with ${
                  emailData.childName
                } about online safety</li>
                <li>Review their device usage and set appropriate boundaries</li>
                <li>Consider additional parental controls if needed</li>
                <li>Contact support if you need assistance: support@bant.ai</li>
            </ul>
        </div>
    </div>
    
    <div class="footer">
        <p><strong>bant.AI Family Safety Monitor</strong></p>
        <p>This alert was generated automatically. Record ID: ${
          emailData.recordId
        }</p>
        <p>If you believe this is an error, please contact our support team.</p>
    </div>
</body>
</html>
  `.trim();
}

// Helper function to determine severity level from scores
export function calculateSeverityLevel(severityScores) {
  if (!severityScores) return "medium";

  // Find the highest score across all categories
  const maxScore = Math.max(...Object.values(severityScores));

  if (maxScore >= 0.8) return "critical";
  if (maxScore >= 0.5) return "high";
  if (maxScore >= 0.3) return "medium";
  return "low";
}

// Helper function to format flagged categories for email
export function formatFlaggedCategories(categories) {
  if (!categories || !Array.isArray(categories)) return "Unknown";

  return categories
    .map((category) => {
      // Clean up category names for display
      return category
        .replace(/[-_]/g, " ")
        .replace(/\b\w/g, (l) => l.toUpperCase());
    })
    .join(", ");
}

// Helper function to truncate analysis text for email
export function truncateAnalysis(analysis, maxLength = 300) {
  if (!analysis || typeof analysis !== "string") return "No analysis available";

  if (analysis.length <= maxLength) return analysis;

  return analysis.substring(0, maxLength) + "...";
}
