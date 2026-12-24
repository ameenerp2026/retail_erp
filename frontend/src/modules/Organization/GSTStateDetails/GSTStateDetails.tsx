import { Download, RefreshCw, Search } from "lucide-react";
import toast from "react-hot-toast";
import GSTStateDetailDrawer from "./components/GSTStateDetailDrawer";
import SimpleStatCard from "@/components/shared/SimpleStatCard";
import { useMemo, useState } from "react";
import { GSTStateRecord } from "@/types/gstState";
import { getGSTStateColumns } from "./components/GSTStateColumns";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import ReusableTable from "@/components/shared/ReusableTable";
import { useAuth } from "@/context/useAuth";
import { getApiErrorMessage } from "@/utils/apiError";
import { exportToCSV, type ExportColumn } from "@/utils/exportData";
import { formatDate } from "@/utils/dateFormat";
import {
  exportGstStates,
  getGstStates,
  getGstStateStats,
  syncGstStates,
  updateGstStateField,
  type GstStateRow,
  type GstStateStats,
} from "@/services/admin/organization/gstState.service";

const EXPORT_COLUMNS: ExportColumn<GSTStateRecord>[] = [
  { header: "Code", accessor: (r) => r.code },
  { header: "State Name", accessor: (r) => r.stateName },
  { header: "IGST", accessor: (r) => r.igst },
  { header: "CGST + SGST", accessor: (r) => r.cgstSgst },
  { header: "SEZ", accessor: (r) => r.sez },
  { header: "Linked Stores", accessor: (r) => r.linkedGstins },
  { header: "Last Updated", accessor: (r) => formatDate(r.lastUpdated) },
  { header: "Created By", accessor: (r) => r.createdBy },
];

export default function GSTStateDetails() {
  const { hasPermission } = useAuth();
  const [selectedStateId, setSelectedStateId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [isExporting, setIsExporting] = useState(false);
  const queryClient = useQueryClient();

  const { data: states = [] } = useQuery({
    queryKey: ["gst-states"],
    queryFn: getGstStates,
  });
  const { data: stats } = useQuery({
    queryKey: ["gst-state-stats"],
    queryFn: getGstStateStats,
  });

  const statCards = [
    {
      id: 1,
      label: "Total States",
      count: stats?.totalStates ?? 0,
      textColor: "text-[#0B4D8C]",
    },
    {
      id: 2,
      label: "Active GSTINs",
      count: stats?.activeGstins ?? 0,
      textColor: "text-[#21B6A8]",
    },
    {
      id: 3,
      label: "IGST Enabled",
      count: stats?.igstEnabled ?? 0,
      textColor: "text-[#22C55E]",
    },
    {
      id: 4,
      label: "States with SEZ",
      count: stats?.statesWithSEZ ?? 0,
      textColor: "text-[#F59E0B]",
    },
  ];

  // Transform GstStateRow to GSTStateRecord
  const transformedStates: GSTStateRecord[] = useMemo(() => {
    return states.map((row: GstStateRow) => ({
      id: String(row.id),
      code: row.code,
      stateName: row.name,
      igst: row.igstEnabled,
      cgstSgst: row.cgstSgstEnabled,
      sez: row.hasSEZ,
      linkedGstins: row.linkedStores,
      lastUpdated: row.updatedAt,
      createdBy: row.createdBy,
    }));
  }, [states]);

  const selectedState = useMemo(() => {
    if (!selectedStateId) return null;
    return transformedStates.find((s) => s.id === selectedStateId) ?? null;
  }, [selectedStateId, transformedStates]);

  const filteredStates = useMemo(() => {
    if (!search) return transformedStates;
    const needle = search.toLowerCase();
    return transformedStates.filter(
      (s: GSTStateRecord) =>
        s.stateName.toLowerCase().includes(needle) ||
        s.code.includes(search.trim()),
    );
  }, [search, transformedStates]);

  function handleView(record: GSTStateRecord) {
    setSelectedStateId(record.id);
  }

  // ── Sync GST DB mutation ────────────────────────────────────
  const syncMutation = useMutation({
    mutationFn: syncGstStates,
    onSuccess: (res) => {
      if (res.data?.states) {
        queryClient.setQueryData(["gst-states"], res.data.states);
      }
      if (res.data?.stats) {
        queryClient.setQueryData(["gst-state-stats"], res.data.stats);
      }
      queryClient.invalidateQueries({ queryKey: ["gst-states"] });
      queryClient.invalidateQueries({ queryKey: ["gst-state-stats"] });
      toast.success(res.message || "GST state database synced successfully.");
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, "Failed to sync GST state database."));
    },
  });

  // ── Export handler ──────────────────────────────────────────
  async function handleExport() {
    if (isExporting) return;
    setIsExporting(true);
    try {
      await exportGstStates();
      toast.success("GST states exported successfully.");
    } catch {
      if (filteredStates.length > 0) {
        exportToCSV(filteredStates, EXPORT_COLUMNS, "gst-states.csv");
        toast.success("GST states exported as CSV.");
      } else {
        toast.error("Failed to export GST states.");
      }
    } finally {
      setIsExporting(false);
    }
  }

  // ── Toggle mutation with optimistic update (rows + stats) ───
  const toggleMutation = useMutation({
    mutationFn: (vars: {
      id: string;
      field: "igst" | "cgstSgst";
      value: boolean;
    }) => updateGstStateField(Number(vars.id), vars.field, vars.value),

    onMutate: async (vars) => {
      await Promise.all([
        queryClient.cancelQueries({ queryKey: ["gst-states"] }),
        queryClient.cancelQueries({ queryKey: ["gst-state-stats"] }),
      ]);

      const previousStates = queryClient.getQueryData<GstStateRow[]>(["gst-states"]);
      const previousStats = queryClient.getQueryData<GstStateStats>(["gst-state-stats"]);

      const targetRow = previousStates?.find((r) => String(r.id) === vars.id);
      const prevValue =
        vars.field === "igst" ? targetRow?.igstEnabled : targetRow?.cgstSgstEnabled;

      queryClient.setQueryData<GstStateRow[]>(["gst-states"], (old) =>
        old?.map((row) =>
          String(row.id) === vars.id
            ? {
                ...row,
                [vars.field === "igst" ? "igstEnabled" : "cgstSgstEnabled"]:
                  vars.value,
              }
            : row,
        ),
      );

      if (vars.field === "igst" && previousStats && prevValue !== vars.value) {
        queryClient.setQueryData<GstStateStats>(["gst-state-stats"], {
          ...previousStats,
          igstEnabled: Math.max(
            0,
            previousStats.igstEnabled + (vars.value ? 1 : -1),
          ),
        });
      }

      return { previousStates, previousStats };
    },

    onError: (error, _vars, context) => {
      if (context?.previousStates) {
        queryClient.setQueryData(["gst-states"], context.previousStates);
      }
      if (context?.previousStats) {
        queryClient.setQueryData(["gst-state-stats"], context.previousStats);
      }
      toast.error(getApiErrorMessage(error, "Failed to update the state"));
    },

    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["gst-states"] });
      queryClient.invalidateQueries({ queryKey: ["gst-state-stats"] });
    },
  });

  function handleToggleField(
    record: GSTStateRecord,
    field: "igst" | "cgstSgst",
  ) {
    const currentValue = field === "igst" ? record.igst : record.cgstSgst;
    toggleMutation.mutate({ id: record.id, field, value: !currentValue });
  }

  const columns = getGSTStateColumns(
    handleView,
    handleToggleField,
    hasPermission("GSTIN_MANAGE"),
  );

  if (!hasPermission("GSTIN_VIEW")) {
    return <p>You do not have permission to view GST State Details.</p>;
  }

  return (
    <div className="page-shell">
      <div className="page-header">
        <div>
          <h1 className="page-title">GST State Details</h1>
          <p className="page-subtitle">
            State-wise GST tax applicability reference
          </p>
        </div>
        <div className="page-actions">
          <button
            type="button"
            onClick={handleExport}
            disabled={isExporting}
            className="flex cursor-pointer items-center gap-2 rounded-full border border-gray-300 bg-[#F5F7FB] px-3 py-2.5 text-sm font-medium text-[#6B7280] transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60 sm:px-4"
          >
            <Download size={16} />
            <span className="hidden sm:inline">
              {isExporting ? "Exporting..." : "Export"}
            </span>
          </button>
          {hasPermission("GSTIN_MANAGE") && (
            <button
              type="button"
              onClick={() => syncMutation.mutate()}
              disabled={syncMutation.isPending}
              className="flex cursor-pointer items-center gap-2 rounded-full bg-[linear-gradient(#093055,#043793)] px-3 py-2.5 text-sm font-medium text-white transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60 sm:px-4"
            >
              <RefreshCw
                size={16}
                className={syncMutation.isPending ? "animate-spin" : ""}
              />
              <span className="hidden sm:inline">
                {syncMutation.isPending ? "Syncing..." : "Sync GST DB"}
              </span>
            </button>
          )}
        </div>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-4">
        {statCards.map((card) => (
          <SimpleStatCard
            key={card.id}
            count={card.count}
            label={card.label}
            textColor={card.textColor}
          />
        ))}
      </div>
      {/* Search bar */}
      <div className="mb-4 flex max-w-md items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2">
        <Search size={14} className="text-slate-400" />
        <input
          type="text"
          placeholder="Search state name or code ..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 bg-transparent text-sm outline-none"
        />
      </div>
      {/* Table */}
      <ReusableTable columns={columns} data={filteredStates} rowKey="id" />
      {/* Drawer */}
      <GSTStateDetailDrawer
        isOpen={!!selectedState}
        onClose={() => setSelectedStateId(null)}
        state={selectedState}
      />
    </div>
  );
}
