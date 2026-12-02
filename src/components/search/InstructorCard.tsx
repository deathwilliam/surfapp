import Link from 'next/link';
import { Star, MapPin, CalendarCheck, CalendarX, ShieldCheck } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { T } from '@/components/ui/T';

export interface InstructorCardData {
    id: string;
    name: string;
    image: string | null;
    bio: string;
    hourlyRate: number;
    /** null when the instructor has no real (visible) reviews yet. */
    rating: number | null;
    reviewCount: number;
    specialties: string[];
    /** Beaches of the instructor's upcoming open slots. */
    locations: string[];
    openSlots: number;
}

function initials(name: string) {
    return name.split(' ').map((n) => n[0]).join('').substring(0, 2);
}

export function InstructorCard({ instructor }: { instructor: InstructorCardData }) {
    const bookable = instructor.openSlots > 0;

    return (
        <Card className="group flex h-full flex-col overflow-hidden transition-shadow hover:shadow-lg">
            <CardContent className="flex-1 p-6">
                <div className="flex items-start justify-between gap-4">
                    <div className="flex min-w-0 gap-4">
                        <Avatar className="h-14 w-14 shrink-0 ring-2 ring-secondary/20">
                            <AvatarImage src={instructor.image || ''} alt="" />
                            <AvatarFallback className="bg-primary text-lg text-primary-foreground">
                                {initials(instructor.name)}
                            </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                            <h3 className="font-heading text-lg font-semibold leading-tight text-foreground">
                                {instructor.name}
                                <ShieldCheck className="ml-1.5 inline h-4 w-4 align-[-2px] text-secondary" aria-label="Verificado" />
                            </h3>
                            {instructor.locations.length > 0 && (
                                <p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
                                    <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                    <span className="truncate">
                                        {instructor.locations.slice(0, 2).join(', ')}
                                        {instructor.locations.length > 2 && ` +${instructor.locations.length - 2}`}
                                    </span>
                                </p>
                            )}
                            <div className="mt-1 flex items-center gap-1 text-sm">
                                {instructor.rating !== null ? (
                                    <>
                                        <Star className="h-4 w-4 fill-secondary text-secondary" aria-hidden="true" />
                                        <span className="font-medium text-foreground">{instructor.rating.toFixed(1)}</span>
                                        <span className="text-muted-foreground">({instructor.reviewCount})</span>
                                    </>
                                ) : (
                                    <Badge variant="outline" className="font-normal">
                                        <T k="newInstructor" />
                                    </Badge>
                                )}
                            </div>
                        </div>
                    </div>
                    <div className="shrink-0 text-right">
                        <div className="text-2xl font-bold text-primary">${instructor.hourlyRate}</div>
                        <div className="text-xs text-muted-foreground"><T k="perHourShort" /></div>
                    </div>
                </div>

                {instructor.bio && (
                    <p className="mt-4 line-clamp-2 text-sm text-muted-foreground">{instructor.bio}</p>
                )}

                {instructor.specialties.length > 0 && (
                    <div className="mt-4 flex flex-wrap gap-2">
                        {instructor.specialties.slice(0, 3).map((specialty) => (
                            <Badge key={specialty} variant="secondary" className="bg-muted font-normal text-foreground">
                                {specialty}
                            </Badge>
                        ))}
                        {instructor.specialties.length > 3 && (
                            <Badge variant="secondary" className="bg-muted font-normal text-foreground">
                                +{instructor.specialties.length - 3}
                            </Badge>
                        )}
                    </div>
                )}

                <p className={`mt-4 flex items-center gap-1.5 text-sm ${bookable ? 'text-secondary' : 'text-muted-foreground'}`}>
                    {bookable ? (
                        <>
                            <CalendarCheck className="h-4 w-4" aria-hidden="true" />
                            {instructor.openSlots} <T k="upcomingSlotsLabel" />
                        </>
                    ) : (
                        <>
                            <CalendarX className="h-4 w-4" aria-hidden="true" />
                            <T k="noUpcomingSlots" />
                        </>
                    )}
                </p>
            </CardContent>
            <CardFooter className="border-t border-border p-4">
                <Button asChild className="w-full" variant={bookable ? 'default' : 'outline'}>
                    <Link href={`/instructor/${instructor.id}`}>
                        <T k="viewProfile" />
                    </Link>
                </Button>
            </CardFooter>
        </Card>
    );
}
