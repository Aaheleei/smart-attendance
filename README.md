# SmartAttend

AI-powered face recognition attendance system built with React 18 and face-api.js.

## Features

- Register employees with 5-angle face capture
- Automatic face recognition attendance marking
- Real-time camera feed with bounding boxes (green = known, red = unknown)
- 2-second hold detection to mark attendance
- Dashboard with present/absent/late status per day
- Reports with CSV export and bar chart
- All data stored in localStorage — no backend needed

## Prerequisites

- Node.js 16+ and npm

## Setup

### 1. Install dependencies

```
npm install
```

### 2. Download face-api.js model files

The models are NOT included in this repository. Download them manually:

**Base URL:**
```
https://github.com/justadudewhohacks/face-api.js/tree/master/weights
```

**Files required** (download the raw file for each):

For face detection (ssdMobilenetv1):
- `ssd_mobilenetv1_model-weights_manifest.json`
- `ssd_mobilenetv1_model-shard1`

For face landmarks (faceLandmark68Net):
- `face_landmark_68_model-weights_manifest.json`
- `face_landmark_68_model-shard1`

For face recognition (faceRecognitionNet):
- `face_recognition_model-weights_manifest.json`
- `face_recognition_model-shard1`

**Place all 6 files in:** `public/models/`

#### Quick download using curl (run from project root):

```bash
cd public/models

BASE=https://raw.githubusercontent.com/justadudewhohacks/face-api.js/master/weights

curl -O $BASE/ssd_mobilenetv1_model-weights_manifest.json
curl -O $BASE/ssd_mobilenetv1_model-shard1
curl -O $BASE/face_landmark_68_model-weights_manifest.json
curl -O $BASE/face_landmark_68_model-shard1
curl -O $BASE/face_recognition_model-weights_manifest.json
curl -O $BASE/face_recognition_model-shard1
```

### 3. Start the app

```
npm start
```

Open [http://localhost:3000](http://localhost:3000)

## Usage

### Register an Employee
1. Go to **Register** (`/register`)
2. Click **Load Face Models** (first time only — loads ~6MB)
3. Fill in Employee ID, Name, Department, Role
4. Capture 5 face photos following the on-screen hints
5. Click **Register Employee**

### Mark Attendance
1. Go to **Attendance** (`/attendance`)
2. Click **Load Models** then **Start Camera**
3. Click **Start Recognition**
4. Walk up to camera — green box appears with name
5. Hold still for 2 seconds — attendance marks automatically
6. Today's attendance list appears on the right

### Dashboard
- Go to **Dashboard** (`/dashboard`)
- Pick any date with the date picker
- Filter by department or status (Present/Late/Absent)

### Reports
- Go to **Reports** (`/reports`)
- Pick a date range
- View per-employee attendance percentages
- Click **Export CSV** to download data

## Project Structure

```
smart-attend/
  public/
    index.html
    models/           ← face-api.js model files go here
  src/
    pages/            ← page components
    components/       ← reusable UI components
    context/          ← React Context (AttendanceContext)
    utils/            ← faceRecognition, storage, dateHelpers
    App.jsx
    index.js
```

## Tech Stack

- React 18
- React Router v6
- face-api.js 0.22.2 (TensorFlow.js-based browser face recognition)
- localStorage (no backend)

## Notes

- Camera permission must be granted in the browser
- Face recognition runs entirely in the browser — no data is sent anywhere
- Models load once per session (~5-10 seconds on first load)
- Each employee stores 5 face descriptors for improved accuracy
- Late threshold: arrivals after 9:30 AM are marked as Late
