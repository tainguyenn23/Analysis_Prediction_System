interface ClusterBadgeProps {
    label: string;
    color: string;
    clusterNumber: number;
}

/**
 * ClusterBadge Component
 * 
 * Displays a colored badge with cluster number and intelligent label.
 * Colors map to cluster categories for visual distinction.
 */
export const ClusterBadge = ({ label, color, clusterNumber }: ClusterBadgeProps) => {
    // Map color names to Tailwind CSS classes
    const colorClasses: Record<string, string> = {
        yellow: 'bg-yellow-100 text-yellow-800 border-yellow-300',
        purple: 'bg-purple-100 text-purple-800 border-purple-300',
        blue: 'bg-blue-100 text-blue-800 border-blue-300',
        green: 'bg-green-100 text-green-800 border-green-300',
        orange: 'bg-orange-100 text-orange-800 border-orange-300',
    };

    const className = colorClasses[color] || 'bg-gray-100 text-gray-800 border-gray-300';

    return (
        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-xs font-medium ${className}`}>
            <span className="font-bold">Cụm {clusterNumber}</span>
            <span className="text-gray-500">•</span>
            <span>{label}</span>
        </span>
    );
};
