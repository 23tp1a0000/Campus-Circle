import { useRef, useState } from 'react';
import { CameraIcon, CheckCircleIcon, ImageIcon, LockIcon, UploadCloudIcon } from '../icons';
import { formatFileSize } from '../../utils/formatters';
import { isAcceptedIdCardFile } from '../../utils/validators';

export default function FileUpload({
  file,
  previewUrl,
  uploaded,
  uploading,
  uploadProgress,
  onSelect,
  onRemove,
  error,
}) {
  const inputRef = useRef(null);
  const cameraInputRef = useRef(null);
  const [dragOver, setDragOver] = useState(false);

  const pick = (fileList) => {
    const picked = fileList?.[0];
    if (!picked) return;
    onSelect(picked, isAcceptedIdCardFile(picked));
  };

  return (
    <div className="cc-field">
      <div
        className="cc-upload-zone"
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          pick(e.dataTransfer.files);
        }}
        style={dragOver ? { borderColor: 'var(--cc-input-border-focus)' } : undefined}
      >
        {previewUrl ? (
          <div className="cc-upload-preview">
            <img src={previewUrl} alt="Selected college ID preview" />
          </div>
        ) : (
          <div className="cc-upload-preview-empty">
            <ImageIcon />
            <span>No image selected yet</span>
          </div>
        )}

        {uploading && (
          <div className="cc-upload-progress">
            <div className="cc-upload-progress-fill" style={{ width: `${uploadProgress}%` }} />
          </div>
        )}

        {file && (
          <div className="cc-upload-filerow">
            <span className="cc-upload-filename">
              {uploaded ? <CheckCircleIcon width={16} height={16} /> : null}
              <span>{file.name}</span>
              <span style={{ color: 'var(--cc-text-faint)', flexShrink: 0 }}>
                {formatFileSize(file.size)}
              </span>
            </span>
            <button type="button" className="cc-upload-remove" onClick={onRemove} disabled={uploading}>
              Remove
            </button>
          </div>
        )}

        <div className="cc-upload-actions">
          <button
            type="button"
            className="cc-upload-btn"
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
          >
            <UploadCloudIcon /> Choose Image
          </button>
          <button
            type="button"
            className="cc-upload-btn"
            onClick={() => cameraInputRef.current?.click()}
            disabled={uploading}
          >
            <CameraIcon /> Take Photo
          </button>
        </div>

        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg"
          className="cc-visually-hidden"
          onChange={(e) => pick(e.target.files)}
        />
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="cc-visually-hidden"
          onChange={(e) => pick(e.target.files)}
        />
      </div>

      {error && <p className="cc-field-error" role="alert">{error}</p>}

      <p className="cc-upload-note">
        <LockIcon /> Your college ID is stored privately and used strictly for student verification.
      </p>
    </div>
  );
}
