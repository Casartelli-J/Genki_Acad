import {
  Body,
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Query,
  UseGuards,
} from "@nestjs/common";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { TenantGuard } from "../../common/guards/tenant.guard";
import { CurrentTenant } from "../../common/decorators/current-tenant.decorator";
import type { TenantContext } from "../memberships/types/tenant-context.types";
import { GymService } from "./gym.service";
type Payload = Record<string, unknown>;
// Cada método do serviço valida o perfil e o escopo dos registros.
@Controller("organizations/:organizationId/gym")
@UseGuards(JwtAuthGuard, TenantGuard)
export class GymController {
  constructor(private readonly gym: GymService) {}
  @Get("personal/me") myPersonal(@CurrentTenant() t: TenantContext) { return this.gym.myPersonal(t); }
  @Get("personals") personals(@CurrentTenant() t: TenantContext) { return this.gym.personals(t); }
  @Post("personals") registerPersonal(@CurrentTenant() t: TenantContext, @Body() b: Payload) { return this.gym.registerPersonal(t,b); }
  @Patch("personals/:id/credential") personalCredential(@CurrentTenant() t: TenantContext,@Param("id") id: string,@Body() b: Payload) { return this.gym.updatePersonalCredential(t,id,b); }
  @Post("personals/:id/charge") personalCharge(@CurrentTenant() t: TenantContext,@Param("id") id: string) { return this.gym.chargePersonal(t,id); }
  @Post("personal-charges/:id/pay") personalPay(@CurrentTenant() t: TenantContext,@Param("id") id: string) { return this.gym.payPersonal(t,id); }
  @Post("students") registerStudent(
    @CurrentTenant() t: TenantContext,
    @Body() b: Payload,
  ) {
    return this.gym.registerStudent(t, b);
  }
  @Get("contract-stats") contractStats(@CurrentTenant() t: TenantContext) {
    return this.gym.contractStats(t);
  }
  @Get("plans") plans(@CurrentTenant() t: TenantContext) {
    return this.gym.plans(t);
  }
  @Post("plans") plan(@CurrentTenant() t: TenantContext, @Body() b: Payload) {
    return this.gym.savePlan(t, b);
  }
  @Patch("plans/:id") updatePlan(
    @CurrentTenant() t: TenantContext,
    @Param("id") id: string,
    @Body() b: Payload,
  ) {
    return this.gym.savePlan(t, b, id);
  }
  @Get("modalities") modalities(@CurrentTenant() t: TenantContext) {
    return this.gym.modalities(t);
  }
  @Post("modalities") modality(
    @CurrentTenant() t: TenantContext,
    @Body() b: Payload,
  ) {
    return this.gym.saveModality(t, b);
  }
  @Patch("modalities/:id") updateModality(
    @CurrentTenant() t: TenantContext,
    @Param("id") id: string,
    @Body() b: Payload,
  ) {
    return this.gym.saveModality(t, b, id);
  }
  @Get("contracts") contracts(
    @CurrentTenant() t: TenantContext,
    @Query("enrollmentId") id?: string,
  ) {
    return this.gym.contracts(t, id);
  }
  @Post("contracts") contract(
    @CurrentTenant() t: TenantContext,
    @Body() b: Payload,
  ) {
    return this.gym.contract(t, b);
  }
  @Post("invoices/:id/pay") pay(
    @CurrentTenant() t: TenantContext,
    @Param("id") id: string,
    @Body() b: Payload,
  ) {
    return this.gym.pay(t, id, b);
  }
  @Post("invoices/:id/refund") refund(
    @CurrentTenant() t: TenantContext,
    @Param("id") id: string,
  ) {
    return this.gym.refund(t, id);
  }
  @Get("finance") finance(@CurrentTenant() t: TenantContext) {
    return this.gym.finance(t);
  }
  @Post("expenses") expense(
    @CurrentTenant() t: TenantContext,
    @Body() b: Payload,
  ) {
    return this.gym.expense(t, b);
  }
  @Get("access") access(
    @CurrentTenant() t: TenantContext,
    @Query("enrollmentId") id?: string,
  ) {
    return this.gym.access(t, id);
  }
  @Post("access") check(@CurrentTenant() t: TenantContext, @Body() b: Payload) {
    return this.gym.check(t, b);
  }
  @Get("assessments") assessments(
    @CurrentTenant() t: TenantContext,
    @Query("enrollmentId") id?: string,
  ) {
    return this.gym.assessments(t, id);
  }
  @Post("assessments") assess(
    @CurrentTenant() t: TenantContext,
    @Body() b: Payload,
  ) {
    return this.gym.assess(t, b);
  }
  @Get("classes") classes(@CurrentTenant() t: TenantContext) {
    return this.gym.classes(t);
  }
  @Post("classes") createClass(
    @CurrentTenant() t: TenantContext,
    @Body() b: Payload,
  ) {
    return this.gym.createClass(t, b);
  }
  @Post("classes/:id/book") book(
    @CurrentTenant() t: TenantContext,
    @Param("id") id: string,
    @Body() b: Payload,
  ) {
    return this.gym.book(t, id, b);
  }
  @Post("classes/:id/cancel") cancel(
    @CurrentTenant() t: TenantContext,
    @Param("id") id: string,
    @Body() b: Payload,
  ) {
    return this.gym.book(t, id, b, true);
  }
  @Patch("bookings/:id") attendance(
    @CurrentTenant() t: TenantContext,
    @Param("id") id: string,
    @Body() b: Payload,
  ) {
    return this.gym.attendance(t, id, b);
  }
  @Get("audit") audit(@CurrentTenant() t: TenantContext) {
    return this.gym.audit(t);
  }
  @Patch("employees/:id") employee(
    @CurrentTenant() t: TenantContext,
    @Param("id") id: string,
    @Body() b: Payload,
  ) {
    return this.gym.employeeStatus(t, id, b);
  }
  @Patch("profile") profile(
    @CurrentTenant() t: TenantContext,
    @Body() b: Payload,
  ) {
    return this.gym.profile(t, b);
  }
  @Post("password") password(
    @CurrentTenant() t: TenantContext,
    @Body() b: Payload,
  ) {
    return this.gym.password(t, b);
  }
  @Post("versions/:id/days") day(
    @CurrentTenant() t: TenantContext,
    @Param("id") id: string,
    @Body() b: Payload,
  ) {
    return this.gym.addDay(t, id, b);
  }
  @Post("versions/:id/days/:day/exercises") exercise(
    @CurrentTenant() t: TenantContext,
    @Param("id") id: string,
    @Param("day") day: string,
    @Body() b: Payload,
  ) {
    return this.gym.addExercise(t, id, day, b);
  }
  @Delete("versions/:id/days/:day/exercises/:exercise") remove(
    @CurrentTenant() t: TenantContext,
    @Param("id") id: string,
    @Param("day") day: string,
    @Param("exercise") exercise: string,
  ) {
    return this.gym.removeExercise(t, id, day, exercise);
  }
  @Post("versions/:id/publish") publish(
    @CurrentTenant() t: TenantContext,
    @Param("id") id: string,
  ) {
    return this.gym.publish(t, id);
  }
  @Post("versions/:id/assign") assign(
    @CurrentTenant() t: TenantContext,
    @Param("id") id: string,
    @Body() b: Payload,
  ) {
    return this.gym.assign(t, id, b);
  }
  @Get("assignments") assignments(
    @CurrentTenant() t: TenantContext,
    @Query("enrollmentId") id?: string,
  ) {
    return this.gym.assignments(t, id);
  }
  @Post("assignments/:id/execute") execute(
    @CurrentTenant() t: TenantContext,
    @Param("id") id: string,
    @Body() b: Payload,
  ) {
    return this.gym.execute(t, id, b);
  }
}
