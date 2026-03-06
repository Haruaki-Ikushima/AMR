import { UserAnalysis } from '@/components/organisms/UserAnalysis';
import { UserSearch } from '@/components/organisms/UserSearch';
import { UserSettings } from '@/components/organisms/UserSettings';
import { HorizontalTabsTemplate } from '@/components/AMRs/HorizontalTabsTemplate';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';

export const Example1 = () => {
  const navigate = useNavigate();

  const tabs = [
    {
      value: 'search',
      label: '検索',
      content: <UserSearch />,
    },
    {
      value: 'stats',
      label: '統計',
      content: <UserAnalysis />,
    },
    {
      value: 'settings',
      label: '設定',
      content: <UserSettings />,
    },
  ];

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="mb-6">
        <Button variant="outline" onClick={() => navigate('/')}>
          ← トップに戻る
        </Button>
      </div>

      <HorizontalTabsTemplate tabs={tabs} />
    </div>
  );
};
