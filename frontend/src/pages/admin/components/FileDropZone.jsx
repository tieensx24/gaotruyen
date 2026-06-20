import React from 'react';
import { Image as ImageIcon, Upload } from 'lucide-react';

export default function FileDropZone({ label, accept, multiple = false, file, files = [], inputKey, onFile, onFiles, hint }) {
  const selectedFiles = multiple ? files : file ? [file] : [];

  function handleFiles(fileList) {
    const nextFiles = Array.from(fileList || []);
    if (multiple) {
      const existingFiles = Array.isArray(files) ? files : [];
      const fileMap = new Map(
        existingFiles.map((item) => [`${item.name}-${item.size}-${item.lastModified}`, item])
      );
      nextFiles.forEach((item) => {
        fileMap.set(`${item.name}-${item.size}-${item.lastModified}`, item);
      });
      onFiles?.(Array.from(fileMap.values()));
      return;
    }
    onFile?.(nextFiles[0] || null);
  }

  function preventDropDefault(event) {
    event.preventDefault();
    event.stopPropagation();
  }

  return (
    <div className="admin-file-field wide">
      <span className="admin-label">{label}</span>
      <label
        className="admin-dropzone"
        onDragEnter={preventDropDefault}
        onDragOver={preventDropDefault}
        onDrop={(event) => {
          preventDropDefault(event);
          handleFiles(event.dataTransfer.files);
        }}
      >
        <Upload size={24} />
        <strong>Kéo file vào đây hoặc bấm để chọn</strong>
        <small>{hint || (multiple ? 'Có thể chọn nhiều file cùng lúc.' : 'Chọn một file để upload.')}</small>
        <input
          key={inputKey}
          accept={accept}
          multiple={multiple}
          type="file"
          onChange={(event) => handleFiles(event.target.files)}
        />
      </label>
      {selectedFiles.length > 0 && (
        <div className="admin-file-list">
          {selectedFiles.map((selectedFile, index) => (
            <span className="admin-file-chip" key={`${selectedFile.name}-${selectedFile.size}-${index}`}>
              <ImageIcon size={14} /> {selectedFile.name}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
