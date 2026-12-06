"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Receipt, Printer } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Modal } from "@/components/ui/Modal";

interface Payment {
  id: number;
  member_id: number;
  member_code: string;
  full_name: string;
  plan_name: string | null;
  amount_cents: number;
  payment_method: string;
  status: string;
  reference_code: string;
  paid_at: string;
}

interface Member {
  id: number;
  member_code: string;
  full_name: string;
}

interface Plan {
  id: number;
  name: string;
  price_cents: number;
}

export default function PaymentsPage() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [receiptPayment, setReceiptPayment] = useState<Payment | null>(null);

  const [memberId, setMemberId] = useState(0);
  const [planId, setPlanId] = useState(0);
  const [amountRupees, setAmountRupees] = useState(1499);
  const [method, setMethod] = useState<"upi" | "card" | "cash" | "bank_transfer">("upi");
  const [payStatus, setPayStatus] = useState<"paid" | "pending">("paid");

  async function loadAll() {
    const [pRes, mRes, plRes] = await Promise.all([
      fetch("/api/payments"),
      fetch("/api/members"),
      fetch("/api/plans"),
    ]);
    const pJson = await pRes.json();
    const mJson = await mRes.json();
    const plJson = await plRes.json();
    setPayments(pJson.payments || []);
    const mList = mJson.members || [];
    const plList = plJson.plans || [];
    setMembers(mList);
    setPlans(plList);
    if (mList.length > 0 && memberId === 0) setMemberId(mList[0].id);
    if (plList.length > 0 && planId === 0) {
      setPlanId(plList[0].id);
      setAmountRupees(Math.round(plList[0].price_cents / 100));
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleRecord(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/payments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        member_id: memberId,
        plan_id: planId,
        amount_rupees: amountRupees,
        payment_method: method,
        status: payStatus,
        renew_membership: true,
      }),
    });
    if (res.ok) {
      setShowModal(false);
      setPayStatus("paid");
      loadAll();
    }
  }

  async function updatePaymentStatus(id: number, action: "settle" | "refund" | "cancel") {
    const res = await fetch("/api/payments", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, action }),
    });
    if (res.ok) loadAll();
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Payments & Renewals"
        description="Transaction ledger, plan renewals, and printable member receipts."
        actions={
          <button
            onClick={() => setShowModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[var(--acc)] hover:brightness-105 text-[var(--acc-fg)] font-semibold text-xs cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Record Payment
          </button>
        }
      />

      <div className="rounded-lg glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="bg-[#0F1116] border-b border-[var(--line)] text-[11px] uppercase text-[var(--mut)]">
              <tr>
                <th className="px-4 py-2.5">Reference</th>
                <th className="px-4 py-2.5">Member</th>
                <th className="px-4 py-2.5">Plan</th>
                <th className="px-4 py-2.5">Method</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5">Amount</th>
                <th className="px-4 py-2.5">Date</th>
                <th className="px-4 py-2.5 text-right">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1F222A]">
              {payments.map((pay) => (
                <tr key={pay.id} className="hover:bg-[#151820]">
                  <td className="px-4 py-2.5 font-mono text-xs text-[var(--mut)]">
                    {pay.reference_code}
                  </td>
                  <td className="px-4 py-2.5">
                    <Link
                      href={`/dashboard/members/${pay.member_id}`}
                      className="font-medium text-[var(--fg)] hover:text-[var(--acc)]"
                    >
                      {pay.full_name}
                    </Link>
                    <p className="text-[11px] font-mono text-[var(--mut)]">{pay.member_code}</p>
                  </td>
                  <td className="px-4 py-2.5 text-zinc-300">{pay.plan_name || "—"}</td>
                  <td className="px-4 py-2.5 uppercase text-[11px] font-mono text-[var(--mut)]">
                    {pay.payment_method}
                  </td>
                  <td className="px-4 py-2.5">
                    <StatusBadge status={pay.status} />
                  </td>
                  <td className="px-4 py-2.5 font-mono font-medium text-[var(--acc)] tabular-nums">
                    ₹{Math.round(pay.amount_cents / 100).toLocaleString("en-IN")}
                  </td>
                  <td className="px-4 py-2.5 text-xs text-[var(--mut)] tabular-nums">
                    {new Date(pay.paid_at).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-2.5 text-right space-x-1.5">
                    {pay.status === "pending" && (
                      <>
                        <button
                          onClick={() => updatePaymentStatus(pay.id, "settle")}
                          className="inline-flex items-center px-2 py-1 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-[11px] text-emerald-300 hover:bg-emerald-500/25 cursor-pointer"
                        >
                          Mark Paid
                        </button>
                        <button
                          onClick={() => updatePaymentStatus(pay.id, "cancel")}
                          className="inline-flex items-center px-2 py-1 rounded-md bg-zinc-800 text-[11px] text-zinc-300 hover:text-rose-300 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </>
                    )}
                    {pay.status === "paid" && (
                      <button
                        onClick={() => updatePaymentStatus(pay.id, "refund")}
                        className="inline-flex items-center px-2 py-1 rounded-md bg-zinc-800 text-[11px] text-[var(--mut)] hover:text-rose-300 cursor-pointer"
                      >
                        Refund
                      </button>
                    )}
                    <button
                      onClick={() => setReceiptPayment(pay)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#1B1F28] border border-[#262A34] hover:border-emerald-500/40 text-xs text-[var(--fg)] cursor-pointer"
                    >
                      <Receipt className="w-3 h-3 text-[var(--acc)]" />
                      Receipt
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={Boolean(receiptPayment)}
        onClose={() => setReceiptPayment(null)}
        title="GymOS Payment Receipt"
        subtitle={receiptPayment?.reference_code}
        maxWidth="max-w-sm"
      >
        {receiptPayment && (
          <div className="space-y-4">
            <div className="space-y-2 text-[13px]">
              <div className="flex justify-between">
                <span className="text-[var(--mut)]">Member</span>
                <span className="text-[var(--fg)] font-medium">
                  {receiptPayment.full_name} ({receiptPayment.member_code})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--mut)]">Plan</span>
                <span className="text-[var(--fg)]">{receiptPayment.plan_name || "Membership"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--mut)]">Method</span>
                <span className="uppercase font-mono text-[var(--fg)]">
                  {receiptPayment.payment_method}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--mut)]">Date</span>
                <span className="text-[var(--fg)] tabular-nums">
                  {new Date(receiptPayment.paid_at).toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between pt-3 border-t border-[var(--line)] text-sm font-semibold">
                <span className="text-zinc-300">Total Paid</span>
                <span className="text-[var(--acc)] font-mono tabular-nums">
                  ₹{Math.round(receiptPayment.amount_cents / 100).toLocaleString("en-IN")}
                </span>
              </div>
            </div>
            <div className="pt-2 flex justify-end">
              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-semibold bg-emerald-500 text-zinc-950 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                Print Receipt
              </button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={showModal}
        onClose={() => setShowModal(false)}
        title="Record Payment & Renew"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleRecord} className="space-y-3">
          <div>
            <label className="text-xs text-[var(--mut)]">Member</label>
            <select
              value={memberId}
              onChange={(e) => setMemberId(Number(e.target.value))}
              className="mt-1 w-full bg-transparent border border-[var(--line)] rounded-md px-3 py-1.5 text-[13px] text-[var(--fg)]"
            >
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.full_name} ({m.member_code})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-[var(--mut)]">Plan</label>
            <select
              value={planId}
              onChange={(e) => {
                const id = Number(e.target.value);
                setPlanId(id);
                const found = plans.find((p) => p.id === id);
                if (found) setAmountRupees(Math.round(found.price_cents / 100));
              }}
              className="mt-1 w-full bg-transparent border border-[var(--line)] rounded-md px-3 py-1.5 text-[13px] text-[var(--fg)]"
            >
              {plans.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} (₹{Math.round(p.price_cents / 100)})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-[var(--mut)]">Amount (₹)</label>
              <input
                type="number"
                required
                value={amountRupees}
                onChange={(e) => setAmountRupees(Number(e.target.value))}
                className="mt-1 w-full bg-transparent border border-[var(--line)] rounded-md px-3 py-1.5 text-[13px] text-[var(--fg)]"
              />
            </div>
            <div>
              <label className="text-xs text-[var(--mut)]">Method</label>
              <select
                value={method}
                onChange={(e) =>
                  setMethod(e.target.value as "upi" | "card" | "cash" | "bank_transfer")
                }
                className="mt-1 w-full bg-transparent border border-[var(--line)] rounded-md px-3 py-1.5 text-[13px] text-[var(--fg)]"
              >
                <option value="upi">UPI</option>
                <option value="card">Card</option>
                <option value="cash">Cash</option>
                <option value="bank_transfer">Bank Transfer</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-[var(--mut)]">Status</label>
              <select
                value={payStatus}
                onChange={(e) => setPayStatus(e.target.value as "paid" | "pending")}
                className="mt-1 w-full bg-transparent border border-[var(--line)] rounded-md px-3 py-1.5 text-[13px] text-[var(--fg)]"
              >
                <option value="paid">Paid Now</option>
                <option value="pending">Pending Invoice</option>
              </select>
            </div>
          </div>
          <div className="pt-3 flex justify-end gap-2 border-t border-[var(--line)]">
            <button
              type="button"
              onClick={() => setShowModal(false)}
              className="px-3.5 py-1.5 rounded-md text-xs font-medium bg-[#1B1F28] text-zinc-300 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-3.5 py-1.5 rounded-md text-xs font-semibold bg-emerald-500 text-zinc-950 cursor-pointer"
            >
              Confirm Payment
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
