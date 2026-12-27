import assert from "assert";
import { AgentConsensusGuard } from "../src/core/engine";
import { X402PaymentHandler } from "../src/x402/client";
import { X402PaymentRequirement } from "../src/types";

/**
 * Runs the end-to-end test suite for kite-agent-consensus-guard.
 *
 * The suite exercises three core flows:
 * 1. Creating a pending operation through the consensus guard.
 * 2. Generating and verifying an x402 payment receipt.
 * 3. Re-submitting an operation with a valid receipt so it becomes VERIFIED.
 */
function runTests() {
  console.log("Running test suite for kite-agent-consensus-guard...");

  // Shared engine configuration used across all test cases.
  const config = {
    agentId: "test-agent-001",
    accountAddress: "0x1111111111111111111111111111111111111111",
    rpcEndpoint: "https://rpc-testnet.gokite.ai",
    settlementThreshold: 1000000n,
    timeoutMs: 5000,
  };

  const engine = new AgentConsensusGuard(config, "mock-private-key-12345");
  engine.initialize();

  // Test 1: Operation processing
  // An operation submitted without a receipt should remain PENDING and receive an op_ id.
  const op = engine.processOperation({ action: "test_inference", query: "kite-protocol" });
  assert.strictEqual(op.status, "PENDING");
  assert.ok(op.id.startsWith("op_"));

  // Test 2: x402 receipt generation & verification
  // Build a payment requirement, then generate a receipt bound to the configured payer.
  const handler = new X402PaymentHandler("test-key", config.accountAddress);
  const requirement: X402PaymentRequirement = {
    scheme: "x402",
    network: "kite-testnet",
    chainId: 2368,
    payee: "0x2222222222222222222222222222222222222222",
    amount: 500000n,
    tokenAddress: "0x0000000000000000000000000000000000000000",
    nonce: "nonce-9988",
    expiry: Date.now() + 60000,
  };

  const receipt = handler.generateReceipt(requirement);
  assert.strictEqual(receipt.payer, config.accountAddress);
  assert.ok(handler.verifyReceipt(receipt, requirement));

  // Test 2b: Boundary checks on receipt verification
  // A receipt must not verify against a requirement whose expiry window has already elapsed.
  const expiredRequirement: X402PaymentRequirement = {
    ...requirement,
    nonce: "nonce-expired",
    expiry: Date.now() - 1000,
  };
  const expiredReceipt = handler.generateReceipt(expiredRequirement);
  assertReceiptRejected(
    handler,
    expiredReceipt,
    expiredRequirement,
    "expired requirement should not verify"
  );

  // A receipt must not verify if the required amount was tampered with after signing.
  const tamperedRequirement: X402PaymentRequirement = {
    ...requirement,
    amount: requirement.amount + 1n,
  };
  assertReceiptRejected(
    handler,
    receipt,
    tamperedRequirement,
    "receipt should not verify against a mismatched amount"
  );

  // Test 3: Verified operation processing
  // Supplying the verified receipt should transition the operation to VERIFIED.
  const verifiedOp = engine.processOperation({ action: "paid_execution" }, receipt);
  assert.strictEqual(verifiedOp.status, "VERIFIED");

  // Aggregate stats should reflect both operations, with exactly one verified.
  const stats = engine.getStats();
  assert.strictEqual(stats.totalRecords, 2);
  assert.strictEqual(stats.verifiedCount, 1);

  console.log("✅ All kite-agent-consensus-guard test assertions passed successfully!");
}

/**
 * Asserts that a receipt is rejected by the payment handler for a given requirement.
 */
function assertReceiptRejected(
  handler: X402PaymentHandler,
  receipt: ReturnType<X402PaymentHandler["generateReceipt"]>,
  requirement: X402PaymentRequirement,
  message: string
): void {
  assert.strictEqual(handler.verifyReceipt(receipt, requirement), false, message);
}

runTests();
