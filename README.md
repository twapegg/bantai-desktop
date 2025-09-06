# bant.AI Desktop Screenshot App

A minimalistic desktop application built with Electron and React that allows you to take screenshots, upload them to Cloudinary with automatic compression, and process them with custom APIs. Now featuring multi-user profile support with Firebase authentication.

## 🚀 Features

### Screenshot Functionality

- **Full Screen Capture**: Take screenshots of the entire screen with one click
- **Automatic Compression**: Images larger than 1MB are automatically compressed using Sharp
- **Cloudinary Integration**: Automatic upload to Cloudinary with optimized settings
- **Text Extraction**: Extract text content from screenshots using OCR API
- **Content Moderation**: Analyze extracted text using OpenAI's moderation API
- **Automated Actions**: Trigger additional actions when inappropriate content is detected

### User Authentication & Profiles

- **Firebase Authentication**: Secure email/password login with persistent sessions
- **Multi-User Profiles**: Netflix-style "Who's using this account?" interface
- **Parent/Child Accounts**: Parent accounts are password-protected, child accounts are open
- **Profile Management**: Add and manage child profiles from the main interface
- **Session Persistence**: Stay logged in across app restarts

### Security Features

- **Protected Parent Access**: Parent accounts require password confirmation
- **Secure Profile Switching**: Easy switching between profiles
- **Persistent Authentication**: Firebase handles secure session management

## Prerequisites

- Node.js (v16 or higher)
- npm or yarn
- A Cloudinary account for image storage
- A Firebase project for authentication and database

## 🛠️ Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` and configure your services:

#### Cloudinary Setup

- Visit [Cloudinary Console](https://cloudinary.com/console)
- Get your credentials and add them to `.env`:
  ```
  CLOUDINARY_CLOUD_NAME=your_cloud_name
  CLOUDINARY_API_KEY=your_api_key
  CLOUDINARY_API_SECRET=your_api_secret
  ```

#### Firebase Setup

- Visit [Firebase Console](https://console.firebase.google.com/)
- Create a new project
- Enable Authentication → Email/Password provider
- Enable Firestore Database
- Copy config values to `.env`:
  ```
  REACT_APP_FIREBASE_API_KEY=your_api_key
  REACT_APP_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
  REACT_APP_FIREBASE_PROJECT_ID=your_project_id
  REACT_APP_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
  REACT_APP_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
  REACT_APP_FIREBASE_APP_ID=your_app_id
  ```

#### Sign-up URL (Optional)

```
REACT_APP_SIGNUP_URL=https://your-webapp.com/signup
```

### 3. Customize the Processing API (Optional)

- Edit `src/server/api.js`
- Replace the mock processing endpoint with your actual API

## 🚀 Running the Application

```bash
npm start
```

This starts both the React development server and the Express API server concurrently.

## 📱 User Flow

### First Time Users

1. **Login Screen**: Enter email and password to authenticate
2. **Profile Selection**: Choose from available profiles or create new child profiles
3. **Screenshot App**: Access the main functionality

### Returning Users

1. **Auto-Login**: App remembers your authentication state
2. **Profile Selection**: Choose your profile (parent accounts require password)
3. **Continue**: Resume where you left off

### Profile Management

- **Add Child Profiles**: Click the "+" card to add new child accounts
- **Switch Profiles**: Use "Switch Profile" button in the main app
- **Parent Protection**: Parent accounts require email confirmation for access

### Production Build

```bash
npm run build
npm run dist
```

### Run Electron Only

```bash
npm run electron
```

## Project Structure

```
├── src/
│   ├── electron/
│   │   └── main.js          # Electron main process
│   ├── server/
│   │   └── api.js           # Express API server
│   ├── App.js               # React main component
│   ├── App.css              # Styles
│   ├── index.js             # React entry point
│   └── index.css            # Global styles
├── public/
│   └── index.html           # HTML template
├── package.json             # Dependencies and scripts
└── README.md               # This file
```

## API Endpoints

### POST /api/upload-screenshot

Uploads a screenshot to Cloudinary.

**Request**: Multipart form data with `screenshot` file
**Response**:

```json
{
  "success": true,
  "imageUrl": "https://res.cloudinary.com/...",
  "publicId": "screenshot_123456789"
}
```

### POST /api/process-image

Processes an uploaded image (customize this endpoint).

**Request**:

```json
{
  "imageUrl": "https://res.cloudinary.com/..."
}
```

**Response**:

```json
{
  "success": true,
  "data": {
    "processed": true,
    "result": "Processing result"
  }
}
```

## How It Works

1. **Screenshot Capture**: Uses Electron's `desktopCapturer` API to capture the entire screen
2. **Upload Process**: Converts the screenshot to a blob and uploads it via the Express API
3. **Cloudinary Storage**: The API server handles the Cloudinary upload and returns the image URL
4. **Custom Processing**: The image URL is then sent to your custom processing endpoint

## Customization

### Adding Your Custom API

Edit the `process-image` endpoint in `src/server/api.js`:

```javascript
app.post("/api/process-image", async (req, res) => {
  const { imageUrl } = req.body;

  // Replace this with your actual API call
  const response = await fetch("YOUR_CUSTOM_API_ENDPOINT", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ imageUrl }),
  });

  const result = await response.json();
  res.json({ success: true, data: result });
});
```

### Styling

The app uses a minimalistic design. Customize styles in:

- `src/App.css` - Main component styles
- `src/index.css` - Global styles

## Troubleshooting

### Screenshot Not Working

- Ensure your system allows screen capture
- On macOS, grant screen recording permissions to the app

### Cloudinary Upload Fails

- Verify your Cloudinary credentials in the `.env` file
- Check that your Cloudinary account is active

### API Server Issues

- Ensure port 3001 is available
- Check the console for error messages

## Building for Distribution

The app includes `electron-builder` for creating distributable packages:

```bash
npm run dist
```

This creates platform-specific installers in the `dist/` folder.

## License

ISC License - Feel free to modify and distribute as needed.
