ALTER TYPE "Role" ADD VALUE 'RECEPTIONIST';
CREATE TABLE "GymPlan" (
  "id" UUID NOT NULL PRIMARY KEY,
  "organizationId" UUID NOT NULL,
  "name" TEXT NOT NULL,
  "priceCents" INTEGER NOT NULL,
  "durationDays" INTEGER NOT NULL,
  "isActive" BOOLEAN NOT NULL DEFAULT true
);
CREATE TABLE "Modality" (
  "id" UUID NOT NULL PRIMARY KEY,
  "organizationId" UUID NOT NULL,
  "name" TEXT NOT NULL,
  "isActive" BOOLEAN NOT NULL DEFAULT true
);
CREATE TABLE "GymContract" (
  "id" UUID NOT NULL PRIMARY KEY,
  "organizationId" UUID NOT NULL,
  "enrollmentId" UUID NOT NULL,
  "planId" UUID NOT NULL,
  "startsAt" TIMESTAMPTZ(3) NOT NULL,
  "endsAt" TIMESTAMPTZ(3) NOT NULL,
  "priceCents" INTEGER NOT NULL,
  "canceledAt" TIMESTAMPTZ(3)
);
CREATE TABLE "GymInvoice" (
  "id" UUID NOT NULL PRIMARY KEY,
  "organizationId" UUID NOT NULL,
  "enrollmentId" UUID NOT NULL,
  "contractId" UUID NOT NULL,
  "amountCents" INTEGER NOT NULL,
  "dueAt" TIMESTAMPTZ(3) NOT NULL,
  "paidAt" TIMESTAMPTZ(3),
  "paymentMethod" TEXT,
  "refundedAt" TIMESTAMPTZ(3)
);
CREATE TABLE "GymExpense" (
  "id" UUID NOT NULL PRIMARY KEY,
  "organizationId" UUID NOT NULL,
  "description" TEXT NOT NULL,
  "amountCents" INTEGER NOT NULL,
  "occurredAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE "AccessEvent" (
  "id" UUID NOT NULL PRIMARY KEY,
  "organizationId" UUID NOT NULL,
  "enrollmentId" UUID NOT NULL,
  "kind" TEXT NOT NULL,
  "allowed" BOOLEAN NOT NULL,
  "reason" TEXT,
  "occurredAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE "PhysicalAssessment" (
  "id" UUID NOT NULL PRIMARY KEY,
  "organizationId" UUID NOT NULL,
  "enrollmentId" UUID NOT NULL,
  "trainerId" UUID NOT NULL,
  "weightKg" DOUBLE PRECISION NOT NULL,
  "heightCm" DOUBLE PRECISION NOT NULL,
  "waistCm" DOUBLE PRECISION,
  "notes" TEXT,
  "assessedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE "GymClass" (
  "id" UUID NOT NULL PRIMARY KEY,
  "organizationId" UUID NOT NULL,
  "modalityId" UUID NOT NULL,
  "trainerId" UUID NOT NULL,
  "startsAt" TIMESTAMPTZ(3) NOT NULL,
  "capacity" INTEGER NOT NULL
);
CREATE TABLE "ClassBooking" (
  "id" UUID NOT NULL PRIMARY KEY,
  "organizationId" UUID NOT NULL,
  "classId" UUID NOT NULL,
  "enrollmentId" UUID NOT NULL,
  "attended" BOOLEAN NOT NULL DEFAULT false
);
CREATE TABLE "AuditEvent" (
  "id" UUID NOT NULL PRIMARY KEY,
  "organizationId" UUID NOT NULL,
  "actorId" UUID NOT NULL,
  "action" TEXT NOT NULL,
  "targetId" TEXT,
  "occurredAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX "GymPlan_organizationId_id_key" ON "GymPlan" ("organizationId", "id");
CREATE UNIQUE INDEX "GymPlan_organizationId_name_key" ON "GymPlan" ("organizationId", "name");
CREATE UNIQUE INDEX "Modality_organizationId_id_key" ON "Modality" ("organizationId", "id");
CREATE UNIQUE INDEX "Modality_organizationId_name_key" ON "Modality" ("organizationId", "name");
CREATE UNIQUE INDEX "GymContract_organizationId_id_key" ON "GymContract" ("organizationId", "id");
CREATE INDEX "GymContract_organizationId_enrollmentId_endsAt_idx" ON "GymContract" ("organizationId", "enrollmentId", "endsAt");
CREATE INDEX "GymInvoice_organizationId_enrollmentId_dueAt_idx" ON "GymInvoice" ("organizationId", "enrollmentId", "dueAt");
CREATE INDEX "GymExpense_organizationId_occurredAt_idx" ON "GymExpense" ("organizationId", "occurredAt");
CREATE INDEX "AccessEvent_organizationId_enrollmentId_occurredAt_idx" ON "AccessEvent" ("organizationId", "enrollmentId", "occurredAt");
CREATE INDEX "PhysicalAssessment_organizationId_enrollmentId_assessedAt_idx" ON "PhysicalAssessment" ("organizationId", "enrollmentId", "assessedAt");
CREATE UNIQUE INDEX "GymClass_organizationId_id_key" ON "GymClass" ("organizationId", "id");
CREATE INDEX "GymClass_organizationId_startsAt_idx" ON "GymClass" ("organizationId", "startsAt");
CREATE UNIQUE INDEX "ClassBooking_classId_enrollmentId_key" ON "ClassBooking" ("classId", "enrollmentId");
CREATE INDEX "ClassBooking_organizationId_enrollmentId_idx" ON "ClassBooking" ("organizationId", "enrollmentId");
CREATE INDEX "AuditEvent_organizationId_occurredAt_idx" ON "AuditEvent" ("organizationId", "occurredAt");
ALTER TABLE "GymPlan" ADD FOREIGN KEY ("organizationId") REFERENCES "organizations" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Modality" ADD FOREIGN KEY ("organizationId") REFERENCES "organizations" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "GymContract" ADD FOREIGN KEY ("organizationId") REFERENCES "organizations" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "GymContract" ADD FOREIGN KEY ("organizationId", "enrollmentId") REFERENCES "student_enrollments" ("organizationId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "GymContract" ADD FOREIGN KEY ("organizationId", "planId") REFERENCES "GymPlan" ("organizationId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "GymInvoice" ADD FOREIGN KEY ("organizationId") REFERENCES "organizations" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "GymInvoice" ADD FOREIGN KEY ("organizationId", "enrollmentId") REFERENCES "student_enrollments" ("organizationId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "GymInvoice" ADD FOREIGN KEY ("organizationId", "contractId") REFERENCES "GymContract" ("organizationId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "GymExpense" ADD FOREIGN KEY ("organizationId") REFERENCES "organizations" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "AccessEvent" ADD FOREIGN KEY ("organizationId") REFERENCES "organizations" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "AccessEvent" ADD FOREIGN KEY ("organizationId", "enrollmentId") REFERENCES "student_enrollments" ("organizationId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PhysicalAssessment" ADD FOREIGN KEY ("organizationId") REFERENCES "organizations" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PhysicalAssessment" ADD FOREIGN KEY ("organizationId", "enrollmentId") REFERENCES "student_enrollments" ("organizationId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PhysicalAssessment" ADD FOREIGN KEY ("organizationId", "trainerId") REFERENCES "memberships" ("organizationId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "GymClass" ADD FOREIGN KEY ("organizationId") REFERENCES "organizations" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "GymClass" ADD FOREIGN KEY ("organizationId", "modalityId") REFERENCES "Modality" ("organizationId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "GymClass" ADD FOREIGN KEY ("organizationId", "trainerId") REFERENCES "memberships" ("organizationId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ClassBooking" ADD FOREIGN KEY ("organizationId") REFERENCES "organizations" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ClassBooking" ADD FOREIGN KEY ("organizationId", "classId") REFERENCES "GymClass" ("organizationId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ClassBooking" ADD FOREIGN KEY ("organizationId", "enrollmentId") REFERENCES "student_enrollments" ("organizationId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "AuditEvent" ADD FOREIGN KEY ("organizationId") REFERENCES "organizations" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "AuditEvent" ADD FOREIGN KEY ("organizationId", "actorId") REFERENCES "memberships" ("organizationId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "GymPlan" ADD CONSTRAINT "gym_plan_price_duration_check" CHECK ("priceCents" >= 0 AND "durationDays" > 0);
ALTER TABLE "GymContract" ADD CONSTRAINT "gym_contract_dates_check" CHECK ("endsAt" > "startsAt" AND "priceCents" >= 0);
ALTER TABLE "GymInvoice" ADD CONSTRAINT "gym_invoice_amount_check" CHECK ("amountCents" >= 0 AND ("refundedAt" IS NULL OR "paidAt" IS NOT NULL));
ALTER TABLE "GymExpense" ADD CONSTRAINT "gym_expense_amount_check" CHECK ("amountCents" > 0);
ALTER TABLE "GymClass" ADD CONSTRAINT "gym_class_capacity_check" CHECK ("capacity" > 0);
ALTER TABLE "PhysicalAssessment" ADD CONSTRAINT "physical_assessment_values_check" CHECK ("weightKg" > 0 AND "heightCm" > 0 AND ("waistCm" IS NULL OR "waistCm" > 0));
ALTER TABLE "AccessEvent" ADD CONSTRAINT "access_kind_check" CHECK ("kind" IN ('IN','OUT'));
