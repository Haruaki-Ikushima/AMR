import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface TabConfig {
  value: string;
  label: string;
  content: React.ReactNode;
}

interface HorizontalTabsTemplateProps {
  tabs: TabConfig[];
}

export const HorizontalTabsTemplate = ({ tabs }: HorizontalTabsTemplateProps) => {
  return (
    <div className="space-y-6">
      <Tabs defaultValue={tabs[0]?.value} className="w-full">
        <TabsList className="grid w-full" style={{ gridTemplateColumns: `repeat(${tabs.length}, 1fr)` }}>
          {tabs.map((tab) => (
            <TabsTrigger key={tab.value} value={tab.value}>
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>

        {tabs.map((tab) => (
          <TabsContent key={tab.value} value={tab.value} className="space-y-4 mt-6">
            {tab.content}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
};
