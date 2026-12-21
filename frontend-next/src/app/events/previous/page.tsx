import { redirect } from 'next/navigation';

/** Past plays now live in the Tarallay history, where they can be browsed by year. */
export default function PreviousEventsPage(): never {
    redirect('/tarallay');
}
