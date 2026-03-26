import { Card } from '@/components/ui/card';
import { ArrowUp, ArrowDown, Minus } from 'lucide-react';
import { cn } from '@/lib/utils';

interface KPICardProps {
    title: string;
    value: string | number;
    icon?: React.ReactNode;
    subtitle?: string;
    trend?: {
        value: number;
        direction?: 'up' | 'down' | 'neutral';
        label?: string;
    };
    className?: string;
}

export const KPICard = ({ title, value, icon, subtitle, trend, className }: KPICardProps) => {
    const getTrendIcon = () => {
        if (!trend) return null;

        switch (trend.direction) {
            case 'up':
                return <ArrowUp className="h-4 w-4 text-green-600" />;
            case 'down':
                return <ArrowDown className="h-4 w-4 text-red-600" />;
            default:
                return <Minus className="h-4 w-4 text-gray-600" />;
        }
    };

    const getTrendColor = () => {
        if (!trend) return '';

        switch (trend.direction) {
            case 'up':
                return 'text-green-600';
            case 'down':
                return 'text-red-600';
            default:
                return 'text-gray-600';
        }
    };

    return (
        //
        <Card className={cn('p-6', className)}>
            <div className="flex items-start justify-between">
                <div className="flex-1">
                    <p className="text-sm font-medium text-gray-600">{title}</p>
                    <p className="text-2xl font-bold text-gray-900 mt-2">{value}</p>

                    {subtitle && (
                        <p className="text-xs text-gray-500 mt-1">{subtitle}</p>
                    )}

                    {trend && (
                        <div className="flex items-center gap-1 mt-2">
                            {getTrendIcon()}
                            <span className={cn('text-sm font-medium', getTrendColor())}>
                                {trend.value > 0 ? '+' : ''}{trend.value}%
                            </span>
                            {trend.label && (
                                <span className="text-xs text-gray-500 ml-1">{trend.label}</span>
                            )}
                        </div>
                    )}
                </div>

                {icon && (
                    <div className="ml-1 p-1 bg-primary/10 rounded-lg">
                        {icon}
                    </div>
                )}
            </div>
        </Card>
    );
};
