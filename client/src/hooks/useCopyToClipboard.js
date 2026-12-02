import { useEffect, useRef, useState } from 'react';
import { toast } from '../store/toastStore.js';

export const useCopyToClipboard = (resetMs = 1800) => {
  const [copied, setCopied] = useState(false);
  const timer = useRef();
  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), resetMs);
    } catch {
      toast.error('Could not copy. Select the link and copy it by hand');
    }
  };
  return { copied, copy };
};
