-- CreateTable
CREATE TABLE "inventory"."AttributeDefinition" (
    "id" SERIAL NOT NULL,
    "slot" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "createdById" INTEGER NOT NULL,
    "updatedById" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AttributeDefinition_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "inventory"."AttributeValue" (
    "id" SERIAL NOT NULL,
    "attributeDefinitionId" INTEGER NOT NULL,
    "value" TEXT NOT NULL,
    "createdById" INTEGER NOT NULL,
    "updatedById" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AttributeValue_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "AttributeDefinition_slot_key" ON "inventory"."AttributeDefinition"("slot");

-- CreateIndex
CREATE UNIQUE INDEX "AttributeDefinition_name_key" ON "inventory"."AttributeDefinition"("name");

-- CreateIndex
CREATE INDEX "AttributeValue_attributeDefinitionId_idx" ON "inventory"."AttributeValue"("attributeDefinitionId");

-- CreateIndex
CREATE UNIQUE INDEX "AttributeValue_attributeDefinitionId_value_key" ON "inventory"."AttributeValue"("attributeDefinitionId", "value");

-- AddForeignKey
ALTER TABLE "inventory"."AttributeValue" ADD CONSTRAINT "AttributeValue_attributeDefinitionId_fkey" FOREIGN KEY ("attributeDefinitionId") REFERENCES "inventory"."AttributeDefinition"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
