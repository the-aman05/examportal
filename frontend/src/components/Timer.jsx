import { useEffect, useRef, useState } from 'react';

// Counts down to `expiresAt`, corrected by the server/client clock offset.
export default function Timer({ expiresAt, offset = 0, onExpire }) {
  const calc = () => Math.max(0, new Date(expiresAt).getTime() - (Date.now() + offset));
  const [left, setLeft] = useState(calc);
  const fired = useRef(false);

  useEffect(() => {
    const id = setInterval(() => {
      const ms = calc();
      setLeft(ms);
      if (ms <= 0 && !fired.current) {
        fired.current = true;
        onExpire?.();
      }
    }, 500);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expiresAt, offset]);

  const s = Math.ceil(left / 1000);
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  const tone = s <= 60 ? 'danger' : s <= 300 ? 'warn' : '';
  return <div className={`timer ${tone}`}>⏱ {mm}:{ss}</div>;
}
