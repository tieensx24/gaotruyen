import React from 'react';
import { X } from 'lucide-react';

export default function AdminAlert({ notice, error, onClose }) {
  if (!notice && !error) return null;

  return (
    <div className={`admin-alert ${error ? 'error' : 'success'}`}>
      <span>{error || notice}</span>
      <button onClick={onClose} aria-label="Đóng thông báo">
        <X size={16} />
      </button>
    </div>
  );
}
