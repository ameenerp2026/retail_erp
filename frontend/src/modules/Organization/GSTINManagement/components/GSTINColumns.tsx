// components/GSTINManagement/GSTINColumns.tsx
import type { ColumnsType } from "antd/es/table";
import StatusTag, { type StatusType } from "@/components/shared/StatusTags";
import type { GSTINRecord } from "@/types/gstin";
import { formatDateLong } from "@/utils/dateFormat";

export function getGSTINColumns(): ColumnsType<GSTINRecord> {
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
        <span className="rounded-full text-[#4FC3F7] bg-[#4FC3F71A] text-xs">
          {type}
        </span>
      ),
    },
    {
      title: "STATUS",
      dataIndex: "status",
      key: "status",
      // The API sends VERIFIED, PENDING or FAILED
      render: (status: string) => (
        <StatusTag
          status={(status.charAt(0) + status.slice(1).toLowerCase()) as StatusType}
          variant="icon"
        />
      ),
    },
    {
      title: "ADDED ON",
      dataIndex: "createdAt",
      key: "createdAt",
      render: (val) => (
        <span className="text-[#94A3B8]">{formatDateLong(val)}</span>
      ),
    },
    { title: "CREATED BY", dataIndex: ["createdBy", "name"], key: "createdBy" },
  ];
}
