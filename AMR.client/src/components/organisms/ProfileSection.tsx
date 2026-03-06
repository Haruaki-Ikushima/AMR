import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export const ProfileSection = () => {
  return (
    <Card>
      <CardHeader>
        <CardTitle>プロフィール</CardTitle>
        <CardDescription>ユーザープロフィール情報</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          <p className="text-sm">
            <span className="font-semibold">名前:</span> 山田太郎
          </p>
          <p className="text-sm">
            <span className="font-semibold">メール:</span> yamada@example.com
          </p>
          <p className="text-sm">
            <span className="font-semibold">役職:</span> エンジニア
          </p>
        </div>
      </CardContent>
    </Card>
  );
};
