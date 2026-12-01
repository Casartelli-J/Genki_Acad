-- CreateEnum
CREATE TYPE "OrganizationType" AS ENUM ('GYM', 'PERSONAL_TRAINER');

-- CreateEnum
CREATE TYPE "OrganizationStatus" AS ENUM ('ACTIVE', 'SUSPENDED', 'INACTIVE');

-- CreateEnum
CREATE TYPE "MembershipStatus" AS ENUM ('INVITED', 'ACTIVE', 'INACTIVE');

-- CreateEnum
CREATE TYPE "Role" AS ENUM ('OWNER', 'ADMIN', 'TRAINER', 'STUDENT');

-- CreateEnum
CREATE TYPE "EnrollmentStatus" AS ENUM ('ACTIVE', 'PAUSED', 'INACTIVE');

-- CreateEnum
CREATE TYPE "MuscleGroup" AS ENUM ('CHEST', 'BACK', 'SHOULDERS', 'BICEPS', 'TRICEPS', 'LEGS', 'CORE', 'FULL_BODY', 'OTHER');

-- CreateEnum
CREATE TYPE "TrackingType" AS ENUM ('REPS', 'TIME', 'DISTANCE');

-- CreateEnum
CREATE TYPE "WorkoutVersionStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "AssignmentStatus" AS ENUM ('ACTIVE', 'COMPLETED', 'CANCELED');

-- CreateEnum
CREATE TYPE "SessionStatus" AS ENUM ('IN_PROGRESS', 'COMPLETED', 'CANCELED');

-- CreateEnum
CREATE TYPE "ExerciseLogStatus" AS ENUM ('PENDING', 'COMPLETED', 'SKIPPED');

-- CreateEnum
CREATE TYPE "BillingInterval" AS ENUM ('MONTHLY', 'YEARLY');

-- CreateEnum
CREATE TYPE "SubscriptionStatus" AS ENUM ('TRIALING', 'ACTIVE', 'PAST_DUE', 'CANCELED', 'EXPIRED');

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "auth_sessions" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "refreshTokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,
    "revokedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "auth_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "organizations" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "type" "OrganizationType" NOT NULL,
    "status" "OrganizationStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "organizations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "memberships" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "status" "MembershipStatus" NOT NULL DEFAULT 'INVITED',
    "joinedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "memberships_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "membership_roles" (
    "membershipId" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "role" "Role" NOT NULL,

    CONSTRAINT "membership_roles_pkey" PRIMARY KEY ("membershipId","role")
);

-- CreateTable
CREATE TABLE "student_enrollments" (
    "id" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "membershipId" UUID NOT NULL,
    "birthDate" DATE,
    "objective" TEXT,
    "status" "EnrollmentStatus" NOT NULL DEFAULT 'ACTIVE',
    "enrolledAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "student_enrollments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "trainer_students" (
    "id" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "trainerMembershipId" UUID NOT NULL,
    "enrollmentId" UUID NOT NULL,
    "assignedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endedAt" TIMESTAMPTZ(3),

    CONSTRAINT "trainer_students_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "exercises" (
    "id" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "muscleGroup" "MuscleGroup" NOT NULL,
    "trackingType" "TrackingType" NOT NULL DEFAULT 'REPS',
    "videoUrl" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "exercises_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "workout_plans" (
    "id" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "createdById" UUID NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    "archivedAt" TIMESTAMPTZ(3),

    CONSTRAINT "workout_plans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "workout_plan_versions" (
    "id" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "workoutPlanId" UUID NOT NULL,
    "createdById" UUID NOT NULL,
    "version" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "status" "WorkoutVersionStatus" NOT NULL DEFAULT 'DRAFT',
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "publishedAt" TIMESTAMPTZ(3),

    CONSTRAINT "workout_plan_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "workout_days" (
    "id" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "versionId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "position" INTEGER NOT NULL,

    CONSTRAINT "workout_days_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "workout_exercises" (
    "id" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "workoutDayId" UUID NOT NULL,
    "exerciseId" UUID NOT NULL,
    "exerciseNameSnapshot" TEXT NOT NULL,
    "trackingTypeSnapshot" "TrackingType" NOT NULL,
    "position" INTEGER NOT NULL,
    "sets" INTEGER NOT NULL,
    "minReps" INTEGER,
    "maxReps" INTEGER,
    "targetLoadKg" DECIMAL(10,3),
    "durationSeconds" INTEGER,
    "targetDistanceMeters" DECIMAL(12,3),
    "restSeconds" INTEGER NOT NULL DEFAULT 0,
    "notes" TEXT,

    CONSTRAINT "workout_exercises_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "workout_assignments" (
    "id" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "enrollmentId" UUID NOT NULL,
    "versionId" UUID NOT NULL,
    "assignedById" UUID NOT NULL,
    "startDate" DATE NOT NULL,
    "endDate" DATE,
    "status" "AssignmentStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "workout_assignments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "workout_sessions" (
    "id" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "assignmentId" UUID NOT NULL,
    "versionId" UUID NOT NULL,
    "workoutDayId" UUID NOT NULL,
    "startedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finishedAt" TIMESTAMPTZ(3),
    "status" "SessionStatus" NOT NULL DEFAULT 'IN_PROGRESS',
    "notes" TEXT,

    CONSTRAINT "workout_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "exercise_logs" (
    "id" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "sessionId" UUID NOT NULL,
    "workoutDayId" UUID NOT NULL,
    "workoutExerciseId" UUID NOT NULL,
    "status" "ExerciseLogStatus" NOT NULL DEFAULT 'PENDING',
    "notes" TEXT,

    CONSTRAINT "exercise_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "set_logs" (
    "id" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "exerciseLogId" UUID NOT NULL,
    "setNumber" INTEGER NOT NULL,
    "repetitions" INTEGER,
    "loadKg" DECIMAL(10,3),
    "durationSeconds" INTEGER,
    "distanceMeters" DECIMAL(12,3),
    "completed" BOOLEAN NOT NULL DEFAULT false,
    "recordedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "set_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "subscription_plans" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "priceCents" INTEGER NOT NULL,
    "currency" CHAR(3) NOT NULL DEFAULT 'BRL',
    "billingInterval" "BillingInterval" NOT NULL,
    "maxStudents" INTEGER NOT NULL,
    "maxTrainers" INTEGER NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "subscription_plans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "subscriptions" (
    "id" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "planId" UUID NOT NULL,
    "providerSubscriptionId" TEXT,
    "status" "SubscriptionStatus" NOT NULL DEFAULT 'TRIALING',
    "startedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "currentPeriodEnd" TIMESTAMPTZ(3) NOT NULL,
    "canceledAt" TIMESTAMPTZ(3),

    CONSTRAINT "subscriptions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "auth_sessions_refreshTokenHash_key" ON "auth_sessions"("refreshTokenHash");

-- CreateIndex
CREATE INDEX "auth_sessions_userId_idx" ON "auth_sessions"("userId");

-- CreateIndex
CREATE INDEX "auth_sessions_expiresAt_idx" ON "auth_sessions"("expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "organizations_slug_key" ON "organizations"("slug");

-- CreateIndex
CREATE INDEX "memberships_organizationId_status_idx" ON "memberships"("organizationId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "memberships_userId_organizationId_key" ON "memberships"("userId", "organizationId");

-- CreateIndex
CREATE UNIQUE INDEX "memberships_organizationId_id_key" ON "memberships"("organizationId", "id");

-- CreateIndex
CREATE INDEX "membership_roles_organizationId_role_idx" ON "membership_roles"("organizationId", "role");

-- CreateIndex
CREATE UNIQUE INDEX "student_enrollments_membershipId_key" ON "student_enrollments"("membershipId");

-- CreateIndex
CREATE INDEX "student_enrollments_organizationId_status_idx" ON "student_enrollments"("organizationId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "student_enrollments_organizationId_membershipId_key" ON "student_enrollments"("organizationId", "membershipId");

-- CreateIndex
CREATE UNIQUE INDEX "student_enrollments_organizationId_id_key" ON "student_enrollments"("organizationId", "id");

-- CreateIndex
CREATE INDEX "trainer_students_organizationId_trainerMembershipId_endedAt_idx" ON "trainer_students"("organizationId", "trainerMembershipId", "endedAt");

-- CreateIndex
CREATE INDEX "trainer_students_organizationId_enrollmentId_endedAt_idx" ON "trainer_students"("organizationId", "enrollmentId", "endedAt");

-- CreateIndex
CREATE INDEX "exercises_organizationId_isActive_name_idx" ON "exercises"("organizationId", "isActive", "name");

-- CreateIndex
CREATE UNIQUE INDEX "exercises_organizationId_id_key" ON "exercises"("organizationId", "id");

-- CreateIndex
CREATE INDEX "workout_plans_organizationId_createdById_idx" ON "workout_plans"("organizationId", "createdById");

-- CreateIndex
CREATE UNIQUE INDEX "workout_plans_organizationId_id_key" ON "workout_plans"("organizationId", "id");

-- CreateIndex
CREATE INDEX "workout_plan_versions_organizationId_createdById_idx" ON "workout_plan_versions"("organizationId", "createdById");

-- CreateIndex
CREATE UNIQUE INDEX "workout_plan_versions_organizationId_id_key" ON "workout_plan_versions"("organizationId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "workout_plan_versions_workoutPlanId_version_key" ON "workout_plan_versions"("workoutPlanId", "version");

-- CreateIndex
CREATE UNIQUE INDEX "workout_days_organizationId_id_key" ON "workout_days"("organizationId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "workout_days_organizationId_versionId_id_key" ON "workout_days"("organizationId", "versionId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "workout_days_versionId_position_key" ON "workout_days"("versionId", "position");

-- CreateIndex
CREATE INDEX "workout_exercises_organizationId_exerciseId_idx" ON "workout_exercises"("organizationId", "exerciseId");

-- CreateIndex
CREATE UNIQUE INDEX "workout_exercises_organizationId_workoutDayId_id_key" ON "workout_exercises"("organizationId", "workoutDayId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "workout_exercises_workoutDayId_position_key" ON "workout_exercises"("workoutDayId", "position");

-- CreateIndex
CREATE INDEX "workout_assignments_organizationId_enrollmentId_status_idx" ON "workout_assignments"("organizationId", "enrollmentId", "status");

-- CreateIndex
CREATE INDEX "workout_assignments_organizationId_versionId_idx" ON "workout_assignments"("organizationId", "versionId");

-- CreateIndex
CREATE INDEX "workout_assignments_organizationId_assignedById_idx" ON "workout_assignments"("organizationId", "assignedById");

-- CreateIndex
CREATE UNIQUE INDEX "workout_assignments_organizationId_versionId_id_key" ON "workout_assignments"("organizationId", "versionId", "id");

-- CreateIndex
CREATE INDEX "workout_sessions_organizationId_assignmentId_startedAt_idx" ON "workout_sessions"("organizationId", "assignmentId", "startedAt");

-- CreateIndex
CREATE INDEX "workout_sessions_organizationId_versionId_workoutDayId_idx" ON "workout_sessions"("organizationId", "versionId", "workoutDayId");

-- CreateIndex
CREATE UNIQUE INDEX "workout_sessions_organizationId_workoutDayId_id_key" ON "workout_sessions"("organizationId", "workoutDayId", "id");

-- CreateIndex
CREATE INDEX "exercise_logs_organizationId_workoutDayId_workoutExerciseId_idx" ON "exercise_logs"("organizationId", "workoutDayId", "workoutExerciseId");

-- CreateIndex
CREATE UNIQUE INDEX "exercise_logs_organizationId_id_key" ON "exercise_logs"("organizationId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "exercise_logs_sessionId_workoutExerciseId_key" ON "exercise_logs"("sessionId", "workoutExerciseId");

-- CreateIndex
CREATE INDEX "set_logs_organizationId_exerciseLogId_idx" ON "set_logs"("organizationId", "exerciseLogId");

-- CreateIndex
CREATE UNIQUE INDEX "set_logs_exerciseLogId_setNumber_key" ON "set_logs"("exerciseLogId", "setNumber");

-- CreateIndex
CREATE UNIQUE INDEX "subscriptions_providerSubscriptionId_key" ON "subscriptions"("providerSubscriptionId");

-- CreateIndex
CREATE INDEX "subscriptions_organizationId_status_idx" ON "subscriptions"("organizationId", "status");

-- CreateIndex
CREATE INDEX "subscriptions_planId_idx" ON "subscriptions"("planId");

-- AddForeignKey
ALTER TABLE "auth_sessions" ADD CONSTRAINT "auth_sessions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "memberships" ADD CONSTRAINT "memberships_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "memberships" ADD CONSTRAINT "memberships_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "membership_roles" ADD CONSTRAINT "membership_roles_organizationId_membershipId_fkey" FOREIGN KEY ("organizationId", "membershipId") REFERENCES "memberships"("organizationId", "id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "membership_roles" ADD CONSTRAINT "membership_roles_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "student_enrollments" ADD CONSTRAINT "student_enrollments_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "student_enrollments" ADD CONSTRAINT "student_enrollments_organizationId_membershipId_fkey" FOREIGN KEY ("organizationId", "membershipId") REFERENCES "memberships"("organizationId", "id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "trainer_students" ADD CONSTRAINT "trainer_students_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "trainer_students" ADD CONSTRAINT "trainer_students_organizationId_trainerMembershipId_fkey" FOREIGN KEY ("organizationId", "trainerMembershipId") REFERENCES "memberships"("organizationId", "id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "trainer_students" ADD CONSTRAINT "trainer_students_organizationId_enrollmentId_fkey" FOREIGN KEY ("organizationId", "enrollmentId") REFERENCES "student_enrollments"("organizationId", "id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "exercises" ADD CONSTRAINT "exercises_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "workout_plans" ADD CONSTRAINT "workout_plans_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "workout_plans" ADD CONSTRAINT "workout_plans_organizationId_createdById_fkey" FOREIGN KEY ("organizationId", "createdById") REFERENCES "memberships"("organizationId", "id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "workout_plan_versions" ADD CONSTRAINT "workout_plan_versions_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "workout_plan_versions" ADD CONSTRAINT "workout_plan_versions_organizationId_workoutPlanId_fkey" FOREIGN KEY ("organizationId", "workoutPlanId") REFERENCES "workout_plans"("organizationId", "id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "workout_plan_versions" ADD CONSTRAINT "workout_plan_versions_organizationId_createdById_fkey" FOREIGN KEY ("organizationId", "createdById") REFERENCES "memberships"("organizationId", "id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "workout_days" ADD CONSTRAINT "workout_days_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "workout_days" ADD CONSTRAINT "workout_days_organizationId_versionId_fkey" FOREIGN KEY ("organizationId", "versionId") REFERENCES "workout_plan_versions"("organizationId", "id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "workout_exercises" ADD CONSTRAINT "workout_exercises_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "workout_exercises" ADD CONSTRAINT "workout_exercises_organizationId_workoutDayId_fkey" FOREIGN KEY ("organizationId", "workoutDayId") REFERENCES "workout_days"("organizationId", "id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "workout_exercises" ADD CONSTRAINT "workout_exercises_organizationId_exerciseId_fkey" FOREIGN KEY ("organizationId", "exerciseId") REFERENCES "exercises"("organizationId", "id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "workout_assignments" ADD CONSTRAINT "workout_assignments_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "workout_assignments" ADD CONSTRAINT "workout_assignments_organizationId_enrollmentId_fkey" FOREIGN KEY ("organizationId", "enrollmentId") REFERENCES "student_enrollments"("organizationId", "id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "workout_assignments" ADD CONSTRAINT "workout_assignments_organizationId_versionId_fkey" FOREIGN KEY ("organizationId", "versionId") REFERENCES "workout_plan_versions"("organizationId", "id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "workout_assignments" ADD CONSTRAINT "workout_assignments_organizationId_assignedById_fkey" FOREIGN KEY ("organizationId", "assignedById") REFERENCES "memberships"("organizationId", "id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "workout_sessions" ADD CONSTRAINT "workout_sessions_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "workout_sessions" ADD CONSTRAINT "workout_sessions_organizationId_versionId_assignmentId_fkey" FOREIGN KEY ("organizationId", "versionId", "assignmentId") REFERENCES "workout_assignments"("organizationId", "versionId", "id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "workout_sessions" ADD CONSTRAINT "workout_sessions_organizationId_versionId_workoutDayId_fkey" FOREIGN KEY ("organizationId", "versionId", "workoutDayId") REFERENCES "workout_days"("organizationId", "versionId", "id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "exercise_logs" ADD CONSTRAINT "exercise_logs_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "exercise_logs" ADD CONSTRAINT "exercise_logs_organizationId_workoutDayId_sessionId_fkey" FOREIGN KEY ("organizationId", "workoutDayId", "sessionId") REFERENCES "workout_sessions"("organizationId", "workoutDayId", "id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "exercise_logs" ADD CONSTRAINT "exercise_logs_organizationId_workoutDayId_workoutExerciseI_fkey" FOREIGN KEY ("organizationId", "workoutDayId", "workoutExerciseId") REFERENCES "workout_exercises"("organizationId", "workoutDayId", "id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "set_logs" ADD CONSTRAINT "set_logs_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "set_logs" ADD CONSTRAINT "set_logs_organizationId_exerciseLogId_fkey" FOREIGN KEY ("organizationId", "exerciseLogId") REFERENCES "exercise_logs"("organizationId", "id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_planId_fkey" FOREIGN KEY ("planId") REFERENCES "subscription_plans"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;
-- Acrescente ao final da primeira migration gerada, ANTES de aplica-la.
-- Estas constraints complementam o schema Prisma.
CREATE UNIQUE INDEX "trainer_students_active_unique"
  ON "trainer_students" ("organizationId", "trainerMembershipId", "enrollmentId")
  WHERE "endedAt" IS NULL;

CREATE UNIQUE INDEX "subscriptions_current_unique"
  ON "subscriptions" ("organizationId")
  WHERE "status" IN ('TRIALING', 'ACTIVE', 'PAST_DUE');

ALTER TABLE "users" ADD CONSTRAINT "users_email_normalized"
  CHECK ("email" = lower(btrim("email")) AND length("email") > 0);
ALTER TABLE "auth_sessions" ADD CONSTRAINT "auth_sessions_dates"
  CHECK ("expiresAt" > "createdAt" AND ("revokedAt" IS NULL OR "revokedAt" >= "createdAt"));
ALTER TABLE "trainer_students" ADD CONSTRAINT "trainer_students_dates"
  CHECK ("endedAt" IS NULL OR "endedAt" >= "assignedAt");
ALTER TABLE "workout_plan_versions" ADD CONSTRAINT "workout_versions_positive"
  CHECK ("version" > 0 AND ("status" <> 'PUBLISHED' OR "publishedAt" IS NOT NULL));
ALTER TABLE "workout_days" ADD CONSTRAINT "workout_days_position_positive"
  CHECK ("position" > 0);
ALTER TABLE "workout_exercises" ADD CONSTRAINT "workout_exercises_values"
  CHECK ("position" > 0 AND "sets" > 0 AND "restSeconds" >= 0
    AND ("minReps" IS NULL OR "minReps" > 0)
    AND ("maxReps" IS NULL OR "maxReps" >= COALESCE("minReps", 1))
    AND ("targetLoadKg" IS NULL OR "targetLoadKg" >= 0)
    AND ("durationSeconds" IS NULL OR "durationSeconds" > 0)
    AND ("targetDistanceMeters" IS NULL OR "targetDistanceMeters" > 0)
    AND ("trackingTypeSnapshot" <> 'REPS' OR "minReps" IS NOT NULL)
    AND ("trackingTypeSnapshot" <> 'TIME' OR "durationSeconds" IS NOT NULL)
    AND ("trackingTypeSnapshot" <> 'DISTANCE' OR "targetDistanceMeters" IS NOT NULL));
ALTER TABLE "workout_assignments" ADD CONSTRAINT "workout_assignments_dates"
  CHECK ("endDate" IS NULL OR "endDate" >= "startDate");
ALTER TABLE "workout_sessions" ADD CONSTRAINT "workout_sessions_dates"
  CHECK (("finishedAt" IS NULL OR "finishedAt" >= "startedAt")
    AND ("status" <> 'COMPLETED' OR "finishedAt" IS NOT NULL));
ALTER TABLE "set_logs" ADD CONSTRAINT "set_logs_values"
  CHECK ("setNumber" > 0
    AND ("repetitions" IS NULL OR "repetitions" >= 0)
    AND ("loadKg" IS NULL OR "loadKg" >= 0)
    AND ("durationSeconds" IS NULL OR "durationSeconds" >= 0)
    AND ("distanceMeters" IS NULL OR "distanceMeters" >= 0));
ALTER TABLE "subscription_plans" ADD CONSTRAINT "subscription_plans_values"
  CHECK ("priceCents" >= 0 AND "maxStudents" >= 0 AND "maxTrainers" >= 0);
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_dates"
  CHECK ("currentPeriodEnd" >= "startedAt" AND ("canceledAt" IS NULL OR "canceledAt" >= "startedAt"));
