import React from 'react';
import { CustomCharacterData } from '../types';

interface ComposedCharacterProps {
  character: CustomCharacterData;
  alt?: string;
  className?: string;
  animateClass?: string;
}

export const ComposedCharacter: React.FC<ComposedCharacterProps> = ({
  character,
  alt = 'My character',
  className = 'w-44 h-44 sm:w-56 sm:h-56',
  animateClass = 'animate-alive',
}) => {
  if (!character.bodyDataUrl && !character.headDataUrl) {
    return null;
  }

  return (
    <div className={`relative select-none pointer-events-none ${className} ${animateClass}`}>
      {character.bodyDataUrl && (
        <img
          src={character.bodyDataUrl}
          alt={alt}
          className="w-full h-full object-contain drop-shadow-[0_6px_8px_rgba(58,46,40,0.28)]"
          draggable={false}
        />
      )}
      {character.headDataUrl && (
        <img
          src={character.headDataUrl}
          alt={`${alt} head`}
          className="absolute object-contain drop-shadow-[0_3px_5px_rgba(58,46,40,0.3)]"
          style={{
            left: `${character.headX * 100}%`,
            top: `${character.headY * 100}%`,
            width: `${38 * character.headScale}%`,
            height: 'auto',
            transform: `translate(-50%, -50%) rotate(${character.headTilt}deg)`,
          }}
          draggable={false}
        />
      )}
    </div>
  );
};
