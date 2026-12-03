import { LAB_SERVER, LAB_CLIENT_ERROR, SERVER_STATUS } from '../constants/labs';

/** Returns the module name for a given lab ID in snake_case. */
export const labModuleName = (labId) => labId.replaceAll('-', '_');

/** Aborts a fetch request after specified time or when signaled. */
const withTimeout = (signal, ms) =>
    AbortSignal.any([AbortSignal.timeout(ms), ...(signal ? [signal] : [])]);

const errorKindOf = (err) => {
    if (err?.name === 'TimeoutError') return LAB_CLIENT_ERROR.NO_RESPONSE;
    if (err?.name === 'AbortError') return LAB_CLIENT_ERROR.CANCELLED;
    if (err?.name === 'SyntaxError') return LAB_CLIENT_ERROR.BAD_RESPONSE;
    return LAB_CLIENT_ERROR.OFFLINE;
};

const failure = (kind, { message = null, line = null } = {}, stdout = '') =>
    ({ ok: false, stdout, error: { kind, params: { message, line } } });

export async function runLab({ labId, functionName, net, signal }) {
    try {
        const response = await fetch(`${LAB_SERVER.URL}/labs/${labModuleName(labId)}/run`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ function: functionName, net }),
            signal: withTimeout(signal, LAB_SERVER.RUN_TIMEOUT_MS),
        });

        const body = await response.json();

        if (body.ok) {
            return { ok: true, result: body.result, stdout: body.stdout ?? '' };
        }

        if (!response.ok && response.status !== 400) {
            return failure(LAB_CLIENT_ERROR.BAD_RESPONSE);
        }

        const serverError = body.error ?? {};
        return failure(serverError.kind ?? LAB_CLIENT_ERROR.BAD_RESPONSE, serverError, body.stdout ?? '');
    } catch (err) {
        return failure(errorKindOf(err));
    }
}

export async function checkHealth({ signal } = {}) {
    try {
        const response = await fetch(`${LAB_SERVER.URL}/health`, {
            method: 'GET',
            signal: withTimeout(signal, LAB_SERVER.HEALTH_TIMEOUT_MS),
        });

        if (!response.ok) {
            return SERVER_STATUS.OFFLINE;
        }

        const body = await response.json();

        return body?.version === LAB_SERVER.API_VERSION ? SERVER_STATUS.ONLINE : SERVER_STATUS.OUTDATED;
    } catch {
        return SERVER_STATUS.OFFLINE;
    }
}
