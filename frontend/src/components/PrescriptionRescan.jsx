import React, { useEffect, useRef, useState } from 'react';
import { Camera, ImageUp } from 'lucide-react';
import client from '../api/client';
import { useDisplayPreferences } from '../context/DisplayPreferences';

const fullImage = [0, 0, 0, 0];
const maxSize = 20 * 1024 * 1024;

async function toJpeg(canvas, name) {
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.95));
  if (!blob || blob.size > maxSize) throw new Error('Invalid image');
  return new File([blob], name, { type: 'image/jpeg' });
}

export default function PrescriptionRescan({ onScanned, onPhotoSelected, disabled = false }) {
  const { t } = useDisplayPreferences();
  const picker = useRef(null);
  const cameraPicker = useRef(null);
  const image = useRef(null);
  const video = useRef(null);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [edges, setEdges] = useState(fullImage);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);

  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    if (!cameraOpen) return;
    let active = true;
    let stream;
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false })
      .then((media) => {
        stream = media;
        if (active) video.current.srcObject = media;
        else media.getTracks().forEach((track) => track.stop());
      })
      .catch(() => {
        if (!active) return;
        setCameraOpen(false);
        setError(t('ক্যামেরা চালু করা যায়নি। ক্যামেরার অনুমতি দিন অথবা ছবি বাছুন।', 'Could not open the camera. Allow camera access or choose a photo.'));
      });
    return () => {
      active = false;
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, [cameraOpen, t]);

  const preparePhoto = (photo) => {
    setError('');
    setReady(false);
    setEdges(fullImage);
    setFile(photo);
  };

  const chooseImage = (event) => {
    const chosen = event.target.files?.[0];
    event.target.value = '';
    if (!chosen) return;
    if (!chosen.type.startsWith('image/') || chosen.size > maxSize) {
      setError(t('২০ এমবির মধ্যে একটি ছবি বাছুন।', 'Choose an image up to 20 MB.'));
      return;
    }
    preparePhoto(chosen);
  };

  const openCamera = () => {
    if (window.matchMedia('(pointer: coarse)').matches || !navigator.mediaDevices?.getUserMedia) {
      cameraPicker.current.click();
      return;
    }
    setError('');
    setCameraReady(false);
    setCameraOpen(true);
  };

  const takePhoto = async () => {
    const source = video.current;
    if (!source?.videoWidth) return;
    try {
      const canvas = document.createElement('canvas');
      canvas.width = source.videoWidth;
      canvas.height = source.videoHeight;
      canvas.getContext('2d').drawImage(source, 0, 0);
      preparePhoto(await toJpeg(canvas, 'prescription-camera.jpg'));
      setCameraOpen(false);
    } catch {
      setError(t('ছবি তোলা যায়নি। আবার চেষ্টা করুন।', 'Could not take the photo. Try again.'));
    }
  };

  const scan = async () => {
    if (!ready || busy) return;
    setBusy(true);
    setError('');
    try {
      let upload = file;
      if (edges.some(Boolean)) {
        const [left, top, right, bottom] = edges;
        const source = image.current;
        const x = Math.floor(source.naturalWidth * left / 100);
        const y = Math.floor(source.naturalHeight * top / 100);
        const width = Math.ceil(source.naturalWidth * (100 - right) / 100) - x;
        const height = Math.ceil(source.naturalHeight * (100 - bottom) / 100) - y;
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext('2d');
        context.fillStyle = '#fff';
        context.fillRect(0, 0, width, height);
        context.drawImage(source, x, y, width, height, 0, 0, width, height);
        upload = await toJpeg(canvas, 'prescription-crop.jpg');
      }
      if (onPhotoSelected) {
        onPhotoSelected(upload);
        setFile(null);
        setPreview('');
        return;
      }
      const payload = new FormData();
      payload.append('file', upload);
      const response = await client.post('/api/prescriptions/upload', payload, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (!response.success || !response.data?.id) throw new Error('Upload failed');
      onScanned(response.data.id);
    } catch {
      setError(t('ছবি স্ক্যান করা যায়নি। আবার চেষ্টা করুন।', 'Could not scan the image. Try again.'));
    } finally {
      setBusy(false);
    }
  };

  const edgeLabels = [t('বাঁ', 'Left'), t('ওপর', 'Top'), t('ডান', 'Right'), t('নিচ', 'Bottom')];
  const [left, top, right, bottom] = edges;

  return (
    <div className="space-y-3">
      <input ref={picker} type="file" accept="image/*" onChange={chooseImage} hidden />
      <input ref={cameraPicker} type="file" accept="image/*" capture="environment" onChange={chooseImage} hidden />
      <div className="flex flex-wrap gap-2">
        {!onPhotoSelected && <button type="button" className="care-toolbar-button" disabled={disabled || busy || cameraOpen} onClick={() => picker.current.click()}>
          <ImageUp size={17} aria-hidden="true" /> {t('নতুন ছবি বাছুন', 'Choose another photo')}
        </button>}
        <button type="button" className="care-toolbar-button" disabled={disabled || busy || cameraOpen} onClick={openCamera}>
          <Camera size={17} aria-hidden="true" /> {t('ক্যামেরায় ছবি তুলুন', 'Take a photo')}
        </button>
      </div>
      {cameraOpen && (
        <div className="space-y-2">
          <video ref={video} autoPlay muted playsInline onLoadedData={() => setCameraReady(true)}
            className="max-h-96 max-w-full rounded-xl" />
          <div className="flex flex-wrap gap-2">
            <button type="button" className="care-toolbar-button" disabled={!cameraReady} onClick={takePhoto}>
              {t('ছবি তুলুন', 'Capture')}
            </button>
            <button type="button" className="care-toolbar-button" onClick={() => setCameraOpen(false)}>
              {t('বাতিল', 'Cancel')}
            </button>
          </div>
        </div>
      )}
      {!cameraOpen && file && preview && (
        <div className="space-y-3">
          <div className="relative w-fit max-w-full overflow-hidden rounded-xl">
            <img key={preview} ref={image} src={preview} alt={t('প্রেসক্রিপশনের ছবি', 'Prescription preview')}
              className="block h-auto max-h-96 max-w-full"
              onLoad={() => setReady(true)}
              onError={() => setError(t('ছবিটি খোলা যায়নি। JPG বা PNG ছবি বাছুন।', 'Could not open the image. Choose a JPG or PNG.'))} />
            {ready && <div aria-hidden="true" className="pointer-events-none absolute border-2 border-white"
              style={{ top: `${top}%`, right: `${right}%`, bottom: `${bottom}%`, left: `${left}%`, boxShadow: '0 0 0 100vmax #0009' }} />}
          </div>
          {ready && (
            <fieldset disabled={disabled || busy}>
              <legend className="mb-2 text-sm font-semibold text-slate-900">{t('ক্রপ করতে ছবির কিনারা সরান', 'Move the edges to crop')}</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {edgeLabels.map((label, index) => (
                  <label key={index} className="flex items-center gap-2 text-sm text-slate-700">
                    <span className="min-w-10">{label}</span>
                    <input type="range" className="min-w-0 flex-1 accent-teal-600" min="0" max={95 - edges[(index + 2) % 4]}
                      value={edges[index]} onChange={(event) => {
                        const value = Number(event.target.value);
                        setEdges((previous) => previous.map((edge, position) => position === index ? value : edge));
                      }} />
                  </label>
                ))}
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" className="care-primary disabled:opacity-60" onClick={scan}>
                  {onPhotoSelected
                    ? t('এই ছবি ব্যবহার করুন', 'Use this photo')
                    : busy ? t('স্ক্যান চলছে…', 'Scanning…') : t('ছবি আবার স্ক্যান করুন', 'Scan photo again')}
                </button>
                <button type="button" className="care-toolbar-button" onClick={() => setEdges(fullImage)}>
                  {t('পুরো ছবি রাখুন', 'Keep full image')}
                </button>
              </div>
            </fieldset>
          )}
        </div>
      )}
      {error && <p role="alert" className="text-sm font-semibold text-red-700">{error}</p>}
    </div>
  );
}
