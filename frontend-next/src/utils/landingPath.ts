/**
 * Where a person lands after signing in, or when they open a page their role cannot use.
 * Everyone goes to the homepage, except scanners and admins, who have their own start page.
 */
export function landingPathFor(role?: string | null): string {
    if (role === 'Scanner') return '/scanner';
    if (role === 'System Admin') return '/admin/events';
    return '/';
}
