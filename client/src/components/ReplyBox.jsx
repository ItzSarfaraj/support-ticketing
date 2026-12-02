import { useState } from 'react';

const MODES = [
  { value: 'reply', label: 'Reply to customer', hint: 'The customer can see this.' },
  { value: 'internal', label: 'Internal note', hint: 'Only the team can see this.' },
  {
    value: 'customer',
    label: "Customer's reply",
    hint: 'Log what the customer wrote. A pending ticket goes back to open and its clock resumes.',
  },
];

// onSubmit(mode, text) must return a promise that gives true when it worked
export default function ReplyBox({ onSubmit, busy }) {
  const [mode, setMode] = useState('reply');
  const [text, setText] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    if (text.trim() === '') return;

    const worked = await onSubmit(mode, text.trim());
    if (worked) setText('');
  }

  let hint = '';
  for (const item of MODES) {
    if (item.value === mode) hint = item.hint;
  }

  return (
    <form className="panel" onSubmit={handleSubmit}>
      <h2>Add to this ticket</h2>

      <div className="mb-3 mt-2 flex flex-wrap gap-x-5 gap-y-2">
        {MODES.map((item) => (
          <label key={item.value} className="flex items-center gap-2">
            <input
              type="radio"
              name="reply-mode"
              value={item.value}
              checked={mode === item.value}
              onChange={() => setMode(item.value)}
            />
            {item.label}
          </label>
        ))}
      </div>

      <textarea
        className="input min-h-28"
        aria-label="Message"
        placeholder="Write your message"
        value={text}
        onChange={(e) => setText(e.target.value)}
      />

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <span className="text-sm text-muted">{hint}</span>
        <button className="btn btn-primary" type="submit" disabled={busy || text.trim() === ''}>
          {busy ? 'Saving…' : 'Add'}
        </button>
      </div>
    </form>
  );
}