import React, { useEffect } from 'react';
import { AlertTriangle } from 'lucide-react';
import { ArcadeButton } from './ArcadeButton';
import { ArcadeCard } from './ArcadeCard';
import { playRetroSound } from '../lib/audio';

export interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  subtitle?: string;
  description: string | React.ReactNode;
  confirmText?: string;
  cancelText?: string;
  variant?: 'cyan' | 'magenta' | 'yellow' | 'green' | 'gold' | 'red';
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  isOpen,
  title,
  subtitle = 'SYSTEM CONFIRMATION REQUIRED',
  description,
  confirmText = 'CONFIRM / EXECUTE',
  cancelText = 'CANCEL / ABORT',
  variant = 'yellow',
  onConfirm,
  onCancel,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    playRetroSound('select');

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCancel();
      } else if (e.key === 'Enter') {
        onConfirm();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onCancel, onConfirm]);

  if (!isOpen) return null;

  return (
    <div
      id="confirm-modal-overlay"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-lg">
        <ArcadeCard
          accent={variant}
          title={
            <span className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-[#ffe600] animate-bounce" />
              {title}
            </span>
          }
          subtitle={subtitle}
        >
          <div className="space-y-6">
            <div className="font-sans text-sm sm:text-base text-slate-200 leading-relaxed bg-[#0b0717]/80 p-4 border border-slate-800">
              {description}
            </div>

            <div className="flex flex-col sm:flex-row gap-3 justify-end items-stretch sm:items-center pt-2">
              <ArcadeButton
                variant="dark"
                size="md"
                onClick={onCancel}
                type="button"
              >
                [ESC] {cancelText}
              </ArcadeButton>

              <ArcadeButton
                variant={variant}
                size="md"
                onClick={onConfirm}
                type="button"
                sound="lockin"
                autoFocus
              >
                [ENTER] {confirmText}
              </ArcadeButton>
            </div>
          </div>
        </ArcadeCard>
      </div>
    </div>
  );
};
