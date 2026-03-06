import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { ArrowRight, LogOut, ShieldCheck, User } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export const Top = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="container mx-auto py-12 px-4">
      {/* ヘッダー：右上にユーザー情報 */}
      <div className="flex justify-end mb-8">
        <div className="flex items-center gap-3">
          {user?.role === 'admin' ? (
            <Badge variant="default" className="px-3 py-1 text-sm">
              <ShieldCheck className="h-4 w-4 mr-1" />
              管理者
            </Badge>
          ) : (
            <Badge variant="secondary" className="px-3 py-1 text-sm">
              <User className="h-4 w-4 mr-1" />
              ユーザー
            </Badge>
          )}
          <span className="text-sm text-muted-foreground">{user?.username}</span>
          <Button variant="outline" size="sm" onClick={handleLogout}>
            <LogOut className="h-4 w-4 mr-1" />
            ログアウト
          </Button>
        </div>
      </div>

      <div className="max-w-2xl mx-auto space-y-8">
        <div className="text-center space-y-2">
          <h1 className="text-4xl font-bold">トップページ</h1>
          <p className="text-muted-foreground">マイクロサービステンプレート</p>
        </div>

        <div className="space-y-3">
          <Button onClick={() => navigate('/example1')} className="w-full h-16 text-lg hover:scale-105 transition-all duration-300 group">
            <span>Example 1 - 横に並ぶタブ</span>
            <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
          </Button>
        </div>
        <div className="space-y-3">
          <Button onClick={() => navigate('/example2')} className="w-full h-16 text-lg hover:scale-105 transition-all duration-300 group">
            <span>Example 2 - 縦に並ぶタブ</span>
            <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
          </Button>
        </div>
        <div className="space-y-3">
          <Button onClick={() => navigate('/example3')} className="w-full h-16 text-lg hover:scale-105 transition-all duration-300 group">
            <span>Example 3 - AMRシミュレータ</span>
            <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
          </Button>
        </div>
      </div>
    </div>
  );
};
