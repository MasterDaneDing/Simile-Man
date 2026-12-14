import React, { useState } from 'react';
import { BookOpen, Sparkles } from 'lucide-react';
import { SIMILE_MAN_SRC } from '../utils/storyData';

interface CoverPageProps {
  studentName: string;
  studentClass: string;
  onChangeName: (name: string) => void;
  onChangeClass: (cls: string) => void;
  onStart: () => void;
}

const ENGLISH_NAME_REGEX = /^[A-Za-z\s'-]*$/;

export const CoverPage: React.FC<CoverPageProps> = ({
  studentName,
  studentClass,
  onChangeName,
  onChangeClass,
  onStart,
}) => {
  const [nameWarning, setNameWarning] = useState('');

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    if (!ENGLISH_NAME_REGEX.test(raw)) {
      setNameWarning('English letters only, please!');
      const cleaned = raw.replace(/[^A-Za-z\s'-]/g, '');
      onChangeName(cleaned);
    } else {
      setNameWarning('');
      onChangeName(raw);
    }
  };

  const canStart =
    studentName.trim().length > 0 &&
    ENGLISH_NAME_REGEX.test(studentName.trim()) &&
    studentClass.trim().length > 0;

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center p-4 sm:p-6 bg-gradient-to-b from-[#fff5e1] via-[#fef0c7] to-[#fde68a]">
      <div className="w-full max-w-4xl rounded-[32px] storybook-border storybook-shadow bg-[#fffaf0] p-6 sm:p-8 flex flex-col items-center gap-6 relative overflow-hidden">
        {/* Decorative top badge */}
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#ffd93d] storybook-border text-sm sm:text-base font-bold text-[#3a2e28]">
          <Sparkles className="w-4 h-4 text-[#dc2626]" />
          <span>Interactive Storybook</span>
        </div>

        {/* Title */}
        <div className="text-center">
          <h1 className="text-5xl sm:text-7xl font-bold tracking-tight text-[#7c3aed] drop-shadow-[0_3px_0_#3a2e28]">
            Simile Man!
          </h1>
          <p className="mt-2 text-lg sm:text-xl text-[#3a2e28]/85">
            Write your name and class to begin your adventure!
          </p>
        </div>

        {/* Hero illustration */}
        <div className="w-48 h-48 sm:w-60 sm:h-60 flex items-center justify-center">
          <img
            src={SIMILE_MAN_SRC}
            alt="Simile Man"
            className="w-full h-full object-contain animate-alive drop-shadow-[0_10px_14px_rgba(58,46,40,0.28)]"
            draggable={false}
          />
        </div>

        {/* Student Info Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (canStart) onStart();
          }}
          className="w-full max-w-md flex flex-col gap-4"
        >
          <div>
            <label className="block text-lg font-bold mb-1.5 text-[#3a2e28]">
              My Name <span className="text-sm font-normal text-[#dc2626]">(English only)</span>
            </label>
            <input
              type="text"
              value={studentName}
              onChange={handleNameChange}
              placeholder="e.g. Amy Chan"
              maxLength={40}
              autoComplete="off"
              className="w-full px-4 py-3 rounded-2xl storybook-border bg-white text-xl font-bold text-[#3a2e28] focus:outline-none focus:ring-4 focus:ring-[#ffd93d]"
            />
            {nameWarning && (
              <p className="mt-1 text-sm font-bold text-[#dc2626]">{nameWarning}</p>
            )}
          </div>

          <div>
            <label className="block text-lg font-bold mb-1.5 text-[#3a2e28]">
              Class
            </label>
            <input
              type="text"
              value={studentClass}
              onChange={(e) => onChangeClass(e.target.value)}
              placeholder="e.g. 6A"
              maxLength={12}
              autoComplete="off"
              className="w-full px-4 py-3 rounded-2xl storybook-border bg-white text-xl font-bold text-[#3a2e28] focus:outline-none focus:ring-4 focus:ring-[#ffd93d]"
            />
          </div>

          <button
            type="submit"
            disabled={!canStart}
            className="mt-2 w-full py-3.5 px-6 rounded-2xl storybook-btn bg-[#4ade80] hover:bg-[#3fd072] text-2xl font-bold text-[#3a2e28] flex items-center justify-center gap-3"
          >
            <BookOpen className="w-7 h-7" />
            <span>Start Story!</span>
          </button>
        </form>
      </div>
    </div>
  );
};
