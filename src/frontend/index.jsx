import React, { useEffect, useState } from 'react';
import ForgeReconciler, {
    Button,
    Heading,
    Link,
    SectionMessage,
    Spinner,
    Stack,
    Text,
    useProductContext,
} from '@forge/react';
import { invoke, router } from '@forge/bridge';

const DEFAULT_POKER_BASE_URL = 'https://smartscrumpoker.com';
const POKER_CREATE_PATH = '/poker/create';

const buildQueryString = (params) => {
    return Object.keys(params)
        .filter((key) => params[key] !== undefined && params[key] !== null && params[key] !== '')
        .map((key) => `${encodeURIComponent(key)}=${encodeURIComponent(String(params[key]))}`)
        .join('&');
};

const buildPokerCreateUrl = (baseUrl, params) => {
    const trimmedBaseUrl = baseUrl.replace(/\/+$/, '');
    const queryString = buildQueryString(params);

    return `${trimmedBaseUrl}${POKER_CREATE_PATH}${queryString ? `?${queryString}` : ''}`;
};

const App = () => {
    const context = useProductContext();
    const [baseUrl, setBaseUrl] = useState(null);
    const [configNotice, setConfigNotice] = useState(null);
    const [autoOpenAttempted, setAutoOpenAttempted] = useState(false);

    useEffect(() => {
        const loadConfig = async () => {
            try {
                const config = await invoke('getPokerConfig');
                if (config && config.pokerBaseUrl) {
                    setBaseUrl(config.pokerBaseUrl);
                    if (config.source === 'default') {
                        setConfigNotice(
                            'POKER_FRONTEND_BASE_URL is not set in this Forge environment, targeting the production URL. Run the matching npm run vars:* script before deploying.'
                        );
                    }
                } else {
                    setBaseUrl(DEFAULT_POKER_BASE_URL);
                    setConfigNotice('Could not load the app configuration, falling back to the production poker URL.');
                }
            } catch (error) {
                console.error('getPokerConfig invoke failed, using default base url', error);
                setConfigNotice('Could not load the app configuration, falling back to the production poker URL.');
                setBaseUrl(DEFAULT_POKER_BASE_URL);
            }
        };
        loadConfig();
    }, []);

    const ready = Boolean(context) && baseUrl !== null;

    const extension = (context && context.extension) || {};
    const project = extension.project || {};
    const board = extension.board || {};
    const sprint = extension.sprint || {};
    const isSprintAction = extension.type === 'jira:sprintAction';

    const pokerUrl = ready
        ? buildPokerCreateUrl(baseUrl, {
              source: 'jira-backlog',
              cloudId: context.cloudId,
              siteUrl: context.siteUrl,
              projectId: project.id,
              projectKey: project.key,
              boardId: board.id,
              sprintId: sprint.id,
              sprintState: sprint.state,
          })
        : null;

    useEffect(() => {
        if (pokerUrl && !autoOpenAttempted) {
            setAutoOpenAttempted(true);
            // Opens the poker create page in a new tab. For external URLs Jira shows
            // a one-click consent prompt - this is expected platform behaviour.
            router.open(pokerUrl).catch((error) => {
                console.error('router.open failed or was declined', error);
            });
        }
    }, [pokerUrl, autoOpenAttempted]);

    if (!ready) {
        return <Spinner size="large" />;
    }

    return (
        <Stack space="space.100">
            <Heading as="h2">Estimate in Scrum Poker</Heading>
            {isSprintAction ? (
                <Text>
                    Sprint #{String(sprint.id)} ({String(sprint.state)}) in project {String(project.key)} will be
                    preloaded on the poker session creation page.
                </Text>
            ) : (
                <Text>
                    Backlog of project {String(project.key)} (board #{String(board.id)}) will be preloaded on the
                    poker session creation page.
                </Text>
            )}
            <Text>
                A new tab opens automatically. If it did not, or you closed it, use the button below. You need to be
                logged in to Scrum Poker with your Atlassian account to load the ticket titles.
            </Text>
            {configNotice && (
                <SectionMessage appearance="warning">
                    <Text>{configNotice}</Text>
                </SectionMessage>
            )}
            <Button appearance="primary" onClick={() => router.open(pokerUrl)}>
                Open Scrum Poker
            </Button>
            <Text>
                Or copy this link:{' '}
                <Link href={pokerUrl} openNewTab>
                    {pokerUrl}
                </Link>
            </Text>
        </Stack>
    );
};

ForgeReconciler.render(
    <React.StrictMode>
        <App />
    </React.StrictMode>
);
