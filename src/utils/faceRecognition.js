import * as faceapi from 'face-api.js';

let modelsLoaded = false;
let loadingPromise = null;

const MODEL_URL = '/models';

export async function loadModels() {
  if (modelsLoaded) return true;
  if (loadingPromise) return loadingPromise;

  loadingPromise = (async () => {
    try {
      await Promise.all([
        faceapi.nets.ssdMobilenetv1.loadFromUri(MODEL_URL),
        faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
        faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
      ]);
      console.log('All models loaded successfully');
      modelsLoaded = true;
      loadingPromise = null;
      return true;
    } catch (error) {
      console.error('Model loading failed:', error);
      loadingPromise = null;
      return false;
    }
  })();

  return loadingPromise;
}

export function areModelsLoaded() {
  return modelsLoaded;
}

export async function captureFaceDescriptor(videoElement) {
  if (!modelsLoaded) return null;

  const detection = await faceapi
    .detectSingleFace(videoElement)
    .withFaceLandmarks()
    .withFaceDescriptor();

  if (!detection) return null;
  return Array.from(detection.descriptor);
}

export async function recogniseFace(videoElement, employees) {
  if (!modelsLoaded) return null;

  const detection = await faceapi
    .detectSingleFace(videoElement)
    .withFaceLandmarks()
    .withFaceDescriptor();

  if (!detection) return null;

  const labeledDescriptors = employees
    .filter(e => e.descriptors && e.descriptors.length > 0)
    .map(e => new faceapi.LabeledFaceDescriptors(
      e.id,
      e.descriptors.map(d => new Float32Array(d))
    ));

  if (labeledDescriptors.length === 0) {
    return {
      employeeId: null,
      distance: 1,
      box: detection.detection.box,
      unknown: true
    };
  }

  const matcher = new faceapi.FaceMatcher(labeledDescriptors, 0.6);
  const match = matcher.findBestMatch(detection.descriptor);

  return {
    employeeId: match.label === 'unknown' ? null : match.label,
    distance: match.distance,
    box: detection.detection.box,
    unknown: match.label === 'unknown'
  };
}

export async function detectAllFaces(videoElement, employees) {
  if (!modelsLoaded) return [];

  const detections = await faceapi
    .detectAllFaces(videoElement, new faceapi.SsdMobilenetv1Options({ minConfidence: 0.5 }))
    .withFaceLandmarks()
    .withFaceDescriptors();

  if (!detections || detections.length === 0) return [];

  const labeledDescriptors = employees
    .filter(e => e.descriptors && e.descriptors.length > 0)
    .map(e => new faceapi.LabeledFaceDescriptors(
      e.id,
      e.descriptors.map(d => new Float32Array(d))
    ));

  if (labeledDescriptors.length === 0) {
    return detections.map(d => ({
      employeeId: null,
      box: d.detection.box,
      unknown: true,
      distance: 1
    }));
  }

  const matcher = new faceapi.FaceMatcher(labeledDescriptors, 0.6);

  return detections.map(detection => {
    const match = matcher.findBestMatch(detection.descriptor);
    return {
      employeeId: match.label === 'unknown' ? null : match.label,
      distance: match.distance,
      box: detection.detection.box,
      unknown: match.label === 'unknown'
    };
  });
}
