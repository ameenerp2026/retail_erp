-- CreateEnum
CREATE TYPE "organization"."AccountingYearGenerationStatus" AS ENUM ('PROCESSING', 'COMPLETED', 'FAILED');

-- CreateTable
CREATE TABLE "organization"."AccountingYearGenerationJob" (
    "id" TEXT NOT NULL,
    "totalPeriods" INTEGER NOT NULL,
    "completedPeriods" INTEGER NOT NULL DEFAULT 0,
    "status" "organization"."AccountingYearGenerationStatus" NOT NULL DEFAULT 'PROCESSING',
    "errorMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AccountingYearGenerationJob_pkey" PRIMARY KEY ("id")
);
