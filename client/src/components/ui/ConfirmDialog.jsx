import { useState } from 'react';
import Modal from './Modal';

// Used before every destructive action (delete, deactivate, cancel).
export default function ConfirmDialog({ title, message, confirmLabel = 'Confirm', danger = true, onConfirm, onClose }) {
  const [busy, setBusy] = useState(false);
  const run = async () => { setBusy(true); try { await onConfirm(); } finally { setBusy(false); onClose(); } };
  return (
    <Modal title={title} onClose={onClose} size="sm" footer={<>
      <button className="btn btn-ghost" onClick={onClose} disabled={busy}>Cancel</button>
      <button className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`} onClick={run} disabled={busy}>{busy ? 'Please wait…' : confirmLabel}</button>
    </>}>
      <p className="muted">{message}</p>
    </Modal>
  );
}
