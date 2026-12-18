import Resolver from '@forge/resolver';

const resolver = new Resolver();

// Returns the public base URL of the Smart Scrum Poker frontend.
// Configured per Forge environment (see package.json scripts):
//   development = local ssp (https://localhost.balazskrizsan.com:3010)
//   staging     = UAT       (https://smartscrumpoker.balazskrizsan.com)
//   production  = prod      (https://smartscrumpoker.com)
// Falls back to the prod URL when the variable is not set in the current
// Forge environment; the source flag lets the UI surface that misconfiguration.
resolver.define('getPokerConfig', () => {
    const envValue = process.env.POKER_FRONTEND_BASE_URL;

    return {
        pokerBaseUrl: envValue || 'https://smartscrumpoker.com',
        source: envValue ? 'env' : 'default',
    };
});

export const handler = resolver.getDefinitions();
