import { render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';

import Header from '../../components/Header';
import * as Config from '@/config';
import * as Stores from '@/stores';
import * as Types from '@/types';

jest.mock('next/router', () => ({
    useRouter: () => ({ pathname: '/' })
}));

jest.mock('@/components', () => {
    const React = jest.requireActual('react');

    const Container = ({ children }: { children?: ReactNode }) => React.createElement('div', null, children);
    const Link = ({ children, href }: { children?: ReactNode; href: string }) =>
        React.createElement('a', { href }, children);

    return {
        Banner: Container,
        EnableDarkMode: () => null,
        HelpdeskBanner: () => null,
        Link,
        Nav: () => null,
        NavUserAside: () => null,
        SearchToggleMobile: () => null
    };
});

jest.mock('@/assets', () => ({
    LogoDark: () => null,
    LogoLight: () => null
}));

const createUser = (overrides: Partial<Types.UserType> = {}): Types.UserType => ({
    createdAt: '2026-01-01T00:00:00.000Z',
    email: 'user@example.com',
    exp: 1,
    firstName: 'Ada',
    iat: 1,
    id: 'user-id',
    lastName: 'Lovelace',
    locked: false,
    orcid: '0000-0000-0000-0000',
    role: 'USER',
    token: 'token',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides
});

describe('Header missing-information banner', () => {
    beforeEach(() => {
        Stores.usePreferencesStore.setState({ darkMode: false });
    });

    afterEach(() => {
        Stores.useAuthStore.setState({ user: null });
    });

    it('asks users with a private name to make it public', () => {
        Stores.useAuthStore.setState({ user: createUser({ firstName: '', lastName: '' }) });

        render(<Header />);

        const bannerLink = screen.getByRole('link', { name: /Your name is not publicly visible/ });
        expect(bannerLink).toHaveAttribute('href', Config.urls.orcidAccountPage.path);
        expect(bannerLink).toHaveTextContent('Everyone');
    });

    it('combines name and email instructions when both are missing', () => {
        Stores.useAuthStore.setState({ user: createUser({ email: null, firstName: '', lastName: '' }) });

        render(<Header />);

        expect(
            screen.getByRole('link', { name: /make your name publicly visible.*verify your email/i })
        ).toHaveAttribute('href', Config.urls.verify.path);
    });

    it('asks users with a visible name to confirm their email', () => {
        Stores.useAuthStore.setState({ user: createUser({ email: null }) });

        render(<Header />);

        expect(screen.getByRole('link', { name: /Please confirm your email address/ })).toHaveAttribute(
            'href',
            Config.urls.verify.path
        );
    });
});
