import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { checkHealth, labModuleName, runLab } from '@/labs/labServer';
import { LAB_SERVER, SERVER_STATUS } from '@/constants/labs';

const json = (body, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

const run = () => runLab({ labId: 'firing-rule', functionName: 'fire', net: { places: [] } });

beforeEach(() => vi.stubGlobal('fetch', vi.fn()));
afterEach(() => vi.unstubAllGlobals());

describe('runLab', () => {
    it('posts to the lab file named with underscores', async () => {
        fetch.mockResolvedValue(json({ ok: true, result: 1, stdout: '' }));
        await run();
        expect(fetch).toHaveBeenCalledWith(
            `${LAB_SERVER.URL}/labs/firing_rule/run`,
            expect.objectContaining({ method: 'POST' }),
        );
        expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({ function: 'fire', net: { places: [] } });
    });

    it('returns result and stdout on success', async () => {
        fetch.mockResolvedValue(json({ ok: true, result: [1, 2], stdout: 'done\n' }));

        await expect(run()).resolves.toEqual({ ok: true, result: [1, 2], stdout: 'done\n' });
    });

    it('returns a runtime error with line and keeps stdout', async () => {
        fetch.mockResolvedValue(json({
            ok: false,
            stdout: 'before error',
            error: { kind: 'runtime', message: 'ValueError: bad', line: 12 },
        }));

        await expect(run()).resolves.toEqual({
            ok: false,
            stdout: 'before error',
            error: { kind: 'runtime', params: { message: 'ValueError: bad', line: 12 } },
        });
    });

    it('keeps a server timeout distinct from client noResponse', async () => {
        fetch.mockResolvedValue(json({
            ok: false,
            stdout: '',
            error: { kind: 'timeout', message: '5 s', line: null },
        }));

        expect((await run()).error.kind).toBe('timeout');
    });

    it('reports a closed server as offline', async () => {
        fetch.mockRejectedValue(new TypeError('Failed to fetch'));
        expect((await run()).error.kind).toBe('offline');
    });

    it('reports the client timeout as noResponse', async () => {
        fetch.mockRejectedValue(new DOMException('timeout', 'TimeoutError'));
        expect((await run()).error.kind).toBe('noResponse');
    });

    it('reports AbortError as cancelled', async () => {
        fetch.mockRejectedValue(new DOMException('cancelled', 'AbortError'));
        expect((await run()).error.kind).toBe('cancelled');
    });

    it('reports a 500 HTML response as badResponse', async () => {
        fetch.mockResolvedValue(new Response('', { status: 500 }));
        expect((await run()).error.kind).toBe('badResponse');
    });

    it('preserves a 400 badRequest response', async () => {
        fetch.mockResolvedValue(json({
            ok: false,
            stdout: '',
            error: { kind: 'badRequest', message: 'Invalid lab name', line: null },
        }, 400));

        await expect(run()).resolves.toMatchObject({
            ok: false,
            stdout: '',
            error: { kind: 'badRequest', params: { message: 'Invalid lab name', line: null } },
        });
    });
});

describe('checkHealth', () => {
    it('asks the Flask server, not the app', async () => {
        fetch.mockResolvedValue(json({ ok: true, version: LAB_SERVER.API_VERSION }));
        await checkHealth();
        expect(fetch).toHaveBeenCalledWith(`${LAB_SERVER.URL}/health`, expect.anything());
    });
    
    it('returns online for the current API version', async () => {
        fetch.mockResolvedValue(json({ ok: true, version: LAB_SERVER.API_VERSION }));
        await expect(checkHealth()).resolves.toBe(SERVER_STATUS.ONLINE);
    });

    it('returns outdated for another API version', async () => {
        fetch.mockResolvedValue(json({ ok: true, version: 99 }));
        await expect(checkHealth()).resolves.toBe(SERVER_STATUS.OUTDATED);
    });

    it('returns offline on a network TypeError', async () => {
        fetch.mockRejectedValue(new TypeError('Failed to fetch'));
        await expect(checkHealth()).resolves.toBe(SERVER_STATUS.OFFLINE);
    });
});

describe('labModuleName', () => {
    it('converts hyphenated lab IDs to snake_case', () => {
        expect(labModuleName('a-b-c')).toBe('a_b_c');
    });
});
