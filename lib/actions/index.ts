"use server";

import { db } from "@/lib/db";
import * as schemas from "@/lib/schemas";
import * as master from "@/lib/services/master";
import * as proofs from "@/lib/services/proofs";
import * as sales from "@/lib/services/sales";
import { runAction } from "./run";

export async function saveProduct(input: unknown) {
  return runAction({ schema: schemas.productSchema, input, adminOnly: true }, (v) => master.saveProduct(db, v));
}
export async function deleteProduct(input: unknown) {
  return runAction({ schema: schemas.idSchema, input, adminOnly: true }, (v) => master.deleteProduct(db, v.id));
}
export async function adjustStock(input: unknown) {
  return runAction({ schema: schemas.stockSchema, input, adminOnly: true }, (v) => master.adjustStock(db, v));
}
export async function saveCustomer(input: unknown) {
  return runAction({ schema: schemas.customerSchema, input }, (v) => master.saveCustomer(db, v));
}
export async function deleteCustomer(input: unknown) {
  return runAction({ schema: schemas.idSchema, input }, (v) => master.deleteCustomer(db, v.id));
}
export async function saveUser(input: unknown) {
  return runAction({ schema: schemas.userSchema, input, adminOnly: true }, (v, user) => master.saveUser(db, user, v));
}
export async function createSale(input: unknown) {
  return runAction({ schema: schemas.saleSchema, input }, (v, user) => sales.createSale(db, user, v));
}
export async function addPayment(input: unknown) {
  return runAction({ schema: schemas.paymentSchema, input }, (v, user) => sales.addPayment(db, user, v));
}
export async function saveProof(input: unknown) {
  return runAction({ schema: schemas.proofSchema, input }, (v, user) => proofs.saveProof(db, user, v));
}
export async function cancelSale(input: unknown) {
  return runAction({ schema: schemas.idSchema, input, adminOnly: true }, (v, user) => sales.cancelSale(db, user, v.id));
}
