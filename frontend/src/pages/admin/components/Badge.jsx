import React from 'react';

export default function Badge({ tone = 'gray', children }) {
  return <span className={`admin-badge ${tone}`}>{children}</span>;
}
