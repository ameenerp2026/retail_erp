-- AlterTable
ALTER TABLE "organization"."OrganizationGroup" ADD COLUMN     "addressLine1" TEXT,
ADD COLUMN     "addressLine2" TEXT,
ADD COLUMN     "city" TEXT,
ADD COLUMN     "financialYearStartMonth" INTEGER NOT NULL DEFAULT 4,
ADD COLUMN     "planName" TEXT,
ADD COLUMN     "storeLimit" INTEGER,
ADD COLUMN     "tradeName" TEXT;

-- AlterTable
ALTER TABLE "AuditLog" ADD COLUMN     "changes" JSONB,
ADD COLUMN     "entityId" INTEGER,
ADD COLUMN     "entityType" TEXT,
ADD COLUMN     "organizationGroupId" INTEGER;

-- CreateTable
CREATE TABLE "organization"."OrganizationLogo" (
    "organizationGroupId" INTEGER NOT NULL,
    "contentType" TEXT NOT NULL,
    "data" BYTEA NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OrganizationLogo_pkey" PRIMARY KEY ("organizationGroupId")
);

-- CreateIndex
CREATE INDEX "AuditLog_organizationGroupId_entityType_entityId_createdAt_idx" ON "AuditLog"("organizationGroupId", "entityType", "entityId", "createdAt");

-- AddForeignKey
ALTER TABLE "organization"."OrganizationLogo" ADD CONSTRAINT "OrganizationLogo_organizationGroupId_fkey" FOREIGN KEY ("organizationGroupId") REFERENCES "organization"."OrganizationGroup"("id") ON DELETE CASCADE ON UPDATE CASCADE;

