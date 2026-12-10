import React from 'react';

import * as NextRouter from 'next/router';
import * as OutlineIcons from '@heroicons/react/24/outline';
import * as Components from '@/components';
import * as Assets from '@/assets';
import * as Config from '@/config';
import * as Stores from '@/stores';

type Props = {
    fixed?: boolean;
    hasBorder?: boolean;
};

const Header: React.FC<Props> = (props): React.ReactElement => {
    const user = Stores.useAuthStore((state) => state.user);
    const isDarkMode = Stores.usePreferencesStore((state) => state.darkMode);
    const router = NextRouter.useRouter();

    const showConfirmEmailBanner = user && !user?.email && router.pathname !== Config.urls.verify.path;
    const showMissingNamesBanner =
        user && !user?.firstName && !user?.lastName && router.pathname !== Config.urls.verify.path;

    let missingInfoMessage =
        'Your name is not publicly visible on your ORCiD account. Please change this setting to "Everyone" to be able to publish content.';

    if (showConfirmEmailBanner && showMissingNamesBanner) {
        missingInfoMessage =
            'Please make your name publicly visible on your ORCiD profile, then return to Octopus to verify your email to be able to publish content.';
    } else if (showConfirmEmailBanner) {
        missingInfoMessage = 'Please confirm your email address to be able to publish content.';
    }

    return (
        <>
            <Components.Banner>
                <span className="font-montserrat">
                    Help us improve by providing{' '}
                    <Components.Link
                        href="https://forms.office.com/e/80g02emciH"
                        className="w-fit underline  underline-offset-4"
                        openNew
                    >
                        feedback
                    </Components.Link>{' '}
                    or contacting{' '}
                    <Components.Link
                        href="mailto:hello@octopus.ac"
                        openNew
                        className="w-fit underline  underline-offset-4"
                    >
                        hello@octopus.ac
                    </Components.Link>
                </span>
            </Components.Banner>
            {/* Missing info banner */}
            {(showConfirmEmailBanner || showMissingNamesBanner) && (
                <div className="bg-yellow-200 text-sm text-grey-800 dark:bg-yellow-500">
                    <div className="container mx-auto flex items-center gap-2 px-8 py-3">
                        <OutlineIcons.ExclamationCircleIcon className="h-5 w-5 text-grey-800" />
                        <Components.Link
                            href={showConfirmEmailBanner ? Config.urls.verify.path : Config.urls.orcidAccountPage.path}
                            className="w-fit underline underline-offset-4"
                            openNew={true}
                        >
                            {missingInfoMessage}
                        </Components.Link>
                    </div>
                </div>
            )}

            <Components.HelpdeskBanner />

            <header
                className={`text-grey-800 transition-colors duration-500  print:hidden  ${
                    props.fixed && 'lg:fixed lg:left-0 lg:top-0 lg:z-20 lg:w-full'
                }`}
            >
                <div className="container mx-auto px-8">
                    <div
                        className={`flex items-center justify-between py-6 transition-colors duration-500 ${
                            props.hasBorder ? 'border-b border-grey-200 dark:border-grey-400' : ''
                        }`}
                    >
                        <Components.Link
                            href={Config.urls.home.path}
                            className="flex max-h-[42px] items-center border-transparent xl:flex-1"
                        >
                            {isDarkMode ? (
                                <Assets.LogoDark height={150} width={150} />
                            ) : (
                                <Assets.LogoLight height={150} width={150} />
                            )}
                        </Components.Link>
                        <div className="flex items-center xl:flex-2 justify-center space-x-1 ml-auto mr-3 lg:mx-0">
                            <Components.SearchToggleMobile />
                            <Components.Nav />
                        </div>
                        <div className="flex items-center xl:flex-1 justify-end space-x-3 lg:space-x-4">
                            <Components.NavUserAside />
                            <Components.EnableDarkMode />
                        </div>
                    </div>
                </div>
            </header>
        </>
    );
};

export default React.memo(Header);
