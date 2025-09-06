import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  collection,
  addDoc,
} from "firebase/firestore";
import { db } from "./config";

// Get user profile data including children profiles
export async function getUserProfiles(userId) {
  try {
    const userDocRef = doc(db, "users", userId);
    const userDoc = await getDoc(userDocRef);

    if (userDoc.exists()) {
      const userData = userDoc.data();

      // Create profiles array with parent account first
      const profiles = [
        {
          id: "parent",
          name: userData.displayName || userData.email.split("@")[0],
          isParent: true,
          passwordProtected: true,
          avatar: userData.avatar || null,
        },
      ];

      // Add children profiles
      if (userData.children && Array.isArray(userData.children)) {
        userData.children.forEach((child, index) => {
          profiles.push({
            id: `child_${index}`,
            name: child.name,
            age: child.age || null,
            gender: child.gender || null,
            isParent: false,
            passwordProtected: false,
            avatar: child.avatar || null,
          });
        });
      }

      return profiles;
    } else {
      // Create initial user document if it doesn't exist
      const initialData = {
        email: "",
        displayName: "",
        children: [],
        createdAt: new Date(),
      };

      await setDoc(userDocRef, initialData);

      return [
        {
          id: "parent",
          name: "Parent",
          isParent: true,
          passwordProtected: true,
          avatar: null,
        },
      ];
    }
  } catch (error) {
    console.error("Error fetching user profiles:", error);
    throw error;
  }
}

// Add a new child profile
export async function addChildProfile(userId, childData) {
  try {
    const userDocRef = doc(db, "users", userId);
    const userDoc = await getDoc(userDocRef);

    if (userDoc.exists()) {
      const userData = userDoc.data();
      const children = userData.children || [];

      children.push({
        name: childData.name,
        age: childData.age || null,
        gender: childData.gender || null,
        avatar: childData.avatar || null,
        createdAt: new Date(),
      });

      await updateDoc(userDocRef, { children });
      return true;
    }

    return false;
  } catch (error) {
    console.error("Error adding child profile:", error);
    throw error;
  }
}

// Update user profile data
export async function updateUserProfile(userId, profileData) {
  try {
    const userDocRef = doc(db, "users", userId);
    await updateDoc(userDocRef, profileData);
    return true;
  } catch (error) {
    console.error("Error updating user profile:", error);
    throw error;
  }
}

// Get device information
export function getDeviceInfo() {
  const userAgent = navigator.userAgent;
  const platform = navigator.platform;
  const language = navigator.language;

  // Detect OS
  let os = "Unknown";
  if (userAgent.includes("Windows")) os = "Windows";
  else if (userAgent.includes("Mac")) os = "macOS";
  else if (userAgent.includes("Linux")) os = "Linux";

  // Get screen resolution
  const screenResolution = `${screen.width}x${screen.height}`;

  // Get timezone
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;

  return {
    os,
    platform,
    userAgent,
    language,
    screenResolution,
    timezone,
    timestamp: new Date().toISOString(),
  };
}

// Create a flagged content record in Firestore
export async function createFlaggedContentRecord(userId, flaggedData) {
  try {
    const flaggedContentRef = collection(db, "flagged_events");

    const recordData = {
      userId,
      timestamp: new Date(),
      child: flaggedData.child,
      childAge: flaggedData.childAge,
      childGender: flaggedData.childGender,
      device: flaggedData.device,
      analysis: flaggedData.analysis || null, // Complete /analyze response
      guidance: flaggedData.guidance || null, // Complete /parental-guidance response
      extractedText: flaggedData.extractedText,
      moderationResult: flaggedData.moderationResult,
      imageUrl: flaggedData.imageUrl,
      processed: false,
      createdAt: new Date(),
    };

    const docRef = await addDoc(flaggedContentRef, recordData);
    console.log("Flagged content record created with ID:", docRef.id);

    return {
      success: true,
      recordId: docRef.id,
      data: recordData,
    };
  } catch (error) {
    console.error("Error creating flagged content record:", error);
    throw error;
  }
}

// Update a flagged content record with additional information
export async function updateFlaggedContentRecord(recordId, updateData) {
  try {
    console.log("🔥 Firestore update starting:");
    console.log("- Record ID:", recordId);
    console.log("- Update data:", updateData);

    // Validate inputs
    if (!recordId) {
      throw new Error("Record ID is required for update");
    }
    if (!updateData || Object.keys(updateData).length === 0) {
      throw new Error("Update data is empty or null");
    }

    const recordRef = doc(db, "flagged_events", recordId);

    const finalUpdateData = {
      ...updateData,
      updatedAt: new Date(),
    };

    console.log("- Final update data:", finalUpdateData);
    console.log("- Updating document at path:", `flagged_events/${recordId}`);

    await updateDoc(recordRef, finalUpdateData);

    console.log("✅ Firestore update completed successfully");

    // Verify the update by reading the document back
    try {
      const updatedDoc = await getDoc(recordRef);
      if (updatedDoc.exists()) {
        console.log("✅ Verification: Document exists after update");
        console.log("- Updated document data:", updatedDoc.data());
      } else {
        console.error(
          "❌ Verification failed: Document doesn't exist after update"
        );
      }
    } catch (verifyError) {
      console.error("❌ Failed to verify update:", verifyError);
    }

    return { success: true };
  } catch (error) {
    console.error("❌ Error updating flagged content record:", error);
    console.error("Error details:", {
      message: error.message,
      code: error.code,
      stack: error.stack,
    });
    throw error;
  }
}
