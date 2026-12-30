import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { request } from '../site.js';

// Work on a copy only. Serialize writes by key, including close/reopen and
// explicit saves, so a delayed autosave cannot resurrect a discarded copy.
const writes = new Map();
const sessions = new Map();

function writeCopy(key, form) {
  const previous = writes.get(key) || Promise.resolve();
  const result = previous.catch(() => {}).then(() =>
    request(`/admin/drafts/${key}`, { method: 'PUT', body: { form } })
  );
  writes.set(key, result);
  function finish() {
    if (writes.get(key) === result) writes.delete(key);
  }
  result.then(finish, finish);
  return result;
}

export function discardWorkingCopy(key) {
  const session = sessions.get(key);
  if (session) session.completed = true;
  return writeCopy(key, null);
}

function flush(session) {
  if (session.completed) return Promise.resolve();
  const { form, initial, key } = session;
  const serialized = JSON.stringify(form);
  if (session.queued === serialized) return session.pending;
  if (session.queued == null && serialized === initial) return Promise.resolve();
  session.queued = serialized;
  const pending = writeCopy(key, serialized === initial ? null : form);
  session.pending = pending;
  pending.catch(() => {
    if (session.pending === pending) session.queued = undefined;
  });
  return pending;
}

const waiting = '正在保存工作副本…';
const failed = '自动保存失败，请检查网络后重试。';

export const DraftKeeper = forwardRef(function DraftKeeper({ draftKey, form, onRestore }, ref) {
  const [recovery, setRecovery] = useState(null);
  const [message, setMessage] = useState('');
  const current = useRef(null);
  if (!current.current || current.current.key !== draftKey) {
    current.current = { key: draftKey, initial: JSON.stringify(form) };
  }
  const session = current.current;
  session.form = form;
  useImperativeHandle(ref, () => ({ flush: () => flush(session) }), [session]);

  useEffect(() => {
    let alive = true;
    sessions.set(draftKey, session);
    const load = async () => {
      await writes.get(draftKey)?.catch(() => {});
      if (!alive) return;
      try {
        const { draft } = await request(`/admin/drafts/${draftKey}`);
        if (alive && draft?.form && JSON.stringify(draft.form) !== session.initial) setRecovery(draft);
      } catch {
        if (alive) setMessage('未能读取上次的工作副本。');
      }
    };
    load();
    return () => {
      alive = false;
      if (sessions.get(draftKey) === session) sessions.delete(draftKey);
      flush(session).catch(() => {});
    };
  }, [draftKey, session]);

  useEffect(() => {
    const unchanged = JSON.stringify(form) === session.initial;
    if (unchanged && !session.queued) {
      setMessage('');
      return;
    }
    setMessage(waiting);
    let alive = true;
    const timer = window.setTimeout(() => {
      flush(session).then(
        () => {
          if (alive) setMessage(unchanged ? '' : '工作副本已保存，未同步至前台');
        },
        () => { if (alive) setMessage(failed); },
      );
    }, 900);
    return () => { alive = false; window.clearTimeout(timer); };
  }, [form, session]);

  return (
    <div className="draft-notice">
      <span role={message === failed ? 'alert' : 'status'}>{message || '编辑时自动保存工作副本'}</span>
      {recovery && (
        <div>
          发现 {new Date(recovery.updatedAt).toLocaleString('zh-CN')} 的工作副本。
          <button type="button" onClick={() => {
            onRestore(recovery.form);
            setRecovery(null);
          }}>恢复到编辑器</button>
          <button type="button" onClick={() => setRecovery(null)}>暂不恢复</button>
        </div>
      )}
    </div>
  );
});
