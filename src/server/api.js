// Load environment variables
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const multer = require("multer");
const cloudinary = require("cloudinary").v2;
const sharp = require("sharp");
const fetch = require("node-fetch");

const app = express();
const PORT = process.env.PORT || 3001;

// Configure CORS
app.use(cors());
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// Verify configuration on startup
const checkConfig = () => {
  const missingVars = [];
  if (!process.env.CLOUDINARY_CLOUD_NAME)
    missingVars.push("CLOUDINARY_CLOUD_NAME");
  if (!process.env.CLOUDINARY_API_KEY) missingVars.push("CLOUDINARY_API_KEY");
  if (!process.env.CLOUDINARY_API_SECRET)
    missingVars.push("CLOUDINARY_API_SECRET");
  if (!process.env.RESEND_API_KEY) missingVars.push("RESEND_API_KEY");
  if (!process.env.RESEND_FROM_EMAIL) missingVars.push("RESEND_FROM_EMAIL");

  if (missingVars.length > 0) {
    console.error("❌ Missing environment variables:", missingVars.join(", "));
  }
};
checkConfig();

// Helper function to get image size from URL
async function getImageSizeFromUrl(imageUrl) {
  try {
    const response = await fetch(imageUrl, { method: "HEAD" });
    const contentLength = response.headers.get("content-length");
    return contentLength ? parseInt(contentLength) : 0;
  } catch (error) {
    console.error("Error getting image size:", error);
    return 0;
  }
}

// Helper function to compress image
async function compressImage(imageUrl, targetSizeKB = 1000) {
  try {
    // Download the image
    const response = await fetch(imageUrl);
    if (!response.ok) {
      throw new Error(`Failed to fetch image: ${response.status}`);
    }

    const imageBuffer = await response.buffer();
    const originalSize = imageBuffer.length;

    // Compress the image using Sharp
    let quality = 80; // Start with 80% quality
    let compressedBuffer;

    do {
      compressedBuffer = await sharp(imageBuffer).jpeg({ quality }).toBuffer();

      if (compressedBuffer.length <= targetSizeKB * 1024) {
        break;
      }

      quality -= 10;
    } while (quality > 10 && compressedBuffer.length > targetSizeKB * 1024);

    // Upload compressed image to Cloudinary
    const result = await new Promise((resolve, reject) => {
      cloudinary.uploader
        .upload_stream(
          {
            resource_type: "image",
            folder: "screenshots/compressed",
            public_id: `compressed_screenshot_${Date.now()}`,
            format: "jpg",
          },
          (error, result) => {
            if (error) reject(error);
            else resolve(result);
          }
        )
        .end(compressedBuffer);
    });

    return {
      compressedUrl: result.secure_url,
      originalSize: originalSize,
      compressedSize: compressedBuffer.length,
      quality: quality,
    };
  } catch (error) {
    console.error("Error compressing image:", error);
    throw error;
  }
}

// Configure multer for memory storage
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

// Upload screenshot to Cloudinary (with pre-upload compression)
app.post(
  "/api/upload-screenshot",
  upload.single("screenshot"),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No file provided" });
      }

      const originalBuffer = req.file.buffer;
      const originalSizeKB = originalBuffer.length / 1024;
      const originalSizeMB = originalSizeKB / 1024;

      console.log(
        `Original screenshot size: ${originalSizeKB.toFixed(
          2
        )} KB (${originalSizeMB.toFixed(2)} MB)`
      );

      let finalBuffer = originalBuffer;
      let finalFormat = "png";
      let compressionInfo = null;

      // Compress if larger than 1MB before uploading to Cloudinary
      if (originalSizeMB > 1) {
        try {
          let quality = 80; // Start with 80% quality
          let compressedBuffer;

          do {
            compressedBuffer = await sharp(originalBuffer)
              .jpeg({ quality })
              .toBuffer();

            if (compressedBuffer.length <= 1024 * 1024) {
              // 1MB target
              break;
            }

            quality -= 10;
          } while (quality > 10 && compressedBuffer.length > 1024 * 1024);

          finalBuffer = compressedBuffer;
          finalFormat = "jpg";

          compressionInfo = {
            wasCompressed: true,
            originalSize: originalBuffer.length,
            compressedSize: compressedBuffer.length,
            quality: quality,
            savings:
              (
                ((originalBuffer.length - compressedBuffer.length) /
                  originalBuffer.length) *
                100
              ).toFixed(2) + "%",
          };
        } catch (compressionError) {
          console.error(
            "Pre-upload compression failed, uploading original:",
            compressionError
          );
          compressionInfo = {
            wasCompressed: false,
            error: compressionError.message,
          };
        }
      } else {
        compressionInfo = {
          wasCompressed: false,
          reason: "Image size is under 1MB",
        };
      }

      // Upload final buffer to Cloudinary
      const result = await new Promise((resolve, reject) => {
        cloudinary.uploader
          .upload_stream(
            {
              resource_type: "image",
              folder: "screenshots",
              public_id: `screenshot_${Date.now()}`,
              format: finalFormat,
            },
            (error, result) => {
              if (error) reject(error);
              else resolve(result);
            }
          )
          .end(finalBuffer);
      });

      const finalSizeKB = finalBuffer.length / 1024;
      const finalSizeMB = finalSizeKB / 1024;

      console.log(`Image uploaded to Cloudinary: ${result.secure_url}`);
      console.log(
        `Final uploaded size: ${finalSizeKB.toFixed(
          2
        )} KB (${finalSizeMB.toFixed(2)} MB)`
      );

      res.json({
        success: true,
        imageUrl: result.secure_url,
        publicId: result.public_id,
        sizeInfo: {
          originalSizeKB: originalSizeKB.toFixed(2),
          originalSizeMB: originalSizeMB.toFixed(2),
          finalSizeKB: finalSizeKB.toFixed(2),
          finalSizeMB: finalSizeMB.toFixed(2),
        },
        compression: compressionInfo,
      });
    } catch (error) {
      console.error("Upload error:", error);
      res.status(500).json({
        error: "Failed to upload screenshot",
        details: error.message,
      });
    }
  }
);

// Process image with custom API call (compression already handled during upload)
app.post("/api/process-image", async (req, res) => {
  try {
    const { imageUrl, customApiUrl } = req.body;

    if (!imageUrl) {
      return res.status(400).json({ error: "Image URL is required" });
    }

    console.log("Processing image:", imageUrl);

    // Step 1: Get current image size (should already be ≤1MB from upload)
    const imageSizeBytes = await getImageSizeFromUrl(imageUrl);
    const imageSizeKB = imageSizeBytes / 1024;
    const imageSizeMB = imageSizeKB / 1024;

    console.log(
      `Current image size: ${imageSizeKB.toFixed(2)} KB (${imageSizeMB.toFixed(
        2
      )} MB)`
    );

    // Step 2: Send to your custom API
    let customApiResult = null;

    if (customApiUrl) {
      try {
        console.log(`Sending to custom API: ${customApiUrl}`);
        const response = await fetch(customApiUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            imageUrl: imageUrl,
            imageSize: {
              sizeKB: imageSizeKB.toFixed(2),
              sizeMB: imageSizeMB.toFixed(2),
            },
          }),
        });

        if (response.ok) {
          customApiResult = await response.json();
          console.log("Custom API response received");
        } else {
          throw new Error(
            `Custom API responded with status: ${response.status}`
          );
        }
      } catch (apiError) {
        console.error("Custom API call failed:", apiError);
        customApiResult = {
          error: apiError.message,
          success: false,
        };
      }
    } else {
      // Mock response when no custom API is provided
      customApiResult = {
        processed: true,
        message: "Mock processing (no custom API configured)",
        timestamp: new Date().toISOString(),
      };
    }

    // Step 3: Return result
    const result = {
      success: true,
      imageInfo: {
        imageUrl: imageUrl,
        currentSizeKB: imageSizeKB.toFixed(2),
        currentSizeMB: imageSizeMB.toFixed(2),
        note: "Image was already optimized during upload to stay ≤1MB",
      },
      customApiResult: customApiResult,
      processedAt: new Date().toISOString(),
    };

    res.json(result);
  } catch (error) {
    console.error("Processing error:", error);
    res.status(500).json({
      error: "Failed to process image",
      details: error.message,
    });
  }
});

// Email sending endpoint
app.post("/api/send-email", async (req, res) => {
  try {
    console.log("📧 Email endpoint called with data:", req.body);

    const {
      to,
      subject,
      html,
      from = process.env.RESEND_FROM_EMAIL,
    } = req.body;

    // Validate required fields
    if (!to || !subject || !html) {
      return res.status(400).json({
        success: false,
        error: "Missing required fields: to, subject, html",
      });
    }

    if (!process.env.RESEND_API_KEY) {
      return res.status(500).json({
        success: false,
        error: "Resend API key not configured",
      });
    }

    // Call Resend API
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: from,
        to: [to],
        subject: subject,
        html: html,
      }),
    });

    const result = await response.json();

    if (!response.ok) {
      console.error("❌ Resend API error:", result);
      return res.status(response.status).json({
        success: false,
        error: "Failed to send email",
        details: result,
      });
    }

    console.log("✅ Email sent successfully:", result);
    res.json({
      success: true,
      messageId: result.id,
      message: "Email sent successfully",
    });
  } catch (error) {
    console.error("❌ Email sending error:", error);
    res.status(500).json({
      success: false,
      error: "Internal server error",
      details: error.message,
    });
  }
});

// Health check endpoint
app.get("/api/health", (req, res) => {
  res.json({ status: "OK", timestamp: new Date().toISOString() });
});

app.listen(PORT, () => {
  console.log(`API server running on http://localhost:${PORT}`);
});
