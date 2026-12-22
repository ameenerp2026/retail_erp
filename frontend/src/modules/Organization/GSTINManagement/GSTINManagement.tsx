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
import { getApiErrorMessage } from "@/utils/apiError";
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
      toast.error(getApiErrorMessage(error, "Failed to add GSTIN"));
    }
  }

  const filteredRecords = useMemo(() => {
    if (!search) return gstins;
    return gstins.filter(
      (r: GSTINRecord) =>
        r.gstin.toLowerCase().includes(search.toLowerCase()) ||
        r.state.toLowerCase().includes(search.toLowerCase()) ||
        r.organizationUnit?.organizationUnit
          ?.toLowerCase()
          .includes(search.toLowerCase()),
    );
  }, [search, gstins]);

  const columns = getGSTINColumns();

  const countOf = (status: string) =>
    gstins.filter((item: GSTINRecord) => item.status.toUpperCase() === status).length;
  const counts = [gstins.length, countOf("VERIFIED"), countOf("PENDING"), countOf("FAILED")];
  const statCards = GSTIN_STAT_CARDS.map((card, index) => ({ ...card, count: counts[index] }));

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
            GST registrations of your organization units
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
          placeholder="Search GSTIN, state, unit..."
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
