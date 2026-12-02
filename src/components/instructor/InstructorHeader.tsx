import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { MapPin, Star, ShieldCheck, Award } from 'lucide-react';
import { T } from '@/components/ui/T';

interface InstructorHeaderProps {
    instructor: {
        name: string;
        image: string | null;
        locations: string[];
        /** null when there are no real (visible) reviews yet. */
        rating: number | null;
        reviewCount: number;
        specialties: string[];
        isVerified: boolean;
    };
}

export function InstructorHeader({ instructor }: InstructorHeaderProps) {
    return (
        <div className="relative overflow-hidden rounded-lg border border-border bg-card p-8">
            <div className="relative flex flex-col gap-6 md:flex-row md:items-start md:gap-8">
                <div className="relative">
                    <Avatar className="h-32 w-32 border-4 border-card shadow-xl ring-4 ring-secondary/20 md:h-40 md:w-40">
                        <AvatarImage src={instructor.image || ''} alt={instructor.name} />
                        <AvatarFallback className="bg-primary text-4xl text-primary-foreground">
                            {instructor.name
                                .split(' ')
                                .map((n) => n[0])
                                .join('')
                                .substring(0, 2)}
                        </AvatarFallback>
                    </Avatar>
                    {instructor.isVerified && (
                        <div className="absolute -bottom-2 -right-2 rounded-full bg-secondary p-2 shadow-lg ring-4 ring-card">
                            <Award className="h-5 w-5 text-secondary-foreground" />
                        </div>
                    )}
                </div>

                <div className="flex-1 space-y-4">
                    <div>
                        <div className="flex flex-wrap items-center gap-3">
                            <h1 className="font-heading text-3xl font-bold text-foreground md:text-4xl">{instructor.name}</h1>
                            {instructor.isVerified && (
                                <div className="flex items-center gap-1 rounded-full bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground">
                                    <ShieldCheck className="h-3.5 w-3.5" />
                                    <T k="verified" />
                                </div>
                            )}
                        </div>
                        <div className="mt-3 flex flex-wrap items-center gap-4 text-muted-foreground">
                            {instructor.locations.length > 0 && (
                                <div className="flex items-center gap-1.5">
                                    <MapPin className="h-4 w-4 text-secondary" aria-hidden="true" />
                                    <span className="font-medium">
                                        {instructor.locations.slice(0, 3).join(', ')}
                                        {instructor.locations.length > 3 && ` +${instructor.locations.length - 3}`}
                                    </span>
                                </div>
                            )}
                            {instructor.rating !== null ? (
                                <div className="flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 shadow-sm">
                                    <Star className="h-4 w-4 fill-secondary text-secondary" aria-hidden="true" />
                                    <span className="font-bold text-foreground">
                                        {instructor.rating.toFixed(1)}
                                    </span>
                                    <span className="text-sm">({instructor.reviewCount} <T k="reviewsCountLabel" />)</span>
                                </div>
                            ) : (
                                <Badge variant="outline" className="font-normal">
                                    <T k="newInstructor" />
                                </Badge>
                            )}
                        </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                        {instructor.specialties.map((specialty) => (
                            <Badge key={specialty} variant="outline" className="bg-muted text-foreground hover:bg-accent hover:text-accent-foreground">
                                {specialty}
                            </Badge>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
