const {
  app,
  BrowserWindow,
  ipcMain,
  desktopCapturer,
  dialog,
  screen,
} = require("electron");
const path = require("path");
const isDev = !app.isPackaged;

let mainWindow;
let blockingWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 300,
    height: 300,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
      enableRemoteModule: true,
    },
    resizable: true,
    maximizable: true,
    minimizable: true,
    title: "bant.AI",
  });

  const startUrl = isDev
    ? "http://localhost:3000"
    : `file://${path.join(__dirname, "../../build/index.html")}`;

  mainWindow.loadURL(startUrl);

  if (isDev) {
    mainWindow.webContents.openDevTools();
  }

  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

function createBlockingWindow() {
  if (blockingWindow) {
    blockingWindow.focus();
    return;
  }

  const primaryDisplay = screen.getPrimaryDisplay();
  const { width, height } = primaryDisplay.workAreaSize;

  blockingWindow = new BrowserWindow({
    width: width,
    height: height,
    x: 0,
    y: 0,
    fullscreen: true,
    alwaysOnTop: true,
    frame: false,
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    closable: false,
    skipTaskbar: true,
    show: false, // Don't show immediately - we'll show it manually for faster loading
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
      enableRemoteModule: true,
    },
    title: "Content Blocked - bant.AI",
  });

  // Create optimized blocking overlay HTML content (minified for faster loading)
  const blockingHTML = `<!DOCTYPE html><html><head><style>@import url('https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700&display=swap');*{margin:0;padding:0;box-sizing:border-box}body{font-family:'Poppins',-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;background:linear-gradient(135deg,#03585F 0%,#095c62 100%);color:white;height:100vh;display:flex;justify-content:center;align-items:center;overflow:hidden}.overlay-container{text-align:center;max-width:600px;padding:3rem;background:rgba(238,148,113,0.1);border-radius:20px;border:2px solid rgba(238,148,113,0.3);box-shadow:0 25px 50px rgba(3,88,95,0.5);backdrop-filter:blur(10px);animation:slideIn 0.3s ease-out}.warning-icon{font-size:5rem;margin-bottom:1.5rem;animation:pulse 2s infinite}.title{font-size:2.5rem;font-weight:600;margin-bottom:1rem;text-shadow:2px 2px 4px rgba(0,0,0,0.3);font-family:'Poppins',sans-serif}.message{font-size:1.3rem;line-height:1.6;margin-bottom:2rem;opacity:0.95}.details{background:rgba(3,88,95,0.3);padding:1.5rem;border-radius:12px;margin-bottom:2rem;text-align:left}.details h4{margin-bottom:1rem;color:#EE9471}.details p{margin:0.5rem 0;font-size:1rem}.passcode-section{margin-top:2rem}.passcode-input{padding:1rem;font-size:1.2rem;border:2px solid rgba(238,148,113,0.3);border-radius:8px;background:rgba(238,148,113,0.1);color:white;text-align:center;width:200px;margin:1rem;font-family:'Poppins',sans-serif}.passcode-input::placeholder{color:rgba(255,255,255,0.7)}.unlock-btn{padding:1rem 2rem;font-size:1.1rem;background:linear-gradient(135deg,#f1c3b1,#eea571);color:#03585F;border:none;border-radius:8px;cursor:pointer;font-weight:600;font-family:'Poppins',sans-serif;transition:all 0.2s ease;margin:0 0.5rem}.unlock-btn:hover{background:linear-gradient(135deg,#eea571,#f1c3b1);transform:translateY(-2px)}.contact-btn{padding:1rem 2rem;font-size:1.1rem;background:rgba(238,148,113,0.2);color:white;border:1px solid rgba(238,148,113,0.3);border-radius:8px;cursor:pointer;font-weight:600;font-family:'Poppins',sans-serif;transition:all 0.2s ease;margin:0 0.5rem}.contact-btn:hover{background:rgba(238,148,113,0.3)}.error-message{color:#EE9471;margin-top:1rem;font-weight:600}.instructions{font-size:0.9rem;opacity:0.8;margin-top:1.5rem;font-style:italic}@keyframes slideIn{from{opacity:0;transform:translateY(-50px) scale(0.9)}to{opacity:1;transform:translateY(0) scale(1)}}@keyframes pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.1)}}</style></head><body><div class="overlay-container"><div class="warning-icon">🚨</div><h1 class="title">Content Blocked</h1><p class="message">Potentially harmful content has been detected and this screen has been blocked for safety.</p><div class="details"><h4>🛡️ Protection Details</h4><p><strong>Profile:</strong> <span id="profileName">Loading...</span></p><p><strong>Time Blocked:</strong> <span id="blockTime">Loading...</span></p><p><strong>Reason:</strong> Inappropriate content detected in screenshot</p><p><strong>Status:</strong> Parent notification sent</p></div><div class="passcode-section"><p style="margin-bottom:1rem;"><strong>Parent/Guardian Access Required</strong></p><input type="password" class="passcode-input" id="passcode" placeholder="Enter Passcode" maxlength="6"><br><button class="unlock-btn" onclick="attemptUnlock()">Unlock Screen</button><button class="contact-btn" onclick="contactParent()">Contact Parent</button><div class="error-message" id="errorMessage"></div></div><p class="instructions">This blocking screen will remain active until a parent/guardian enters the correct passcode.</p></div><script>const{ipcRenderer}=require('electron');document.getElementById('blockTime').textContent=new Date().toLocaleString();ipcRenderer.invoke('get-blocking-info').then(info=>{if(info){document.getElementById('profileName').textContent=info.profileName||'Unknown'}});document.getElementById('passcode').addEventListener('keypress',function(e){if(e.key==='Enter'){attemptUnlock()}});function attemptUnlock(){const passcode=document.getElementById('passcode').value;const errorDiv=document.getElementById('errorMessage');if(!passcode){errorDiv.textContent='Please enter a passcode';return}ipcRenderer.invoke('verify-parent-passcode',passcode).then(isValid=>{if(isValid){errorDiv.textContent='';ipcRenderer.invoke('close-blocking-window')}else{errorDiv.textContent='Incorrect passcode. Please try again.';document.getElementById('passcode').value='';document.getElementById('passcode').focus()}})}function contactParent(){ipcRenderer.invoke('contact-parent');document.getElementById('errorMessage').textContent='Parent notification sent'}document.addEventListener('keydown',function(e){if((e.altKey&&e.key==='F4')||(e.ctrlKey&&e.key==='w')||(e.ctrlKey&&e.key==='q')||e.key==='F11'){e.preventDefault();return false}});setTimeout(()=>{document.getElementById('passcode').focus()},100)</script></body></html>`;

  blockingWindow.loadURL(
    `data:text/html;charset=utf-8,${encodeURIComponent(blockingHTML)}`
  );

  blockingWindow.on("closed", () => {
    blockingWindow = null;
  });

  // Prevent the window from being closed by normal means
  blockingWindow.on("close", (event) => {
    event.preventDefault();
  });

  return blockingWindow;
}

app.whenReady().then(createWindow);

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

// Handle screenshot capture
ipcMain.handle("capture-screenshot", async () => {
  try {
    const sources = await desktopCapturer.getSources({
      types: ["screen"],
      thumbnailSize: { width: 1920, height: 1080 },
    });

    if (sources.length > 0) {
      // Get the primary screen (first source)
      const primarySource = sources[0];
      return primarySource.thumbnail.toPNG();
    }

    throw new Error("No screen sources found");
  } catch (error) {
    console.error("Screenshot capture failed:", error);
    throw error;
  }
});

// Handle file save dialog
ipcMain.handle("save-file-dialog", async () => {
  const result = await dialog.showSaveDialog(mainWindow, {
    defaultPath: "screenshot.png",
    filters: [{ name: "PNG Images", extensions: ["png"] }],
  });

  return result;
});

// Handle creating blocking window
ipcMain.handle("create-blocking-window", async (event, blockingInfo) => {
  try {
    console.log("🚨 URGENT: Creating blocking window immediately");

    // Close existing blocking window if any
    if (blockingWindow && !blockingWindow.isDestroyed()) {
      blockingWindow.close();
    }

    // Create new blocking window with optimized settings
    createBlockingWindow();

    // Store blocking info for the overlay
    global.blockingInfo = blockingInfo;

    // Show immediately without waiting for content to load
    blockingWindow.show();
    blockingWindow.focus();
    blockingWindow.setAlwaysOnTop(true, "screen-saver");

    console.log("✅ Blocking window activated instantly");

    return { success: true };
  } catch (error) {
    console.error("❌ Failed to create blocking window:", error);
    return { success: false, error: error.message };
  }
});

// Handle closing blocking window
ipcMain.handle("close-blocking-window", async () => {
  try {
    if (blockingWindow) {
      blockingWindow.destroy();
      blockingWindow = null;
    }
    return { success: true };
  } catch (error) {
    console.error("Failed to close blocking window:", error);
    return { success: false, error: error.message };
  }
});

// Handle getting blocking info
ipcMain.handle("get-blocking-info", async () => {
  return global.blockingInfo || null;
});

// Handle passcode verification
ipcMain.handle("verify-parent-passcode", async (event, passcode) => {
  // Default passcode - in a real app, this would be stored securely
  const defaultPasscode = "123456";

  // You could also get this from a secure storage or user preferences
  const validPasscodes = [defaultPasscode, "parent123", "unlock"];

  return validPasscodes.includes(passcode);
});

// Handle parent contact
ipcMain.handle("contact-parent", async () => {
  // In a real app, this would send an email, SMS, or app notification
  console.log("Parent contact requested - notification would be sent here");

  // For now, just focus the main window to show notification
  if (mainWindow) {
    mainWindow.focus();
    mainWindow.webContents.send("parent-contact-requested");
  }

  return { success: true };
});
