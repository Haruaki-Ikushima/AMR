import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface TabConfig {
  value: string;
  label: string;
  content: React.ReactNode;
}

interface VerticalTabsTemplateProps {
  tabs: TabConfig[];
  tabsListOffsetA?: number; // 一次式の傾き (デフォルト: 0)
  tabsListOffsetB?: number; // 一次式の切片 (デフォルト: 0)
}

export const VerticalTabsTemplate = ({ tabs, tabsListOffsetA = 17, tabsListOffsetB = -23 }: VerticalTabsTemplateProps) => {
  const offsetTop = tabsListOffsetA * tabs.length + tabsListOffsetB;

  console.log('offsetTop:', offsetTop);

  return (
    <div className="space-y-6">
      <Tabs defaultValue={tabs[0]?.value} className="w-full">
        <div className="flex gap-6">
          <TabsList className="flex flex-col h-fit self-start bg-transparent border-0 space-y-1" style={{ marginTop: `${offsetTop}px` }}>
            {tabs.map((tab) => (
              <TabsTrigger key={tab.value} value={tab.value} className="w-full justify-start">
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>

          <div className="flex-1">
            {tabs.map((tab) => (
              <TabsContent key={tab.value} value={tab.value} className="mt-0">
                {tab.content}
              </TabsContent>
            ))}
          </div>
        </div>
      </Tabs>
    </div>
  );
};
