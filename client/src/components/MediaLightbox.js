'use client';
import { useEffect } from 'react';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';

export default function MediaLightbox({ media, index, onClose, onPrev, onNext }) {
  const item = media?.[index];

  useEffect(() => {
    const handler = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft' && index > 0) onPrev();
      if (e.key === 'ArrowRight' && index < media.length - 1) onNext();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [index, media, onClose, onPrev, onNext]);

  if (!item) return null;

  return (
    <div
      className="fixed inset-0 z-[500] flex items-center justify-center"
      style={{ backgroundColor: 'rgba(0,0,0,0.93)' }}
      onClick={onClose}
    >
      {/* Counter */}
      {media.length > 1 && (
        <div
          className="absolute top-4 left-1/2 -translate-x-1/2 text-white text-xs font-semibold px-3 py-1 rounded-full pointer-events-none"
          style={{ backgroundColor: 'rgba(0,0,0,0.5)', fontFamily: "'Space Grotesk', sans-serif" }}
        >
          {index + 1} / {media.length}
        </div>
      )}

      {/* Close */}
      <button
        className="absolute top-4 right-4 w-10 h-10 rounded-full flex items-center justify-center z-10 transition-all"
        style={{ backgroundColor: 'rgba(255,255,255,0.12)' }}
        onClick={onClose}
      >
        <X className="w-5 h-5 text-white" />
      </button>

      {/* Prev */}
      {index > 0 && (
        <button
          className="absolute left-3 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full flex items-center justify-center transition-all"
          style={{ backgroundColor: 'rgba(255,255,255,0.12)' }}
          onClick={(e) => { e.stopPropagation(); onPrev(); }}
        >
          <ChevronLeft className="w-6 h-6 text-white" />
        </button>
      )}

      {/* Media */}
      <div
        className="max-w-[90vw] max-h-[86vh] flex items-center justify-center"
        onClick={(e) => e.stopPropagation()}
      >
        {item.startsWith('data:video') || item.includes('video/')
          ? (
            <video
              src={item}
              controls
              autoPlay
              className="max-w-full max-h-[86vh] rounded-xl"
            />
          ) : (
            <img
              src={item}
              alt="media"
              className="max-w-full max-h-[86vh] object-contain rounded-xl"
            />
          )}
      </div>

      {/* Next */}
      {index < media.length - 1 && (
        <button
          className="absolute right-3 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full flex items-center justify-center transition-all"
          style={{ backgroundColor: 'rgba(255,255,255,0.12)' }}
          onClick={(e) => { e.stopPropagation(); onNext(); }}
        >
          <ChevronRight className="w-6 h-6 text-white" />
        </button>
      )}
    </div>
  );
}
