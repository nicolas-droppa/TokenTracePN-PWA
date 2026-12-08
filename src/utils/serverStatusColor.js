import { SERVER_STATUS } from '../constants/labs';

export const serverStatusColor = (status, theme) => {
    switch (status) {
        case SERVER_STATUS.ONLINE: return theme.status.run;
        case SERVER_STATUS.OFFLINE: return theme.diagnostics.error;
        case SERVER_STATUS.OUTDATED: return theme.diagnostics.warning;
        default: return theme.disabled.text;
    }
};
