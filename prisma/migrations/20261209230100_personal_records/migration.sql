CREATE TABLE "PersonalCredential" (
 "membershipId" UUID PRIMARY KEY, "organizationId" UUID NOT NULL,
 "number" TEXT NOT NULL, "issuer" TEXT NOT NULL, "validUntil" DATE NOT NULL,
 "status" TEXT NOT NULL DEFAULT 'PENDING', "phone" TEXT,
 "startedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT "PersonalCredential_membership_fkey" FOREIGN KEY ("organizationId", "membershipId") REFERENCES "memberships"("organizationId", "id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "PersonalCredential_organizationId_number_key" ON "PersonalCredential"("organizationId", "number");
CREATE UNIQUE INDEX "PersonalCredential_organizationId_membershipId_key" ON "PersonalCredential"("organizationId", "membershipId");
CREATE TABLE "PersonalCharge" (
 "id" UUID PRIMARY KEY, "organizationId" UUID NOT NULL, "membershipId" UUID NOT NULL,
 "month" TEXT NOT NULL, "activeStudents" INTEGER NOT NULL, "amountCents" INTEGER NOT NULL,
 "paidAt" TIMESTAMPTZ(3),
 CONSTRAINT "PersonalCharge_membership_fkey" FOREIGN KEY ("organizationId", "membershipId") REFERENCES "memberships"("organizationId", "id") ON DELETE RESTRICT ON UPDATE CASCADE,
 CONSTRAINT "PersonalCharge_values_check" CHECK ("activeStudents" >= 0 AND "amountCents" >= 0)
);
CREATE UNIQUE INDEX "PersonalCharge_membershipId_month_key" ON "PersonalCharge"("membershipId", "month");
CREATE INDEX "PersonalCharge_organizationId_month_idx" ON "PersonalCharge"("organizationId", "month");
