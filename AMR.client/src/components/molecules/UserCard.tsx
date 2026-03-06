import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { User as UserType } from '@/types/user';
import { Mail, User } from 'lucide-react';

interface UserCardProps {
  user: UserType;
}

export const UserCard = ({ user }: UserCardProps) => {
  return (
    <Card className="hover:shadow-lg transition-shadow duration-300">
      <CardHeader>
        <div className="flex items-center gap-2">
          <User className="h-5 w-5 text-primary" />
          <CardTitle className="text-lg">{user.name}</CardTitle>
        </div>
        <CardDescription>
          <Badge variant="outline">ID: {user.id}</Badge>
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Mail className="h-4 w-4" />
          <span>{user.email}</span>
        </div>
      </CardContent>
    </Card>
  );
};
