'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { STUDENT_LEVELS, STUDENT_LEVEL_LABELS } from '@/lib/student-levels';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { MapPin, DollarSign, TrendingUp, Filter, X, ChevronDown } from 'lucide-react';
import { useLanguage } from '@/components/providers/LanguageProvider';

interface SearchFiltersProps {
    locations: { id: string; name: string }[];
}

export function SearchFilters({ locations }: SearchFiltersProps) {
    const router = useRouter();
    const searchParams = useSearchParams();
    const { t } = useLanguage();

    const [location, setLocation] = useState(searchParams.get('locationId') || 'all');
    const [priceRange, setPriceRange] = useState([
        Number(searchParams.get('minPrice')) || 0,
        Number(searchParams.get('maxPrice')) || 100,
    ]);
    const [level, setLevel] = useState(searchParams.get('level') || 'all');
    const [isOpen, setIsOpen] = useState(false);
    // Filters applied in the URL, shown as a count on the collapsed header.
    const activeCount = ['locationId', 'minPrice', 'maxPrice', 'level'].filter((key) => searchParams.get(key)).length;

    // Reset draft filters before rendering children when the URL changes.
    const query = searchParams.toString();
    const [previousQuery, setPreviousQuery] = useState(query);
    if (query !== previousQuery) {
        setPreviousQuery(query);
        setLocation(searchParams.get('locationId') || 'all');
        setPriceRange([
            Number(searchParams.get('minPrice')) || 0,
            Number(searchParams.get('maxPrice')) || 100,
        ]);
        setLevel(searchParams.get('level') || 'all');
    }

    const applyFilters = () => {
        const params = new URLSearchParams();

        if (location && location !== 'all') params.set('locationId', location);
        if (priceRange[0] > 0) params.set('minPrice', priceRange[0].toString());
        if (priceRange[1] < 100) params.set('maxPrice', priceRange[1].toString());
        if (level && level !== 'all') params.set('level', level);

        router.push(`/search?${params.toString()}`);
    };

    const clearFilters = () => {
        setLocation('all');
        setPriceRange([0, 100]);
        setLevel('all');
        router.push('/search');
    };

    return (
        <div className="overflow-hidden rounded-lg border border-border bg-card text-card-foreground shadow-sm lg:sticky lg:top-24">
            {/* On mobile the panel starts collapsed so results are visible
                without scrolling past every filter; always open on desktop. */}
            <button
                type="button"
                onClick={() => setIsOpen((open) => !open)}
                aria-expanded={isOpen}
                aria-controls="search-filters-panel"
                className="flex w-full items-center justify-between gap-2 border-b border-border bg-muted/40 px-6 py-4 text-left lg:pointer-events-none"
            >
                <span className="flex items-center gap-2">
                    <Filter className="h-5 w-5" aria-hidden="true" />
                    <span className="font-heading text-lg font-semibold text-foreground">{t('filtersTitle')}</span>
                    {activeCount > 0 && (
                        <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-medium text-primary-foreground">
                            {activeCount}
                        </span>
                    )}
                </span>
                <ChevronDown
                    className={`h-5 w-5 text-muted-foreground transition-transform lg:hidden ${isOpen ? 'rotate-180' : ''}`}
                    aria-hidden="true"
                />
            </button>

            <div id="search-filters-panel" className={`space-y-6 p-6 ${isOpen ? 'block' : 'hidden'} lg:block`}>
                {/* Location Filter */}
                <div className="space-y-2">
                    <Label htmlFor="filter-beach" className="flex items-center gap-2 text-sm font-medium text-foreground">
                        <MapPin className="h-4 w-4 text-secondary" aria-hidden="true" />
                        {t('beachLabel')}
                    </Label>
                    <Select value={location} onValueChange={setLocation}>
                        <SelectTrigger id="filter-beach" className="w-full">
                            <SelectValue placeholder={t('allBeaches')} />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">{t('allBeaches')}</SelectItem>
                            {locations.map((loc) => (
                                <SelectItem key={loc.id} value={loc.id}>
                                    {loc.name}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                {/* Price Filter */}
                <div className="space-y-3">
                    <Label className="flex items-center gap-2 text-sm font-medium text-foreground">
                        <DollarSign className="h-4 w-4 text-secondary" aria-hidden="true" />
                        {t('pricePerHourLabel')}
                    </Label>
                    <div className="rounded-lg bg-muted/50 p-4">
                        <Slider
                            defaultValue={[0, 100]}
                            value={priceRange}
                            min={0}
                            max={100}
                            step={5}
                            onValueChange={setPriceRange}
                        />
                        <div className="mt-3 flex justify-between text-sm font-medium text-foreground">
                            <span className="rounded-md bg-card px-2 py-1 shadow-sm">${priceRange[0]}</span>
                            <span className="rounded-md bg-card px-2 py-1 shadow-sm">${priceRange[1]}</span>
                        </div>
                    </div>
                </div>

                {/* Level Filter: matches InstructorProfile.levels */}
                <div className="space-y-2">
                    <Label htmlFor="filter-level" className="flex items-center gap-2 text-sm font-medium text-foreground">
                        <TrendingUp className="h-4 w-4 text-secondary" aria-hidden="true" />
                        {t('levelLabel')}
                    </Label>
                    <Select value={level} onValueChange={setLevel}>
                        <SelectTrigger id="filter-level" className="w-full">
                            <SelectValue placeholder={t('allLevels')} />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">{t('allLevels')}</SelectItem>
                            {STUDENT_LEVELS.map((lvl) => (
                                <SelectItem key={lvl} value={lvl}>
                                    {STUDENT_LEVEL_LABELS[lvl]}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                <div className="flex flex-col gap-2 pt-2">
                    <Button onClick={applyFilters}>
                        <Filter className="mr-2 h-4 w-4" aria-hidden="true" />
                        {t('applyFilters')}
                    </Button>
                    <Button variant="outline" onClick={clearFilters}>
                        <X className="mr-2 h-4 w-4" aria-hidden="true" />
                        {t('clearFilters')}
                    </Button>
                </div>
            </div>
        </div>
    );
}
