import {useState} from 'react';
import {BookOpen, Clock, Feather, Flame} from 'lucide-react';
import type {Story} from '../types';

interface StoryCoverProps {
  story: Story;
  className?: string;
}

export function StoryCover({story, className = ''}: StoryCoverProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const showImage = Boolean(story.coverImage) && !imgFailed;

  const IconComponent =
    story.coverIcon === 'clock'
      ? Clock
      : story.coverIcon === 'lantern'
        ? Flame
        : story.coverIcon === 'book'
          ? BookOpen
          : Feather;

  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-br ${story.coverGradient} ${className}`}
    >
      {showImage ? (
        <img
          src={story.coverImage}
          alt={`Minh họa truyện ${story.title}`}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-3 p-6 text-center text-[#F5F3EE]">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/12">
            <IconComponent className="h-6 w-6 stroke-[1.6]" aria-hidden="true" />
          </div>
          <span className="font-reading text-lg font-medium leading-snug tracking-tight text-white/95 line-clamp-2">
            {story.title}
          </span>
        </div>
      )}
    </div>
  );
}
