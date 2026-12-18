import Resolver from '@forge/resolver';

const resolver = new Resolver();

// Returns the public base URL of the Smart Scrum Poker frontend.
// Configurable per Forge environment without a redeploy:
//   forge variables set -e production  POKER_FRONTEND_BASE_URL https://smartscrumpoker.com
//   forge variables set -e development POKER_FRONTEND_BASE_URL https://smartscrumpoker.balazskrizsan.com
// Falls back to the prod URL when the variable is not set.
resolver.define('getPokerConfig', () => {
    return {
        pokerBaseUrl: process.env.POKER_FRONTEND_BASE_URL || 'https://smartscrumpoker.com',
    };
});

export const handler = resolver.getDefinitions();
