import { useSearchParams } from 'react-router-dom';
import { FilterBar, type FilterState } from './FilterBar';

/**
 * FilterParams Interface - Represents URL query parameters for filtering
 */
export interface FilterParams {
    category?: string;
    region?: string;
    start_date?: string;
    end_date?: string;
    search?: string;
}

interface DashboardFiltersProps {
    fileId: string;
}

/**
 * DashboardFilters Component
 * 
 * Wraps FilterBar component and synchronizes filter state with URL search params.
 * This enables shareable filtered views via URL.
 * 
 * Architecture:
 * - Reads filters from URL on mount (useSearchParams)
 * - Updates URL when filters change (triggers auto-refetch via queryKey)
 * - Clears URL params when filters are cleared
 */
export const DashboardFilters = ({ fileId }: DashboardFiltersProps) => {
    const [searchParams, setSearchParams] = useSearchParams();

    /**
     * Read current filter values from URL search params
     */
    const getFiltersFromURL = (): FilterState => {
        return {
            category: searchParams.get('category') || '',
            region: searchParams.get('region') || '',
            start_date: searchParams.get('start_date') || '',
            end_date: searchParams.get('end_date') || '',
            search: searchParams.get('search') || '',
        };
    };

    /**
     * Convert FilterState to URLSearchParams, omitting empty values
     */
    const buildSearchParams = (filters: FilterState): URLSearchParams => {
        const params = new URLSearchParams();

        // Only add non-empty filter values to URL
        if (filters.category && filters.category !== '__all_') {
            params.set('category', filters.category);
        }
        if (filters.region && filters.region !== '__all_') {
            params.set('region', filters.region);
        }
        if (filters.start_date) {
            params.set('start_date', filters.start_date);
        }
        if (filters.end_date) {
            params.set('end_date', filters.end_date);
        }
        if (filters.search) {
            params.set('search', filters.search);
        }

        return params;
    };

    /**
     * Handle filter application - update URL search params
     * This will trigger queryKey change in parent components, causing auto-refetch
     */
    const handleApply = (filters: FilterState) => {
        const params = buildSearchParams(filters);
        setSearchParams(params);
    };

    /**
     * Handle filter clearing - remove all filter params from URL
     */
    const handleClear = () => {
        setSearchParams(new URLSearchParams());
    };

    // Initialize FilterBar with current URL state
    const currentFilters = getFiltersFromURL();

    return (
        <FilterBar
            fileId={fileId}
            initialFilters={currentFilters}
            onApply={handleApply}
            onClear={handleClear}
        />
    );
};
