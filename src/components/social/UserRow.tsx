import React from 'react';
import { Link } from 'react-router-dom';
import { Avatar } from '../discuss/shared';
import FollowButton from './FollowButton';

export interface PersonRow {
  username: string;
  avatar?: string;
  bio?: string;
  isFollowing?: boolean;
  problemsSolved?: number;
  rating?: number;
}

/** A person with avatar, name, optional blurb and a follow button. */
const UserRow: React.FC<{ person: PersonRow; onNavigate?: () => void; showStats?: boolean }> = ({ person, onNavigate, showStats }) => (
  <div className="flex items-center gap-3 py-2.5">
    <Avatar name={person.username} src={person.avatar} size="md" ring={false} />
    <div className="min-w-0 flex-1">
      <Link
        to={`/profile/${person.username}`}
        onClick={onNavigate}
        className="block truncate text-sm font-bold text-gray-900 hover:text-gold-700 focus:outline-none focus-visible:underline dark:text-white dark:hover:text-gold-300"
      >
        {person.username}
      </Link>
      <p className="truncate text-xs text-gray-500 dark:text-gray-400">
        {showStats && person.problemsSolved != null
          ? `${person.problemsSolved} solved${person.rating ? ` · ${person.rating} rating` : ''}`
          : person.bio || 'CodeThrone member'}
      </p>
    </div>
    <FollowButton username={person.username} initialFollowing={person.isFollowing ?? false} size="sm" className="!min-w-[6.25rem]" />
  </div>
);

export default UserRow;
