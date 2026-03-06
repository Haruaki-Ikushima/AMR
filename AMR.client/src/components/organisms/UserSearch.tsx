import { SearchInput } from '@/components/molecules/SearchInput';
import { UserCard } from '@/components/molecules/UserCard';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useUsers } from '@/hooks/use-users';
import { Loader2 } from 'lucide-react';
import { useState } from 'react';

export const UserSearch = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const { users, loading, error, fetchUsers } = useUsers({ autoFetch: false });

  const handleSearch = () => {
    fetchUsers(searchQuery);
  };

  return (
    <div className="space-y-6">
      <div className="max-w-2xl">
        <SearchInput value={searchQuery} onChange={setSearchQuery} onSearch={handleSearch} placeholder="ユーザー名またはメールで検索..." />
      </div>

      {loading && (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <span className="ml-2 text-muted-foreground">検索中...</span>
        </div>
      )}

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {!loading && users.length > 0 && (
        <div>
          <p className="text-sm text-muted-foreground mb-4">{users.length} 件のユーザーが見つかりました</p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {users.map((user) => (
              <UserCard key={user.id} user={user} />
            ))}
          </div>
        </div>
      )}

      {!loading && !error && users.length === 0 && searchQuery && <div className="text-center py-8 text-muted-foreground">検索結果がありません</div>}
    </div>
  );
};
