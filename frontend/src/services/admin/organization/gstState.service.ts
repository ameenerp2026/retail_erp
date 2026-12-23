import apiClient from "../../apiClient";

export interface GstStateRow {
  id: number;
  code: string;
  isoCode?: string;
  name: string;
  igstEnabled: boolean;
  cgstSgstEnabled: boolean;
  hasSEZ: boolean;
  linkedStores: number;
  activeGstins: number;
  updatedAt: string;
  createdBy: string;
}

export interface GstStateStats {
  totalStates: number;
  activeGstins: number;
  igstEnabled: number;
  statesWithSEZ: number;
}

export interface LinkedStore {
  id: number;
  label: string;
}

export interface SyncGstStatesResult {
  synced: number;
  lastSyncedAt: string;
  states: GstStateRow[];
  stats: GstStateStats;
}

export const getGstStates = async (): Promise<GstStateRow[]> => {
  const response = await apiClient.get("/api/gst-states");
  return response.data.data;
};

export const getGstStateStats = async (): Promise<GstStateStats> => {
  const response = await apiClient.get("/api/gst-states/stats");
  return response.data.data;
};

export const getLinkedStores = async (stateId: string): Promise<LinkedStore[]> => {
  const response = await apiClient.get(`/api/gst-states/${stateId}/linked-stores`);
  return response.data.data;
};

export const syncGstStates = async (): Promise<{
  message: string;
  data: SyncGstStatesResult;
}> => {
  const response = await apiClient.post("/api/gst-states/sync");
  return response.data;
};

export const exportGstStates = async (): Promise<void> => {
  const response = await apiClient.get("/api/gst-states/export", {
    responseType: "blob",
  });

  const blob = new Blob([response.data], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "gst-states.csv";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

// ── Toggle a single field (IGST / CGST+SGST) ───────────────────
export type GstStateToggleField = "igst" | "cgstSgst";

const FIELD_TO_API_KEY: Record<GstStateToggleField, string> = {
  igst: "igstEnabled",
  cgstSgst: "cgstSgstEnabled",
};

export const updateGstStateField = async (
  id: number | string,
  field: GstStateToggleField,
  value: boolean,
): Promise<GstStateRow> => {
  const response = await apiClient.patch(`/api/gst-states/${id}`, {
    [FIELD_TO_API_KEY[field]]: value,
  });
  return response.data.data;
};
