import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export const UserSettings = () => {
  return (
    <Card>
      <CardHeader>
        <CardTitle>検索設定</CardTitle>
        <CardDescription>検索機能の設定を変更します</CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">設定項目はここに表示されます</p>
      </CardContent>
    </Card>
  );
};
