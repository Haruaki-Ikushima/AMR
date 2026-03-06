import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';

export const NotificationSettings = () => {
  return (
    <Card>
      <CardHeader>
        <CardTitle>通知設定</CardTitle>
        <CardDescription>通知の受信設定を管理</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-sm">メール通知</span>
          <Switch />
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm">プッシュ通知</span>
          <Switch />
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm">SMS通知</span>
          <Switch />
        </div>
      </CardContent>
    </Card>
  );
};
