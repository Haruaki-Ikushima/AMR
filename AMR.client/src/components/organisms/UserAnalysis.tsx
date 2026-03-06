import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useUsers } from '@/hooks/use-users';
import { Loader2 } from 'lucide-react';

export const UserAnalysis = () => {
  const { users, loading } = useUsers();

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <Card>
        <CardHeader>
          <CardTitle>総ユーザー数</CardTitle>
          <CardDescription>登録されているユーザー</CardDescription>
        </CardHeader>
        <CardContent>{loading ? <Loader2 className="h-8 w-8 animate-spin text-primary" /> : <p className="text-4xl font-bold">{users.length.toLocaleString()}</p>}</CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>アクティブユーザー</CardTitle>
          <CardDescription>過去30日間</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-4xl font-bold">856</p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>新規登録</CardTitle>
          <CardDescription>今月</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-4xl font-bold">42</p>
        </CardContent>
      </Card>
    </div>
  );
};
