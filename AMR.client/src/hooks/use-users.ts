import type { User } from '@/types/user';
import { useCallback, useEffect, useState } from 'react';

interface UseUsersOptions {
  autoFetch?: boolean;
}

export const useUsers = (options: UseUsersOptions = { autoFetch: true }) => {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(options.autoFetch);
  const [error, setError] = useState<string | null>(null);

  const fetchUsers = useCallback(async (searchQuery?: string) => {
    setLoading(true);
    setError(null);

    try {
      const url = searchQuery ? `/api/users?search=${encodeURIComponent(searchQuery)}` : '/api/users';

      const response = await fetch(url);

      if (!response.ok) {
        throw new Error('ユーザーの取得に失敗しました');
      }

      const data: User[] = await response.json();
      setUsers(data);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : '予期しないエラーが発生しました';
      setError(errorMessage);
      console.error('ユーザーデータの取得に失敗しました:', err);
      setUsers([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (options.autoFetch) {
      fetchUsers();
    }
  }, [options.autoFetch, fetchUsers]);

  return { users, loading, error, fetchUsers };
};
