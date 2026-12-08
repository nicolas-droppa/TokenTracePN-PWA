import { create } from 'zustand';
import { checkHealth, runLab } from '../labs/labServer';
import { netToPython } from '../labs/netToPython';
import { LAB_CLIENT_ERROR, RUN_STATUS, SERVER_STATUS } from '../constants/labs';

const controllers = new Map();
let lastRequestId = 0;

/** Merges `patch` into the run of one lab. */
const patchRun = (labId, patch) => (state) => ({
    runs: { ...state.runs, [labId]: { ...state.runs[labId], ...patch } },
});

export const serverStatusFrom = (response) => {
    if (response.ok) return SERVER_STATUS.ONLINE;
    switch (response.error.kind) {
        case LAB_CLIENT_ERROR.OFFLINE: return SERVER_STATUS.OFFLINE;
        case LAB_CLIENT_ERROR.NO_RESPONSE:
        case LAB_CLIENT_ERROR.CANCELLED: return null;
        default: return SERVER_STATUS.ONLINE;
    }
};

export const useLabRunStore = create((set, get) => ({
    serverStatus: SERVER_STATUS.UNKNOWN,
    /** { [labId]: { status, requestId, startedAt, response, netKey } } */
    runs: {},

    checkServer: async () => set({ serverStatus: await checkHealth() }),

    runLab: async (lab, net) => {
        controllers.get(lab.id)?.abort();
        const controller = new AbortController();
        controllers.set(lab.id, controller);

        const requestId = ++lastRequestId;
        const payload = netToPython(net);
        set(patchRun(lab.id, { status: RUN_STATUS.RUNNING, requestId, startedAt: Date.now() }));

        const response = await runLab({
            labId: lab.id, functionName: lab.functionName, net: payload, signal: controller.signal,
        });

        if (get().runs[lab.id]?.requestId !== requestId) return; // a newer run took over
        controllers.delete(lab.id);

        if (response.error?.kind === LAB_CLIENT_ERROR.CANCELLED) {
            const hadResult = Boolean(get().runs[lab.id].response);
            set(patchRun(lab.id, { status: hadResult ? RUN_STATUS.DONE : RUN_STATUS.IDLE }));
            return;
        }

        set(patchRun(lab.id, { status: RUN_STATUS.DONE, response, netKey: JSON.stringify(payload) }));
        const serverStatus = serverStatusFrom(response);
        if (serverStatus) set({ serverStatus });
    },

    cancelRun: (labId) => controllers.get(labId)?.abort(),
}));
