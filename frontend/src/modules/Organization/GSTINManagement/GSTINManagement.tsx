import { Plus, Search } from "lucide-react";
import { GSTIN_STAT_CARDS } from "@/config/gstinCardConfig";
import SimpleStatCard from "@/components/shared/SimpleStatCard";
import { useMemo, useState } from "react";
import toast from "react-hot-toast";
import { getGSTINColumns } from "./components/GSTINColumns";
import GSTINModal from "./components/GSTINModal";
import { GSTINRecord } from "@/types/gstin";
import type { GstinFormData } from "@/components/forms/validate.schema";
import ReusableTable from "@/components/shared/ReusableTable";
//import { gstinService } from "@/services/gstinService";
import Can from "@/context/Can";
import { useAuth } from "@/context/useAuth";
import {
  useGSTINs,
  useCreateGSTIN,
} from "../../../hooks/admin/organization/useGSTIN";
export default function GSTINManagement() {
  const { hasPermission } = useAuth();

  const [search, setSearch] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);

  const { data: gstins = [] } = useGSTINs();
  const createGSTINMutation = useCreateGSTIN();

  async function handleAddGSTIN(data: GstinFormData) {
    try {
      await createGSTINMutation.mutateAsync(data);

      toast.success("GSTIN added successfully");
      setIsModalOpen(false);
    } catch (error) {
      console.error("Create GSTIN failed:", error);

      toast.error(
        (error as { response?: { data?: { message?: string } } })?.response
          ?.data?.message || "Failed to add GSTIN",
      );
      throw error;
    }
  }

  const filteredRecords = useMemo(() => {
     const query = search.trim().toLowerCase();
     if (!query) return gstins;

    return gstins.filter(
      (r: GSTINRecord) =>
        r.gstin?.toLowerCase().includes(query) ||
        r.state?.toLowerCase().includes(query) ||
        r.organizationUnit?.organizationUnit?.toLowerCase().includes(query) ||
        r.registrationType?.toLowerCase().includes(query),
    );
  }, [search, gstins]);

  function handleReVerify(record: GSTINRecord) {
    console.log("Re-verify", record.gstin);
    // call API to re-verify
  }

  const columns = getGSTINColumns(
    handleReVerify,
    hasPermission("GSTIN_MANAGE"),
  );
  const totalGSTINs = gstins.length;

  const verifiedCount = gstins.filter(
    (item: { status: string }) => item.status === "VERIFIED",
  ).length;

  const pendingCount = gstins.filter(
    (item: { status: string }) => item.status === "PENDING",
  ).length;

  const failedCount = gstins.filter(
    (item: { status: string }) => item.status === "FAILED",
  ).length;

  const statCards = [
    {
      ...GSTIN_STAT_CARDS[0],
      count: totalGSTINs,
    },
    {
      ...GSTIN_STAT_CARDS[1],
      // count: 0,
      count: verifiedCount,
    },
    {
      ...GSTIN_STAT_CARDS[2],
      // count: 0,
      count: pendingCount,
    },
    {
      ...GSTIN_STAT_CARDS[3],
      count: failedCount,
      // count: 0,
    },
  ];

  if (!hasPermission("GSTIN_VIEW")) {
    return (
      <div className="page-shell">
        You do not have permission to view GSTIN management.
      </div>
    );
  }
  return (
    <div className="page-shell">
      <div className="page-header">
        <div>
          <h1 className="page-title">GSTIN Management</h1>
          <p className="page-subtitle">
            GST registration, verification and compliance tracking
          </p>
        </div>
        <Can permission="GSTIN_MANAGE">
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-2 rounded-xl bg-[linear-gradient(#093055,#043793)] px-4 py-2.5 text-sm font-medium text-white"
          >
            <span>
              <Plus size={18} />
            </span>{" "}
            Add GSTIN
          </button>
        </Can>
      </div>

      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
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
      <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-full px-4 py-2 mb-4 max-w-md">
        <Search size={14} className="text-slate-400" />
        <input
          type="text"
          placeholder="Search GSTIN, state, unit, type..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="text-sm outline-none flex-1 bg-transparent"
        />
      </div>
      {/* Table */}
      <ReusableTable columns={columns} data={filteredRecords} rowKey="id" />

      {/* Add GSTIN modal */}
      <GSTINModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleAddGSTIN}
        loading={createGSTINMutation.isPending}
      />
    </div>
  );
}
