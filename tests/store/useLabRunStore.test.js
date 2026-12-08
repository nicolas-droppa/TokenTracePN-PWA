import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LAB_CLIENT_ERROR, RUN_STATUS, SERVER_STATUS } from '@/constants/labs';
import { serverStatusFrom, useLabRunStore } from '@/store/useLabRunStore';

vi.mock('@/labs/labServer', () => ({
    checkHealth: vi.fn(),
    runLab: vi.fn(),
}));

vi.mock('@/labs/netToPython', () => ({
    netToPython: vi.fn(() => ({ places: [] })),
}));

import { checkHealth, runLab } from '@/labs/labServer';

const deferred = () => {
    let resolve;
    const promise = new Promise((resolvePromise) => {
        resolve = resolvePromise;
    });
    return { promise, resolve };
};

beforeEach(() => {
    useLabRunStore.setState({ serverStatus: SERVER_STATUS.UNKNOWN, runs: {} });
    vi.clearAllMocks();
});

describe('serverStatusFrom', () => {
    it('returns online for a successful response', () => {
        expect(serverStatusFrom({ ok: true })).toBe(SERVER_STATUS.ONLINE);
    });

    it('returns offline for a network failure', () => {
        expect(serverStatusFrom({ ok: false, error: { kind: LAB_CLIENT_ERROR.OFFLINE } }))
            .toBe(SERVER_STATUS.OFFLINE);
    });

    it('does not change status for a timeout or cancellation', () => {
        expect(serverStatusFrom({ ok: false, error: { kind: LAB_CLIENT_ERROR.NO_RESPONSE } })).toBeNull();
        expect(serverStatusFrom({ ok: false, error: { kind: LAB_CLIENT_ERROR.CANCELLED } })).toBeNull();
    });

    it('treats a lab error as proof that the server is online', () => {
        expect(serverStatusFrom({ ok: false, error: { kind: 'runtime' } })).toBe(SERVER_STATUS.ONLINE);
    });
});

describe('useLabRunStore actions', () => {
    it('updates server status after checking health', async () => {
        checkHealth.mockResolvedValue(SERVER_STATUS.ONLINE);

        await useLabRunStore.getState().checkServer();

        expect(useLabRunStore.getState().serverStatus).toBe(SERVER_STATUS.ONLINE);
    });

    it('stores a completed lab response and the net used for it', async () => {
        const response = { ok: true, result: 3, stdout: '' };
        runLab.mockResolvedValue(response);

        await useLabRunStore.getState().runLab({ id: 'incidence-matrix', functionName: 'incidence_matrix' }, {});

        expect(useLabRunStore.getState().runs['incidence-matrix']).toMatchObject({
            status: RUN_STATUS.DONE,
            response,
            netKey: JSON.stringify({ places: [] }),
        });
        expect(useLabRunStore.getState().serverStatus).toBe(SERVER_STATUS.ONLINE);
    });

    it('does not let a late response from an older run replace the newer result', async () => {
        const olderRun = deferred();
        const newerResponse = { ok: true, result: 'newer', stdout: '' };
        runLab.mockReturnValueOnce(olderRun.promise).mockResolvedValueOnce(newerResponse);
        const lab = { id: 'sample', functionName: 'sample' };

        const olderRunPromise = useLabRunStore.getState().runLab(lab, {});
        const newerRunPromise = useLabRunStore.getState().runLab(lab, {});
        await newerRunPromise;

        olderRun.resolve({ ok: true, result: 'older', stdout: '' });
        await olderRunPromise;

        expect(useLabRunStore.getState().runs.sample.response).toEqual(newerResponse);
    });

    it('aborts the previous run when starting another run for the same lab', async () => {
        const olderRun = deferred();
        runLab.mockReturnValueOnce(olderRun.promise).mockResolvedValueOnce({
            ok: true,
            result: 'newer',
            stdout: '',
        });
        const lab = { id: 'sample', functionName: 'sample' };

        const olderRunPromise = useLabRunStore.getState().runLab(lab, {});
        const olderSignal = runLab.mock.calls[0][0].signal;
        const newerRunPromise = useLabRunStore.getState().runLab(lab, {});

        expect(olderSignal.aborted).toBe(true);

        await newerRunPromise;
        olderRun.resolve({ ok: false, error: { kind: LAB_CLIENT_ERROR.CANCELLED } });
        await olderRunPromise;
    });

    it('preserves the previous result when a run is cancelled', async () => {
        const previousResponse = { ok: true, result: 2, stdout: '' };
        useLabRunStore.setState({
            runs: { sample: { status: RUN_STATUS.RUNNING, response: previousResponse } },
        });
        runLab.mockResolvedValue({
            ok: false,
            error: { kind: LAB_CLIENT_ERROR.CANCELLED },
        });

        await useLabRunStore.getState().runLab({ id: 'sample', functionName: 'sample' }, {});

        expect(useLabRunStore.getState().runs.sample).toMatchObject({
            status: RUN_STATUS.DONE,
            response: previousResponse,
        });
    });
});
