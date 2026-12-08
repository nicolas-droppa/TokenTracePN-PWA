export const LAB_STATUS = {
    LOCKED: 'locked',           // still has prerequisites
    TODO: 'todo',               // available but not started
    IN_PROGRESS: 'in-progress', // code differs from template
    SOLVED: 'solved',           // tests passed -> tool unlocked
};

/** Translation keys of the statuses (common namespace). */
export const LAB_STATUS_KEYS = {
    [LAB_STATUS.LOCKED]: 'common:labStatus.locked',
    [LAB_STATUS.TODO]: 'common:labStatus.todo',
    [LAB_STATUS.IN_PROGRESS]: 'common:labStatus.inProgress',
    [LAB_STATUS.SOLVED]: 'common:labStatus.solved',
};

export const LAB_TAB = {
    TASK: 'task',
    CODE: 'code',
    REFERENCE: 'reference',
};

export const LAB_TABS = Object.values(LAB_TAB);

export const PYTHON_MATRIX_NAMES = { input: 'I', output: 'O', read: 'R', inhibitor: 'H', reset: 'RST' };

export const SERVER_STATUS = {
    UNKNOWN: 'unknown',
    ONLINE: 'online',
    OFFLINE: 'offline',
    OUTDATED: 'outdated',
};

export const SERVER_START_COMMANDS = [
    {
        platform: 'linuxMac',
        command: 'cd student-kit && source .venv/bin/activate && python3 server.py',
    },
    {
        platform: 'windows',
        command: 'cd student-kit && .venv\\Scripts\\activate && python server.py',
    },
];

export const LAB_SERVER = {
    URL: 'http://127.0.0.1:5000',
    API_VERSION: 1,
    RUN_TIMEOUT_MS: 8000,           // safety net in case the server never answers
    HEALTH_TIMEOUT_MS: 2000,
    POLL_MS: {
        [SERVER_STATUS.UNKNOWN]: 5000,
        [SERVER_STATUS.OFFLINE]: 5000,
        [SERVER_STATUS.OUTDATED]: 15000,
        [SERVER_STATUS.ONLINE]: 30000,
    },
    MAX_POLL_MS: 30000,
};

export const LAB_CLIENT_ERROR = {
    OFFLINE: 'offline',
    NO_RESPONSE: 'noResponse',
    CANCELLED: 'cancelled',
    BAD_RESPONSE: 'badResponse',
};

export const RUN_STATUS = { IDLE: 'idle', RUNNING: 'running', DONE: 'done' };
