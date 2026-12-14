import React from 'react';
import { parseFormattedSegments } from '../utils/storyData';

interface FormattedTextProps {
  text: string;
  className?: string;
}

export const FormattedText: React.FC<FormattedTextProps> = ({ text, className = '' }) => {
  const lines = text.split('\n');
  return (
    <span className={className}>
      {lines.map((line, lineIdx) => {
        const segments = parseFormattedSegments(line);
        return (
          <React.Fragment key={lineIdx}>
            {lineIdx > 0 && <br />}
            {segments.map((seg, idx) =>
              seg.isRed ? (
                <span key={idx} className="text-[#dc2626] font-bold">
                  {seg.text}
                </span>
              ) : (
                <React.Fragment key={idx}>{seg.text}</React.Fragment>
              )
            )}
          </React.Fragment>
        );
      })}
    </span>
  );
};
