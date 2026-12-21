import { redirect } from 'next/navigation';

/** The homepage lists every upcoming show, so the old events list now leads there. */
export default function EventsIndexPage(): never {
    redirect('/');
}
