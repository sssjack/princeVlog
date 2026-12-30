import React, { useRef, useState } from 'react';
import { Check, Send } from 'lucide-react';
import { request } from '../site.js';

export function VisitorNotes({ type, endpoint, initialItems = [] }) {
  const comment = type === 'comment';
  const noun = comment ? '评论' : '留言';
  const [items, setItems] = useState(initialItems);
  const [author, setAuthor] = useState('');
  const [content, setContent] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const textRef = useRef(null);

  async function submit(event) {
    event.preventDefault();
    if (pending) return;
    setSent(false);
    if (!content.trim()) {
      textRef.current?.focus();
      setError(`请写下${noun}内容。`);
      return;
    }
    setPending(true);
    setError('');
    try {
      const result = await request(endpoint, {
        method: 'POST', body: { author: author.trim(), content: content.trim() },
      });
      setItems(previous => [result[type], ...previous]);
      setContent('');
      setAuthor('');
      setSent(true);
    } catch (cause) {
      setError(cause.message);
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <form className={`visitor-note ${type}-form`} onSubmit={submit} aria-busy={pending}>
        <input aria-label="署名（选填）" autoComplete="nickname" value={author} readOnly={pending}
          maxLength={40} onChange={event => { setAuthor(event.target.value); setSent(false); }}
          placeholder="你的名字（选填，留空将匿名）" />
        <textarea ref={textRef} aria-label={`${noun}内容`} value={content} readOnly={pending}
          onChange={event => { setContent(event.target.value); setError(''); setSent(false); }}
          placeholder={comment ? '写下你的评论' : '写一条留言'} maxLength={1000} required />
        <div className="note-actions">
          <span className="note-feedback" role="status">
            {sent && <><Check size={16} />{noun}已发布</>}
            {content.length > 0 && !error && <span>{content.length} / 1000</span>}
          </span>
          {error && <span className="note-error" role="alert">{error}</span>}
          <button type="submit" className="icon-button" disabled={pending}>
            <Send size={16} />{pending ? '正在提交…' : (comment ? '发布评论' : '提交留言')}
          </button>
        </div>
      </form>
      <div className={`${type}-list`}>
        {items.map(item => (
          <div className={`${type}-item`} key={item.id}>
            <strong>{item.author}</strong>
            <p>{item.content}</p>
            {item.reply && <blockquote>{item.reply}</blockquote>}
          </div>
        ))}
      </div>
    </>
  );
}
