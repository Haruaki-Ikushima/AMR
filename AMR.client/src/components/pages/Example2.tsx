import { NotificationSettings } from '@/components/organisms/NotificationSettings';
import { ProfileSection } from '@/components/organisms/ProfileSection';
import { UserSettings } from '@/components/organisms/UserSettings';
import { VerticalTabsTemplate } from '@/components/AMRs/VerticalTabsTemplate';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';

export const Example2 = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const tabs = useMemo(
    () => [
      {
        value: 'profile',
        label: 'プロフィール',
        content: <ProfileSection />,
      },
      {
        value: 'notifications',
        label: '通知設定',
        content: <NotificationSettings />,
      },
      ...(user?.role === 'admin'
        ? [
            {
              value: 'settings',
              label: '一般設定',
              content: <UserSettings />,
            },
          ]
        : []),
    ],
    [user?.role],
  );

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="mb-6">
        <Button variant="outline" onClick={() => navigate('/')}>
          ← トップに戻る
        </Button>
      </div>

      <VerticalTabsTemplate tabs={tabs} tabsListOffsetA={17} tabsListOffsetB={-23} />
    </div>
  );
};
