import assert from "node:assert/strict";
import { serviceRequestSchema } from "./requests-schema";

const minimumRequest = {
  fullName: "Jordan Example",
  phone: "+254 700 123 456",
  divisionId: "food-safety",
  divisionName: "Food Industry & Value Addition Solutions",
  serviceId: "food-audit",
  serviceName: "Food safety audit",
  description: "I need help preparing for a food safety audit.",
};

assert.equal(serviceRequestSchema.safeParse(minimumRequest).success, true);
assert.equal(serviceRequestSchema.safeParse({ ...minimumRequest, email: "" }).success, true);
assert.equal(serviceRequestSchema.safeParse({ ...minimumRequest, email: "not-an-email" }).success, false);
assert.equal(serviceRequestSchema.safeParse({ ...minimumRequest, phone: "123456" }).success, false);
assert.equal(serviceRequestSchema.safeParse({ ...minimumRequest, description: "Help" }).success, false);

for (const requiredField of ["fullName", "phone", "divisionId", "divisionName", "serviceId", "serviceName", "description"] as const) {
  const incompleteRequest = { ...minimumRequest };
  delete incompleteRequest[requiredField];
  assert.equal(serviceRequestSchema.safeParse(incompleteRequest).success, false);
}