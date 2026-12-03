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

export const LAB_SERVER = {
    URL: 'http://127.0.0.1:5000',
    API_VERSION: 1,
    RUN_TIMEOUT_MS: 8000,           // handbreake for infinite loops (server kills the process) 
    HEALTH_TIMEOUT_MS: 2000,
};

export const SERVER_STATUS = {
    UNKNOWN: 'unknown',
    ONLINE: 'online',
    OFFLINE: 'offline',
    OUTDATED: 'outdated',
};

export const LAB_CLIENT_ERROR = {
    OFFLINE: 'offline',
    NO_RESPONSE: 'noResponse',
    CANCELLED: 'cancelled',
    BAD_RESPONSE: 'badResponse',
};
