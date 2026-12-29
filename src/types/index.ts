/**
 * Core Type Definitions for kite-agent-consensus-guard
 * Compatible with KiteAI x402 Protocol Specifications (eip155:2368)
 */

/**
 * Payment requirement issued by a payee under the x402 scheme.
 *
 * Describes what a payer must satisfy before a request is considered settled.
 * Amounts are expressed in the smallest unit of `tokenAddress` (e.g. wei for
 * native tokens) and must be compared as `bigint` to avoid precision loss.
 */
export interface X402PaymentRequirement {
  /** Payment scheme identifier; always `"x402"` for this protocol. */
  scheme: "x402";
  /** Target Kite network the requirement applies to. */
  network: "kite-testnet" | "kite-mainnet";
  /** EIP-155 chain id; `2368` for Kite Testnet. */
  chainId: number;
  /** Address that receives the payment. */
  payee: string;
  /** Required amount in the token's smallest unit. */
  amount: bigint;
  /** ERC-20 token contract address used for settlement. */
  tokenAddress: string;
  /** Unique nonce preventing replay of the same requirement. */
  nonce: string;
  /** Unix timestamp (seconds) after which the requirement is no longer valid. */
  expiry: number;
}

/**
 * Signed proof that a payment requirement was fulfilled on-chain.
 *
 * Produced by the payer and verified by the consensus guard before an
 * execution record can transition to `VERIFIED`.
 */
export interface X402Receipt {
  /** Unique identifier of the receipt, used for deduplication. */
  receiptId: string;
  /** Address that sent the payment. */
  payer: string;
  /** Address that received the payment. */
  payee: string;
  /** Settled amount in the token's smallest unit. */
  amount: bigint;
  /** Hex-encoded signature over the receipt payload. */
  signature: string;
  /** Unix timestamp (seconds) when the receipt was created. */
  timestamp: number;
  /** Block number of the settlement transaction, if already mined. */
  blockNumber?: number;
}

/**
 * Runtime configuration for a single consensus agent.
 */
export interface AgentConfig {
  /** Stable identifier of the agent within the quorum. */
  agentId: string;
  /** Address used to sign votes and submit settlements. */
  accountAddress: string;
  /** JSON-RPC endpoint for the target Kite network. */
  rpcEndpoint: string;
  /** Minimum amount (smallest unit) required before settlement is attempted. */
  settlementThreshold: bigint;
  /** Maximum time in milliseconds to wait for RPC or quorum responses. */
  timeoutMs: number;
}

/**
 * Lifecycle status of an execution record:
 * - PENDING: awaiting quorum verification
 * - VERIFIED: quorum reached and receipt accepted
 * - FAILED: verification or settlement failed
 */
export type ExecutionStatus = "PENDING" | "VERIFIED" | "FAILED";

/**
 * Record of a single execution tracked by the consensus guard.
 *
 * `payloadDigest` binds the record to the exact request payload, while
 * `receipt` is populated once a payment has been observed and accepted.
 */
export interface ExecutionRecord {
  /** Unique identifier of the execution record. */
  id: string;
  /** Current lifecycle status of the record. */
  status: ExecutionStatus;
  /** Unix timestamp (seconds) when the record was created. */
  timestamp: number;
  /** Digest of the request payload used for quorum verification. */
  payloadDigest: string;
  /** Accepted payment receipt, present once settlement is observed. */
  receipt?: X402Receipt;
}

/**
 * Matches a 0x-prefixed 40-hex-character EVM address.
 * Used by the boundary guards below to reject malformed addresses early.
 */
const EVM_ADDRESS_PATTERN = /^0x[0-9a-fA-F]{40}$/;

/**
 * Boundary guard for {@link X402PaymentRequirement}.
 *
 * Rejects requirements that cannot be safely processed: non-positive amounts,
 * invalid chain ids, malformed addresses, empty nonces, or non-finite expiries.
 * Additive and non-breaking; existing callers are unaffected.
 */
export function isValidX402PaymentRequirement(
  requirement: X402PaymentRequirement
): boolean {
  if (requirement === null || typeof requirement !== "object") {
    return false;
  }

  if (requirement.scheme !== "x402") {
    return false;
  }

  if (!Number.isInteger(requirement.chainId) || requirement.chainId <= 0) {
    return false;
  }

  if (typeof requirement.amount !== "bigint" || requirement.amount <= 0n) {
    return false;
  }

  if (!EVM_ADDRESS_PATTERN.test(requirement.payee)) {
    return false;
  }

  if (!EVM_ADDRESS_PATTERN.test(requirement.tokenAddress)) {
    return false;
  }

  if (typeof requirement.nonce !== "string" || requirement.nonce.length === 0) {
    return false;
  }

  if (
    !Number.isFinite(requirement.expiry) ||
    !Number.isInteger(requirement.expiry) ||
    requirement.expiry <= 0
  ) {
    return false;
  }

  return true;
}

/**
 * Boundary guard for {@link X402Receipt}.
 *
 * Rejects receipts with empty identifiers, malformed addresses, non-positive
 * amounts, empty signatures, or non-finite timestamps.
 */
export function isValidX402Receipt(receipt: X402Receipt): boolean {
  if (receipt === null || typeof receipt !== "object") {
    return false;
  }

  if (typeof receipt.receiptId !== "string" || receipt.receiptId.length === 0) {
    return false;
  }

  if (!EVM_ADDRESS_PATTERN.test(receipt.payer)) {
    return false;
  }

  if (!EVM_ADDRESS_PATTERN.test(receipt.payee)) {
    return false;
  }

  if (typeof receipt.amount !== "bigint" || receipt.amount <= 0n) {
    return false;
  }

  if (typeof receipt.signature !== "string" || receipt.signature.length === 0) {
    return false;
  }

  if (
    !Number.isFinite(receipt.timestamp) ||
    !Number.isInteger(receipt.timestamp) ||
    receipt.timestamp <= 0
  ) {
    return false;
  }

  if (
    receipt.blockNumber !== undefined &&
    (!Number.isInteger(receipt.blockNumber) || receipt.blockNumber < 0)
  ) {
    return false;
  }

  return true;
}
