// components/GSTINManagement/GSTINColumns.tsx
import type { ColumnsType } from "antd/es/table";
import StatusTag from "@/components/shared/StatusTags";
import type { GSTINRecord } from "@/types/gstin";
import { formatDateLong } from "@/utils/dateFormat";
import { RefreshCw } from "lucide-react";

export function getGSTINColumns(
  onReVerify: (record: GSTINRecord) => void,
  canManage: boolean,
): ColumnsType<GSTINRecord> {
  return [
    {
      title: "GSTIN",
      dataIndex: "gstin",
      key: "gstin",
      render: (text) => (
        <span className="text-[#4FC3F7] font-medium">{text}</span>
      ),
    },
    { title: "STATE", dataIndex: "state", key: "state" },
    {
      title: "ORG UNIT",
      dataIndex: ["organizationUnit", "organizationUnit"],
      key: "organizationUnit",
    },
    {
      title: "TYPE",
      dataIndex: "registrationType",
      key: "registrationType",
      render: (type) => (
        <span className="inline-flex items-center rounded-full bg-[#4FC3F71A] px-3 py-1 text-xs font-medium text-[#4FC3F7]">
          {type}
        </span>
      ),
    },
    {
      title: "STATUS",
      dataIndex: "status",
      key: "status",
      render: (status) => (
        <StatusTag
          status={
            status.charAt(0).toUpperCase() + status.slice(1).toLowerCase()
          }
          variant="gstin"
        />
      ),
    },
    {
      title: "LAST VERIFIED",
      dataIndex: "createdAt",
      key: "createdAt",
      render: (val, record) => (
        <span className="text-[#94A3B8]">
          {record.status?.toUpperCase() === "VERIFIED" && val ? formatDateLong(val) : "—"}
        </span>
      ),
    },
    ...(canManage
      ? [
          {
            title: "ACTIONS",
            key: "actions",
            render: (_: unknown, record: GSTINRecord) => (
              <button
                type="button"
                onClick={() => onReVerify(record)}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-green-700 hover:bg-green-100"
              >
                <RefreshCw size={12} />
                Re-verify
              </button>
            ),
          },
        ]
      : []),
  ];
}
